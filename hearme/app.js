import {
  ALERT_TYPES, VIBRATION_PATTERNS, DEFAULT_SETTINGS, clampSensitivity,
  thresholdForSensitivity, classifySound, createAlert, addToHistory,
  buildEmergencyMessage, smsLink, formatClock,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
const els = {
  status: $("status"), meter: $("meter-fill"), start: $("start-btn"), stop: $("stop-btn"),
  flash: $("flash"), alertBox: $("alert-box"), alertKicker: $("alert-kicker"),
  alertLabel: $("alert-label"), alertDetail: $("alert-detail"), alertTime: $("alert-time"),
  dismiss: $("dismiss-btn"), history: $("history"), historyEmpty: $("history-empty"),
  clear: $("clear-btn"), sensitivity: $("sensitivity"), sensitivityVal: $("sensitivity-val"),
  flashToggle: $("flash-toggle"), vibrationToggle: $("vibration-toggle"),
  name: $("name-input"), contact: $("contact-input"),
  helpBtn: $("help-btn"), helpOut: $("help-out"), helpText: $("help-text"),
  helpSms: $("help-sms"), helpShare: $("help-share"), helpCopy: $("help-copy"),
  helpNote: $("help-note"), wakeNote: $("wake-note"),
};

const SETTINGS_KEY = "hearme-settings";
const HISTORY_KEY = "hearme-history";

let settings = { ...DEFAULT_SETTINGS };
try { settings = { ...settings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; } catch {}
let history = [];
try { history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch {}

function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
function saveHistory() { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }

function applySettingsToForm() {
  els.sensitivity.value = clampSensitivity(settings.sensitivity);
  els.sensitivityVal.textContent = clampSensitivity(settings.sensitivity);
  els.flashToggle.checked = !!settings.flash;
  els.vibrationToggle.checked = !!settings.vibration;
  els.name.value = settings.name || "";
  els.contact.value = settings.contact || "";
}

function renderHistory() {
  els.history.innerHTML = "";
  els.historyEmpty.hidden = history.length > 0;
  for (const a of history) {
    const li = document.createElement("li");
    const left = document.createElement("span");
    left.innerHTML = `<span class="h-label"></span><br><span></span>`;
    left.querySelector(".h-label").textContent = a.label;
    left.lastElementChild.textContent = a.detail;
    const right = document.createElement("span");
    right.className = "h-meta";
    right.textContent = `${formatClock(a.at)} · ${a.source === "simulation" ? "demo" : "microphone"}`;
    li.append(left, right);
    els.history.append(li);
  }
}

let flashTimer = null;
function showAlert(alert) {
  els.alertBox.hidden = false;
  els.alertBox.className = `alert-box ${alert.urgency === "urgent" ? "urgent" : alert.urgency === "high" ? "high" : ""}`;
  els.alertKicker.textContent = alert.urgency === "urgent" ? "Urgent alert" : "Alert";
  els.alertLabel.textContent = alert.label;
  els.alertDetail.textContent = alert.detail;
  els.alertTime.textContent = formatClock(alert.at);
  els.alertBox.scrollIntoView({ behavior: "smooth", block: "center" });

  if (settings.flash) {
    els.flash.className = `flash ${alert.urgency === "urgent" ? "urgent" : ""}`;
    els.flash.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { els.flash.hidden = true; }, 3600);
  }
  if (settings.vibration && navigator.vibrate) {
    navigator.vibrate(VIBRATION_PATTERNS[alert.type] || [200]);
  }
  history = addToHistory(history, alert);
  saveHistory();
  renderHistory();
}

function trigger(type, source) { showAlert(createAlert(type, source)); }

els.dismiss.addEventListener("click", () => {
  els.alertBox.hidden = true;
  els.flash.hidden = true;
  if (navigator.vibrate) navigator.vibrate(0);
});
document.querySelectorAll("[data-sim]").forEach((btn) => {
  btn.addEventListener("click", () => trigger(btn.dataset.sim, "simulation"));
});
els.clear.addEventListener("click", () => { history = []; saveHistory(); renderHistory(); });

// Settings wiring
els.sensitivity.addEventListener("input", () => {
  settings.sensitivity = clampSensitivity(els.sensitivity.value);
  els.sensitivityVal.textContent = settings.sensitivity;
  saveSettings();
});
els.flashToggle.addEventListener("change", () => { settings.flash = els.flashToggle.checked; saveSettings(); });
els.vibrationToggle.addEventListener("change", () => { settings.vibration = els.vibrationToggle.checked; saveSettings(); });
els.name.addEventListener("input", () => { settings.name = els.name.value; saveSettings(); });
els.contact.addEventListener("input", () => { settings.contact = els.contact.value; saveSettings(); });

// Emergency help
els.helpBtn.addEventListener("click", () => {
  els.helpOut.hidden = false;
  els.helpNote.textContent = "Getting your location…";
  const finish = (location, note) => {
    const message = buildEmergencyMessage({ name: settings.name, location });
    els.helpText.value = message;
    els.helpSms.href = smsLink(settings.contact, message);
    els.helpNote.textContent = note;
  };
  if (!navigator.geolocation) { finish(null, "Location is not available on this device."); return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => finish({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }, "Location added. Choose how to send it."),
    () => finish(null, "Location permission was not given, so the message has no location."),
    { timeout: 8000 }
  );
});
els.helpCopy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(els.helpText.value); els.helpNote.textContent = "Copied."; }
  catch { els.helpText.select(); els.helpNote.textContent = "Select the text and copy it."; }
});
els.helpShare.addEventListener("click", async () => {
  if (navigator.share) {
    try { await navigator.share({ text: els.helpText.value }); } catch {}
  } else {
    els.helpNote.textContent = "Sharing is not available here. Use SMS or Copy.";
  }
});

// Microphone listening
let stream = null, audioCtx = null, rafId = null;
let lastAlertAt = 0, loudSince = 0, burstTimes = [], wasLoud = false;
let listening = false, wakeLock = null;

function setStatus(text, live = false) {
  els.status.textContent = text;
  els.status.classList.toggle("live", live);
}

async function requestWakeLock() {
  if (!listening || wakeLock || document.visibilityState !== "visible") return;
  if (!("wakeLock" in navigator)) {
    els.wakeNote.textContent = "This browser cannot keep the screen awake for HearMe, so please stop the screen from locking while you listen.";
    return;
  }
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    els.wakeNote.textContent = "Screen wake lock is on while listening. Keep this page in front; leaving it stops the microphone.";
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
      if (listening) {
        els.wakeNote.textContent = "Screen wake lock was released. Keep this page open and the screen on, or listening will stop.";
      }
    });
  } catch {
    wakeLock = null;
    els.wakeNote.textContent = "The browser did not allow a screen wake lock, so please stop the screen from locking while you listen.";
  }
}

async function releaseWakeLock() {
  const lock = wakeLock;
  wakeLock = null;
  try { await lock?.release(); } catch {}
}

document.addEventListener("visibilitychange", () => {
  if (listening && document.visibilityState === "visible") requestWakeLock();
});

async function startListening() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus("This browser does not support microphone listening. The demo buttons still work.");
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    setStatus("Microphone permission was not given. Allow the microphone, then tap Start listening again.");
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  const timeData = new Float32Array(analyser.fftSize);
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  els.start.disabled = true;
  els.stop.disabled = false;
  listening = true;
  requestWakeLock();
  setStatus("Listening now. Keep this page open with the screen on. Important sounds will appear here in big text.", true);

  const tick = () => {
    analyser.getFloatTimeDomainData(timeData);
    analyser.getByteFrequencyData(freqData);
    let sum = 0;
    for (const v of timeData) sum += v * v;
    const rms = Math.sqrt(sum / timeData.length);
    els.meter.style.width = `${Math.min(100, rms * 220)}%`;

    let peakBin = 0, total = 0, high = 0;
    const binHz = audioCtx.sampleRate / analyser.fftSize;
    for (let i = 1; i < freqData.length; i++) {
      total += freqData[i];
      if (i * binHz > 2000) high += freqData[i];
      if (freqData[i] > freqData[peakBin]) peakBin = i;
    }
    const now = Date.now();
    const threshold = thresholdForSensitivity(settings.sensitivity);
    const loud = rms >= threshold;
    if (loud && !wasLoud) { burstTimes.push(now); if (!loudSince) loudSince = now; }
    if (!loud) loudSince = 0;
    wasLoud = loud;
    burstTimes = burstTimes.filter((t) => now - t < 4000);

    if (loud && now - lastAlertAt > 4000) {
      const result = classifySound({
        rms,
        peakFrequency: peakBin * binHz,
        highRatio: total ? high / total : 0,
        burstCount: Math.max(1, burstTimes.length),
        durationMs: loudSince ? now - loudSince : 0,
      }, settings.sensitivity);
      if (result) {
        lastAlertAt = now;
        const alert = createAlert(result.type, "microphone", now);
        alert.detail = `${ALERT_TYPES[result.type].detail} (${result.confidence} confidence)`;
        showAlert(alert);
      }
    }
    rafId = requestAnimationFrame(tick);
  };
  tick();
}

function stopListening() {
  listening = false;
  releaseWakeLock();
  els.wakeNote.textContent = "";
  cancelAnimationFrame(rafId);
  stream?.getTracks().forEach((t) => t.stop());
  audioCtx?.close().catch(() => {});
  stream = null; audioCtx = null;
  els.meter.style.width = "0%";
  els.start.disabled = false;
  els.stop.disabled = true;
  setStatus("Stopped. Tap Start listening when you want HearMe to listen again.");
}

els.start.addEventListener("click", startListening);
els.stop.addEventListener("click", stopListening);

applySettingsToForm();
renderHistory();
