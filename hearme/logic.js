// HearMe pure logic. No DOM, no microphone. Testable in Node and browser.
//
// Detection has two layers:
//  1. YAMNet (Google's on-device audio model, loaded in app.js through
//     MediaPipe) names the sound: doorbell, alarm, baby cry, speech and more.
//     mapYamnetCategories() turns its 521 AudioSet labels into HearMe alerts.
//  2. A transparent spectral heuristic fallback (classifySound /
//     classifyWindow) that scores doorbell, alarm, baby, voice, knock and
//     loud bang from pitch, band energy, tonality, bursts and duration.
// Both layers always suggest a type first ("Possible doorbell") with the
// confidence second, never a bare "sound detected".

export const ALERT_TYPES = {
  doorbell: { label: "Possible doorbell", short: "DOOR", detail: "Doorbell, ding dong or knock at the door", urgency: "normal" },
  alarm: { label: "Possible alarm", short: "ALARM", detail: "Alarm, smoke detector or siren sound", urgency: "urgent" },
  baby: { label: "Possible baby crying", short: "BABY CRYING", detail: "Baby cry or wailing sound", urgency: "high" },
  voice: { label: "Possible voice calling", short: "VOICE", detail: "Someone speaking or calling nearby", urgency: "normal" },
  name: { label: "Your name", short: "YOUR NAME", detail: "Someone may be calling you", urgency: "normal" },
  loud: { label: "Possible loud bang", short: "LOUD SOUND", detail: "A very loud sound happened nearby", urgency: "high" },
  sound: { label: "Possible sound nearby", short: "SOUND NEARBY", detail: "A sound was detected nearby", urgency: "normal" },
};

export const VIBRATION_PATTERNS = {
  doorbell: [200, 100, 200],
  alarm: [500, 150, 500, 150, 500, 150, 800],
  baby: [300, 120, 300, 120, 300],
  voice: [150, 80, 150, 80, 400],
  name: [150, 80, 150, 80, 400],
  loud: [400, 100, 400],
  sound: [200],
};

export const DEFAULT_SETTINGS = {
  sensitivity: 9, // 1 (only very loud) to 10 (very sensitive). Default is high:
  // phone mics report small RMS values for real room sounds.
  flash: true,
  vibration: true,
  name: "",
  contact: "",
  manualLocation: "",
};

export function clampSensitivity(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.sensitivity;
  return Math.min(10, Math.max(1, Math.round(n)));
}

// RMS loudness (0..1) needed before anything triggers. Phone microphones
// report surprisingly small RMS values: a doorbell across a room can read
// 0.01 to 0.03, and quiet speech even less. The old linear curve bottomed
// out at 0.04, so even sensitivity 10 missed real sounds. This curve is
// exponential, so each step up is clearly more sensitive than the last:
// sensitivity 1 -> 0.140, 5 -> 0.029, 9 (default) -> 0.006, 10 -> 0.004.
export function thresholdForSensitivity(sensitivity) {
  const s = clampSensitivity(sensitivity);
  const ratio = Math.pow(0.004 / 0.14, (s - 1) / 9);
  return Math.round(0.14 * ratio * 10000) / 10000;
}

/**
 * The threshold actually used while listening: the sensitivity threshold,
 * lifted a little when the room itself is noisy so steady background hum
 * does not alert all day. The lift is capped at 3x the base threshold, so
 * room noise can never cancel out a high sensitivity setting (the old code
 * let the noise floor push the threshold to 0.12 at any sensitivity).
 * For a fixed noise floor this strictly decreases as sensitivity rises.
 */
export function effectiveThreshold(sensitivity, noiseFloor = 0) {
  const s = clampSensitivity(sensitivity);
  const base = thresholdForSensitivity(s);
  const noise = Math.max(0, Number(noiseFloor) || 0);
  const factor = 4.5 - 0.3 * s; // 4.2 at sensitivity 1, 1.5 at 10
  const lifted = Math.min(noise * factor, base * 3);
  return Math.round(Math.max(base, lifted) * 10000) / 10000;
}

/**
 * Learn the room noise floor from quiet moments only. Falls quickly when
 * the room gets quieter, rises very slowly, and never learns from a sound
 * loud enough to alert, so a doorbell cannot train HearMe to ignore it.
 */
export function updateNoiseFloor(current, rms, sensitivity) {
  const floor = Math.min(0.05, Math.max(0.0005, Number(current) || 0.002));
  if (!Number.isFinite(rms) || rms >= effectiveThreshold(sensitivity, floor)) return floor;
  const rate = rms < floor ? 0.05 : 0.005;
  return Math.min(0.05, Math.max(0.0005, floor * (1 - rate) + rms * rate));
}

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
// Smooth membership: 1 inside [lo,hi], fading to 0 at the edges.
function band(value, lo, hi, fade) {
  if (value >= lo && value <= hi) return 1;
  if (value < lo) return clamp01(1 - (lo - value) / fade);
  return clamp01(1 - (value - hi) / fade);
}

function confidenceFor(score) {
  if (score >= 0.72) return "high";
  if (score >= 0.45) return "medium";
  return "low";
}

/**
 * Score every alert type from one aggregated feature set.
 * features: {
 *   rms, peakFrequency, spectralCentroid, highRatio (energy >2kHz),
 *   midRatio (300Hz-2kHz), lowRatio (<300Hz), flatness (0 tonal..1 noise),
 *   harmonicRatio (0..1 peak prominence), burstCount, durationMs,
 *   pitchVariation (0..1 how much the pitch moved), zeroCrossingRate
 * }
 * Returns sorted [{type, score 0..1}] best first.
 */
export function scoreSoundTypes(features) {
  const peak = features.peakFrequency || 0;
  const centroid = features.spectralCentroid || peak;
  const high = clamp01(features.highRatio);
  const mid = clamp01(features.midRatio ?? (1 - high - clamp01(features.lowRatio)));
  const low = clamp01(features.lowRatio);
  const flat = clamp01(features.flatness ?? 0.5);
  const tonal = clamp01(features.harmonicRatio ?? (1 - flat));
  const bursts = features.burstCount || 1;
  const duration = features.durationMs || 0;
  const pitchMove = clamp01(features.pitchVariation);
  const zcr = clamp01(features.zeroCrossingRate);

  const scores = {
    // Repeating high tonal beeps (smoke alarm ~3kHz) or sweeping siren.
    alarm:
      0.34 * band(peak, 1800, 4500, 900) * Math.max(high, 0.35) +
      0.26 * clamp01((bursts - 1) / 2) +
      0.22 * tonal +
      0.18 * band(centroid, 1500, 5000, 1200),
    // Ding-dong: 1-3 tonal mid pitch bursts, short. Knock: low thumps.
    doorbell:
      0.32 * band(peak, 450, 1600, 420) +
      0.20 * (bursts >= 1 && bursts <= 3 ? 1 : 0.25) +
      0.22 * tonal +
      0.14 * mid +
      0.12 * band(duration, 80, 1400, 700),
    // Baby cry: sustained, pitch wails up and down, mid pitch, harmonic.
    baby:
      0.28 * band(peak, 300, 1000, 350) +
      0.26 * clamp01(duration / 1400) +
      0.24 * pitchMove +
      0.12 * tonal +
      0.10 * mid,
    // Voice: speech band energy, pitch moves, bursts like syllables, not tonal.
    voice:
      0.30 * band(centroid, 500, 1800, 500) * (1 - low * 0.6) +
      0.24 * mid +
      0.20 * pitchMove +
      0.14 * clamp01(bursts / 4) +
      0.12 * band(flat, 0.25, 0.85, 0.3),
    // Loud bang / slam / clap: very loud, broadband, short, noisy.
    loud:
      0.42 * clamp01((features.rms || 0) / 0.45) +
      0.24 * flat +
      0.20 * band(duration, 0, 500, 700) +
      0.22 * Math.max(low, zcr),
  };
  if (duration >= 1300) scores.doorbell *= pitchMove > 0.3 ? 0.7 : 0.75;
  // A knock is a door event too: low, short, repeated thumps boost doorbell.
  if (low > 0.45 && duration < 900 && bursts >= 1 && bursts <= 4) {
    scores.doorbell = Math.max(scores.doorbell, 0.55 + 0.12 * clamp01(bursts / 3));
  }
  return Object.entries(scores)
    .map(([type, score]) => ({ type, score: Math.round(clamp01(score) * 100) / 100 }))
    .sort((a, b) => b.score - a.score);
}

/**
 * Classify one aggregated feature set. Always suggests the closest type
 * first; confidence and the runner-up are secondary detail.
 * Returns { type, label, confidence, score, runnerUp } or null when quiet.
 */
export function classifySound(features, sensitivity = DEFAULT_SETTINGS.sensitivity) {
  if (!features || typeof features.rms !== "number") return null;
  if (features.rms < thresholdForSensitivity(sensitivity)) return null;
  const ranked = scoreSoundTypes(features);
  const best = ranked[0];
  return {
    type: best.type,
    label: ALERT_TYPES[best.type].label,
    confidence: confidenceFor(best.score),
    score: best.score,
    runnerUp: ranked[1] && ranked[1].score >= 0.3 ? ranked[1] : null,
    source: "pattern",
  };
}

/**
 * Aggregate feature frames collected over an event window (about 1-2s)
 * into one classification. Frames are per-tick feature objects from app.js.
 */
export function classifyWindow(frames, sensitivity = DEFAULT_SETTINGS.sensitivity) {
  const loud = (frames || []).filter((f) => f && f.rms >= thresholdForSensitivity(sensitivity) * 0.7);
  if (!loud.length) return null;
  const median = (key) => {
    const vals = loud.map((f) => f[key] || 0).sort((a, b) => a - b);
    return vals[Math.floor(vals.length / 2)];
  };
  const peaks = loud.map((f) => f.peakFrequency || 0).filter((p) => p > 0);
  const peakMedian = median("peakFrequency") || 1;
  const pitchVariation = peaks.length > 1
    ? clamp01((Math.max(...peaks) - Math.min(...peaks)) / Math.max(peakMedian, 1))
    : 0;
  return classifySound({
    rms: Math.max(...loud.map((f) => f.rms)),
    peakFrequency: peakMedian,
    spectralCentroid: median("spectralCentroid"),
    highRatio: median("highRatio"),
    midRatio: median("midRatio"),
    lowRatio: median("lowRatio"),
    flatness: median("flatness"),
    harmonicRatio: median("harmonicRatio"),
    zeroCrossingRate: median("zeroCrossingRate"),
    burstCount: Math.max(...loud.map((f) => f.burstCount || 1)),
    durationMs: Math.max(...loud.map((f) => f.durationMs || 0)),
    pitchVariation,
  }, sensitivity);
}

// YAMNet AudioSet labels -> HearMe alert types. Order matters: check the
// specific important sounds before generic speech/music.
const YAMNET_RULES = [
  ["alarm", /smoke detector|fire alarm|alarm clock|car alarm|civil defense siren|siren|buzzer|^alarm$|beep/i],
  ["baby", /baby cry|infant cry|crying, sobbing|whimper|wail/i],
  ["doorbell", /doorbell|ding-dong|knock|^door$|slam|tap/i],
  ["voice", /speech|shout|yell|screaming|conversation|narration|babbling|singing/i],
  ["loud", /explosion|gunshot|glass|clapping|thunder|bang|crash/i],
];

/**
 * Turn YAMNet categories [{categoryName, score}] into a HearMe suggestion.
 * Returns { type, label, confidence, score, heard } or null if nothing
 * relevant passes the score floor. `heard` is YAMNet's own label, shown
 * as secondary detail under the type headline.
 */
export function mapYamnetCategories(categories, minScore = 0.18) {
  if (!Array.isArray(categories)) return null;
  let best = null;
  for (const cat of categories) {
    const name = cat.categoryName || cat.displayName || "";
    const score = Number(cat.score) || 0;
    if (score < minScore) continue;
    for (const [type, pattern] of YAMNET_RULES) {
      if (pattern.test(name)) {
        if (!best || score > best.score) best = { type, score, heard: name };
        break;
      }
    }
  }
  if (!best) return null;
  return {
    type: best.type,
    label: ALERT_TYPES[best.type].label,
    confidence: confidenceFor(best.score),
    score: Math.round(best.score * 100) / 100,
    heard: best.heard,
    source: "yamnet",
  };
}

// Pick the stronger of the YAMNet and heuristic suggestions. YAMNet wins
// ties because it was trained on real sounds.
export function combineSuggestions(yamnet, heuristic) {
  if (!yamnet) return heuristic;
  if (!heuristic) return yamnet;
  return yamnet.score >= heuristic.score - 0.08 ? yamnet : heuristic;
}

export function createAlert(type, source, now = Date.now(), suggestion = null) {
  const meta = ALERT_TYPES[type] || ALERT_TYPES.sound;
  const alert = {
    id: `${now}-${type}`,
    type: ALERT_TYPES[type] ? type : "sound",
    // Headline is the suggested type first, e.g. "Possible doorbell".
    label: meta.label,
    detail: meta.detail,
    urgency: meta.urgency,
    source: source === "simulation" ? "simulation" : "microphone",
    at: now,
  };
  if (suggestion) {
    const pct = Math.round((suggestion.score || 0) * 100);
    const heard = suggestion.heard ? ` Model heard: ${suggestion.heard}.` : "";
    const runner = suggestion.runnerUp
      ? ` Could also be ${ALERT_TYPES[suggestion.runnerUp.type].label.replace("Possible ", "")}.`
      : "";
    alert.detail = `${meta.detail}. ${suggestion.confidence} confidence (${pct}%).${heard}${runner}`;
    alert.confidence = suggestion.confidence;
    alert.score = suggestion.score;
  }
  return alert;
}

export function addToHistory(history, alert, cap = 50) {
  const list = Array.isArray(history) ? history.slice() : [];
  list.unshift(alert);
  return list.slice(0, cap);
}

export function buildEmergencyMessage({ name = "", location = null, manualLocation = "" } = {}) {
  const who = name && name.trim() ? `I am ${name.trim()}. ` : "";
  let where = "I cannot share my location right now.";
  if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)) {
    const lat = location.latitude.toFixed(5);
    const lng = location.longitude.toFixed(5);
    where = `My location: https://maps.google.com/?q=${lat},${lng}`;
  } else if (manualLocation && manualLocation.trim()) {
    // Typed address or landmark, so the message works with GPS blocked.
    where = `My location: ${manualLocation.trim()}`;
  }
  return `${who}I need help. I am deaf / hard of hearing and may not hear you. Please come to me or reply by text. ${where}`;
}

/**
 * Plain-language reason for a geolocation failure, with the fix.
 * Codes: 1 permission denied, 2 position unavailable, 3 timeout.
 */
export function locationErrorMessage(code) {
  if (code === 1) {
    return "Location permission is blocked for this site, so GPS could not be added. "
      + "On iPhone: open Settings, Privacy and Security, Location Services, Safari Websites, "
      + "and choose While Using the App. Or in Safari tap aA, Website Settings, Location, Allow. "
      + "Then tap I need help again. You can also type your location below and send now.";
  }
  if (code === 3) {
    return "GPS took too long to answer. Tap I need help again outdoors or near a window, "
      + "or type your location below and send now.";
  }
  return "Your device could not work out its location right now. "
    + "Type your location below and send now, or tap I need help again.";
}

export function smsLink(contact, message) {
  const number = String(contact || "").replace(/[^\d+]/g, "");
  return `sms:${number}?&body=${encodeURIComponent(message)}`;
}

export function formatClock(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
