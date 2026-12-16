import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clampSensitivity, thresholdForSensitivity, classifySound, createAlert,
  addToHistory, buildEmergencyMessage, smsLink, VIBRATION_PATTERNS, ALERT_TYPES,
} from "../logic.js";

test("sensitivity clamps to 1..10", () => {
  assert.equal(clampSensitivity(0), 1);
  assert.equal(clampSensitivity(99), 10);
  assert.equal(clampSensitivity("x"), 5);
  assert.equal(clampSensitivity(7.6), 8);
});

test("higher sensitivity lowers the loudness threshold", () => {
  assert.ok(thresholdForSensitivity(10) < thresholdForSensitivity(5));
  assert.ok(thresholdForSensitivity(5) < thresholdForSensitivity(1));
  assert.equal(thresholdForSensitivity(5), 0.225);
});

test("quiet sound does not alert", () => {
  assert.equal(classifySound({ rms: 0.05, peakFrequency: 3000, highRatio: 0.9, burstCount: 3 }, 5), null);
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

test("two mid pitch bursts classify as possible doorbell", () => {
  const r = classifySound({ rms: 0.3, peakFrequency: 800, highRatio: 0.1, burstCount: 2, durationMs: 300 }, 5);
  assert.equal(r.type, "doorbell");
  assert.equal(r.confidence, "low");
});

test("sustained mid pitch sound classifies as possible baby, low confidence", () => {
  const r = classifySound({ rms: 0.4, peakFrequency: 550, highRatio: 0.1, burstCount: 1, durationMs: 1500 }, 5);
  assert.equal(r.type, "baby");
  assert.equal(r.confidence, "low");
});

test("very loud sound classifies as loud", () => {
  const r = classifySound({ rms: 0.6, peakFrequency: 150, highRatio: 0.05, burstCount: 1, durationMs: 100 }, 5);
  assert.equal(r.type, "loud");
});

test("sensitivity changes what triggers", () => {
  const features = { rms: 0.15, peakFrequency: 800, highRatio: 0.1, burstCount: 2, durationMs: 300 };
  assert.equal(classifySound(features, 1), null);
  assert.equal(classifySound(features, 10).type, "doorbell");
});

test("createAlert carries label, urgency and source", () => {
  const a = createAlert("alarm", "simulation", 1000);
  assert.equal(a.label, "ALARM");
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
