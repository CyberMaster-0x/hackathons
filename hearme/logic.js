// HearMe pure logic. No DOM, no microphone. Testable in Node and browser.
//
// Honesty note: a browser microphone plus simple signal features cannot
// reliably identify real world sounds the way a trained audio model can.
// classifySound is a transparent heuristic: it reacts to loudness, pitch
// band and repetition, and labels results as "possible" with a confidence.
// The simulation buttons exist so judges can see every alert type on demand.

export const ALERT_TYPES = {
  doorbell: { label: "DOOR", detail: "Possible doorbell or knock", urgency: "normal" },
  alarm: { label: "ALARM", detail: "Possible alarm or siren", urgency: "urgent" },
  baby: { label: "BABY CRYING", detail: "Possible baby crying", urgency: "high" },
  name: { label: "YOUR NAME", detail: "Someone may be calling you", urgency: "normal" },
  loud: { label: "LOUD SOUND", detail: "A loud sound happened nearby", urgency: "high" },
  sound: { label: "SOUND NEARBY", detail: "A sound was detected nearby", urgency: "normal" },
};

export const VIBRATION_PATTERNS = {
  doorbell: [200, 100, 200],
  alarm: [500, 150, 500, 150, 500, 150, 800],
  baby: [300, 120, 300, 120, 300],
  name: [150, 80, 150, 80, 400],
  loud: [400, 100, 400],
  sound: [200],
};

export const DEFAULT_SETTINGS = {
  sensitivity: 5, // 1 (only very loud) to 10 (very sensitive)
  flash: true,
  vibration: true,
  name: "",
  contact: "",
};

export function clampSensitivity(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.sensitivity;
  return Math.min(10, Math.max(1, Math.round(n)));
}

// RMS loudness (0..1) needed before anything triggers.
// Sensitivity 1 -> 0.325, sensitivity 5 -> 0.225, sensitivity 10 -> 0.10.
export function thresholdForSensitivity(sensitivity) {
  const s = clampSensitivity(sensitivity);
  return Math.round((0.35 - s * 0.025) * 1000) / 1000;
}

/**
 * Heuristic classification from simple audio features.
 * features: { rms, peakFrequency, highRatio, burstCount, durationMs }
 *   rms            0..1 loudness
 *   peakFrequency  Hz of the strongest frequency bin
 *   highRatio      0..1 share of energy above 2 kHz
 *   burstCount     loud bursts seen in the last few seconds
 *   durationMs     how long the sound has stayed above threshold
 * Returns { type, confidence } or null when too quiet.
 */
export function classifySound(features, sensitivity = DEFAULT_SETTINGS.sensitivity) {
  if (!features || typeof features.rms !== "number") return null;
  const threshold = thresholdForSensitivity(sensitivity);
  if (features.rms < threshold) return null;

  const peak = features.peakFrequency || 0;
  const high = features.highRatio || 0;
  const bursts = features.burstCount || 1;
  const duration = features.durationMs || 0;

  // Repeating high pitched beeps are the classic alarm / smoke detector shape.
  if (peak >= 1800 && peak <= 4500 && high >= 0.45 && bursts >= 2) {
    return { type: "alarm", confidence: "medium" };
  }
  // Sustained mid pitch wailing can be a baby. Very rough, low confidence.
  if (peak >= 300 && peak <= 900 && duration >= 900 && features.rms >= threshold * 1.3) {
    return { type: "baby", confidence: "low" };
  }
  // Two mid pitch bursts look like a ding dong doorbell.
  if (peak >= 500 && peak <= 1400 && bursts === 2) {
    return { type: "doorbell", confidence: "low" };
  }
  if (features.rms >= threshold * 1.9) {
    return { type: "loud", confidence: "medium" };
  }
  return { type: "sound", confidence: "low" };
}

export function createAlert(type, source, now = Date.now()) {
  const meta = ALERT_TYPES[type] || ALERT_TYPES.sound;
  return {
    id: `${now}-${type}`,
    type: ALERT_TYPES[type] ? type : "sound",
    label: meta.label,
    detail: meta.detail,
    urgency: meta.urgency,
    source: source === "simulation" ? "simulation" : "microphone",
    at: now,
  };
}

export function addToHistory(history, alert, cap = 50) {
  const list = Array.isArray(history) ? history.slice() : [];
  list.unshift(alert);
  return list.slice(0, cap);
}

export function buildEmergencyMessage({ name = "", location = null } = {}) {
  const who = name && name.trim() ? `I am ${name.trim()}. ` : "";
  let where = "I cannot share my location right now.";
  if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)) {
    const lat = location.latitude.toFixed(5);
    const lng = location.longitude.toFixed(5);
    where = `My location: https://maps.google.com/?q=${lat},${lng}`;
  }
  return `${who}I need help. I am deaf / hard of hearing and may not hear you. Please come to me or reply by text. ${where}`;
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
