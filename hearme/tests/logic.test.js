import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clampSensitivity, thresholdForSensitivity, effectiveThreshold, updateNoiseFloor,
  classifySound, classifyWindow, DEFAULT_SETTINGS,
  mapYamnetCategories, combineSuggestions, createAlert,
  addToHistory, buildEmergencyMessage, locationErrorMessage, smsLink, VIBRATION_PATTERNS, ALERT_TYPES,
} from "../logic.js";

test("sensitivity clamps to 1..10", () => {
  assert.equal(clampSensitivity(0), 1);
  assert.equal(clampSensitivity(99), 10);
  assert.equal(clampSensitivity("x"), 9);
  assert.equal(clampSensitivity(7.6), 8);
});

test("higher sensitivity lowers the loudness threshold", () => {
  assert.ok(thresholdForSensitivity(10) < thresholdForSensitivity(5));
  assert.ok(thresholdForSensitivity(5) < thresholdForSensitivity(1));
});

test("threshold falls strictly at every sensitivity step", () => {
  for (let s = 1; s < 10; s++) {
    assert.ok(thresholdForSensitivity(s + 1) < thresholdForSensitivity(s), `step ${s}`);
  }
  // Phone-mic reality: top sensitivity must catch very quiet room sounds.
  assert.equal(thresholdForSensitivity(1), 0.14);
  assert.ok(thresholdForSensitivity(10) <= 0.005);
  assert.ok(thresholdForSensitivity(DEFAULT_SETTINGS.sensitivity) <= 0.01);
  assert.ok(DEFAULT_SETTINGS.sensitivity >= 9);
});

test("room noise can never cancel out high sensitivity", () => {
  for (const noise of [0, 0.005, 0.02, 0.05, 0.2]) {
    for (let s = 1; s < 10; s++) {
      assert.ok(effectiveThreshold(s + 1, noise) < effectiveThreshold(s, noise),
        `noise ${noise} step ${s}`);
    }
    // Even in a noisy room, sensitivity 10 stays far below the old 0.04 floor.
    assert.ok(effectiveThreshold(10, noise) <= 0.012, `noise ${noise}`);
  }
});

test("noise floor learns from quiet, never from alerting sounds", () => {
  let floor = 0.002;
  for (let i = 0; i < 200; i++) floor = updateNoiseFloor(floor, 0.006, 8);
  assert.ok(floor > 0.002 && floor < 0.006, `floor ${floor}`);
  const before = floor;
  for (let i = 0; i < 200; i++) floor = updateNoiseFloor(floor, 0.3, 8);
  assert.equal(floor, before);
});

test("quiet sound does not alert", () => {
  assert.equal(classifySound({ rms: 0.01, peakFrequency: 3000, highRatio: 0.9, burstCount: 3 }, 5), null);
  assert.equal(classifySound(null, 5), null);
  assert.equal(classifySound({}, 5), null);
});

test("repeating high beeps classify as possible alarm", () => {
  const r = classifySound({ rms: 0.4, peakFrequency: 3100, highRatio: 0.7, burstCount: 3, durationMs: 400 }, 5);
  assert.equal(r.type, "alarm");
});

test("single high beep is not called an alarm", () => {
  const r = classifySound({ rms: 0.3, peakFrequency: 3100, highRatio: 0.7, burstCount: 1, durationMs: 200 }, 5);
  assert.notEqual(r.type, "alarm");
});

test("two mid pitch bursts suggest possible doorbell first", () => {
  const r = classifySound({ rms: 0.3, peakFrequency: 800, highRatio: 0.1, burstCount: 2, durationMs: 300 }, 5);
  assert.equal(r.type, "doorbell");
  assert.equal(r.label, "Possible doorbell");
});

test("sustained mid pitch sound suggests possible baby crying first", () => {
  const r = classifySound({ rms: 0.4, peakFrequency: 550, highRatio: 0.1, burstCount: 1, durationMs: 1500 }, 5);
  assert.equal(r.type, "baby");
  assert.equal(r.label, "Possible baby crying");
});

test("very loud sound classifies as loud", () => {
  const r = classifySound({ rms: 0.6, peakFrequency: 150, highRatio: 0.05, burstCount: 1, durationMs: 100 }, 5);
  assert.equal(r.type, "loud");
});

test("sensitivity changes what triggers", () => {
  const features = { rms: 0.02, peakFrequency: 800, highRatio: 0.1, burstCount: 2, durationMs: 300 };
  assert.equal(classifySound(features, 1), null);
  assert.equal(classifySound(features, 10).type, "doorbell");
  // A genuinely quiet doorbell across the room, as a phone mic reports it.
  const quiet = { ...features, rms: 0.008 };
  assert.equal(classifySound(quiet, 5), null);
  assert.equal(classifySound(quiet, 10).type, "doorbell");
  assert.equal(classifySound(quiet, DEFAULT_SETTINGS.sensitivity).type, "doorbell");
});

test("createAlert carries label, urgency and source", () => {
  const a = createAlert("alarm", "simulation", 1000);
  assert.equal(a.label, "Possible alarm");
  assert.equal(a.urgency, "urgent");
  assert.equal(a.source, "simulation");
  assert.equal(createAlert("nope", "microphone", 1000).type, "sound");
});

test("history is newest first and capped", () => {
  let h = [];
  for (let i = 0; i < 60; i++) h = addToHistory(h, createAlert("sound", "microphone", i));
  assert.equal(h.length, 50);
  assert.equal(h[0].at, 59);
});

test("every alert type has a vibration pattern", () => {
  for (const type of Object.keys(ALERT_TYPES)) {
    assert.ok(Array.isArray(VIBRATION_PATTERNS[type]) && VIBRATION_PATTERNS[type].length > 0, type);
  }
  assert.notDeepEqual(VIBRATION_PATTERNS.alarm, VIBRATION_PATTERNS.doorbell);
});

test("emergency message includes name, deaf note and location link", () => {
  const msg = buildEmergencyMessage({ name: "Joseph", location: { latitude: 8.123456, longitude: 4.654321 } });
  assert.match(msg, /Joseph/);
  assert.match(msg, /hard of hearing/);
  assert.match(msg, /maps\.google\.com\/\?q=8\.12346,4\.65432/);
});

test("emergency message without location says so honestly", () => {
  const msg = buildEmergencyMessage({});
  assert.match(msg, /cannot share my location/);
});

test("sms link cleans the number and encodes the message", () => {
  const link = smsLink("+234 801-234", "I need help & more");
  assert.ok(link.startsWith("sms:+234801234?&body="));
  assert.ok(link.includes(encodeURIComponent("I need help & more")));
});

// Synthetic real-world patterns (feature shapes a phone mic produces)
test("ding-dong doorbell pattern suggests doorbell first", () => {
  const r = classifySound({ rms: 0.16, peakFrequency: 660, spectralCentroid: 900,
    highRatio: 0.08, midRatio: 0.82, lowRatio: 0.1, flatness: 0.08,
    harmonicRatio: 0.9, burstCount: 2, durationMs: 900, pitchVariation: 0.25 }, 5);
  assert.equal(r.type, "doorbell");
  assert.equal(r.label, "Possible doorbell");
});

test("smoke alarm beeps suggest alarm, not generic sound", () => {
  const r = classifySound({ rms: 0.2, peakFrequency: 3100, spectralCentroid: 3200,
    highRatio: 0.85, midRatio: 0.14, lowRatio: 0.01, flatness: 0.05,
    harmonicRatio: 0.95, burstCount: 3, durationMs: 1200 }, 5);
  assert.equal(r.type, "alarm");
  assert.equal(r.label, "Possible alarm");
});

test("baby wail pattern suggests baby crying", () => {
  const frames = Array.from({ length: 20 }, (_, i) => ({
    rms: 0.18, peakFrequency: 450 + Math.sin(i / 3) * 220, spectralCentroid: 800,
    highRatio: 0.15, midRatio: 0.75, lowRatio: 0.1, flatness: 0.2,
    harmonicRatio: 0.7, burstCount: 2, durationMs: 1600, zeroCrossingRate: 0.08,
  }));
  const r = classifyWindow(frames, 5);
  assert.equal(r.type, "baby");
  assert.equal(r.label, "Possible baby crying");
});

test("speech pattern suggests possible voice calling", () => {
  const r = classifySound({ rms: 0.14, peakFrequency: 220, spectralCentroid: 1100,
    highRatio: 0.2, midRatio: 0.65, lowRatio: 0.15, flatness: 0.45,
    harmonicRatio: 0.35, burstCount: 5, durationMs: 1500, pitchVariation: 0.7 }, 5);
  assert.equal(r.type, "voice");
});

test("knock pattern suggests doorbell", () => {
  const r = classifySound({ rms: 0.22, peakFrequency: 140, spectralCentroid: 420,
    highRatio: 0.1, midRatio: 0.3, lowRatio: 0.6, flatness: 0.4,
    harmonicRatio: 0.3, burstCount: 3, durationMs: 500 }, 5);
  assert.equal(r.type, "doorbell");
});

test("every loud pattern suggests a named type, never bare sound", () => {
  const patterns = [
    { rms: 0.3, peakFrequency: 900, burstCount: 1, durationMs: 300 },
    { rms: 0.12, peakFrequency: 2500, highRatio: 0.6, burstCount: 2, durationMs: 800 },
    { rms: 0.5, peakFrequency: 120, flatness: 0.8, burstCount: 1, durationMs: 150 },
  ];
  for (const p of patterns) {
    const r = classifySound(p, 5);
    assert.ok(r && r.type !== "sound", JSON.stringify(r));
    assert.match(r.label, /^Possible /);
    assert.ok(["low", "medium", "high"].includes(r.confidence));
  }
});

test("YAMNet labels map to type-first suggestions", () => {
  const cases = [
    [[{ categoryName: "Doorbell", score: 0.62 }, { categoryName: "Speech", score: 0.2 }], "doorbell"],
    [[{ categoryName: "Smoke detector, smoke alarm", score: 0.71 }], "alarm"],
    [[{ categoryName: "Baby cry, infant cry", score: 0.55 }], "baby"],
    [[{ categoryName: "Speech", score: 0.8 }], "voice"],
    [[{ categoryName: "Knock", score: 0.4 }], "doorbell"],
  ];
  for (const [cats, type] of cases) {
    const r = mapYamnetCategories(cats);
    assert.equal(r.type, type);
    assert.match(r.label, /^Possible /);
  }
  assert.equal(mapYamnetCategories([{ categoryName: "Music", score: 0.9 }]), null);
  assert.equal(mapYamnetCategories([{ categoryName: "Doorbell", score: 0.05 }]), null);
});

test("YAMNet suggestion wins over weaker heuristic", () => {
  const y = mapYamnetCategories([{ categoryName: "Doorbell", score: 0.6 }]);
  const h = { type: "loud", label: "Possible loud bang", confidence: "medium", score: 0.55 };
  assert.equal(combineSuggestions(y, h).type, "doorbell");
  assert.equal(combineSuggestions(null, h).type, "loud");
});

test("alert headline is type first, confidence in detail", () => {
  const s = mapYamnetCategories([{ categoryName: "Doorbell", score: 0.62 }]);
  const a = createAlert(s.type, "microphone", 1000, s);
  assert.equal(a.label, "Possible doorbell");
  assert.match(a.detail, /confidence \(62%\)/);
  assert.match(a.detail, /Model heard: Doorbell/);
});

test("help message works with typed location when GPS is blocked", () => {
  const msg = buildEmergencyMessage({ name: "Joseph", manualLocation: "Bodija Market, Ibadan" });
  assert.match(msg, /My location: Bodija Market, Ibadan/);
  // GPS still wins when it is available.
  const gps = buildEmergencyMessage({
    location: { latitude: 7.4, longitude: 3.9 }, manualLocation: "Bodija",
  });
  assert.match(gps, /maps\.google\.com/);
});

test("location errors explain the reason and the Safari fix", () => {
  assert.match(locationErrorMessage(1), /blocked/);
  assert.match(locationErrorMessage(1), /Location Services, Safari Websites/);
  assert.match(locationErrorMessage(1), /type your location below/);
  assert.match(locationErrorMessage(3), /too long/);
  assert.match(locationErrorMessage(2), /type your location below/i);
});
