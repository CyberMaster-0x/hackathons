import {
  ALERT_TYPES, VIBRATION_PATTERNS, DEFAULT_SETTINGS, clampSensitivity,
  thresholdForSensitivity, effectiveThreshold, updateNoiseFloor,
  classifyWindow, mapYamnetCategories,
  combineSuggestions, createAlert, addToHistory,
  buildEmergencyMessage, locationErrorMessage, smsLink, formatClock,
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
  helpNote: $("help-note"), manualLocation: $("manual-location"), wakeNote: $("wake-note"),
  hearing: $("hearing"), sensReadout: $("sens-readout"), sensNote: $("sens-note"),
  modelNote: $("model-note"), stateWord: $("state-word"), wave: $("wave"),
};


// Sound wave bars, animated from the live microphone level.
const waveBars = [];
if (els.wave) {
  for (let i = 0; i < 36; i++) {
    const bar = document.createElement("i");
    const shape = 0.35 + 0.65 * Math.abs(Math.sin(i / 4.2));
    bar.dataset.shape = shape.toFixed(2);
    bar.style.height = `${10 + shape * 16}px`;
    els.wave.append(bar);
    waveBars.push(bar);
  }
}
function paintWave(level) {
  for (const bar of waveBars) {
    const shape = Number(bar.dataset.shape || 0.5);
    const jitter = 0.75 + Math.random() * 0.5;
    bar.style.height = `${Math.min(148, 10 + Math.sqrt(level) * 230 * shape * jitter)}px`;
  }
}
function restWave() {
  for (const bar of waveBars) {
    bar.style.height = `${10 + Number(bar.dataset.shape || 0.5) * 16}px`;
  }
}

// Section tabs: one view at a time, like an app.
const tabButtons = [...document.querySelectorAll("[data-view]")];
function showView(name) {
  for (const btn of tabButtons) {
    const active = btn.dataset.view === name;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
  document.querySelectorAll(".view").forEach((view) => {
    view.hidden = view.id !== `view-${name}`;
    view.classList.toggle("is-active", view.id === `view-${name}`);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
tabButtons.forEach((btn) => btn.addEventListener("click", () => showView(btn.dataset.view)));

const SETTINGS_KEY = "hearme-settings";
const HISTORY_KEY = "hearme-history";

let settings = { ...DEFAULT_SETTINGS };
try { settings = { ...settings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") }; } catch {}
if (!settings.sensVersion) {
  // One-time fix: the old default sensitivity was far too deaf on phone
  // microphones. Lift anyone still on an old stored value to at least 9.
  settings.sensitivity = Math.max(9, clampSensitivity(settings.sensitivity));
  settings.sensVersion = 2;
}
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
  if (els.manualLocation) els.manualLocation.value = settings.manualLocation || "";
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
  els.dismiss.focus({ preventScroll: true });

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

// Live sensitivity readout, shown on Listen and in Settings so the effect
// of the slider is visible: current level against the trigger threshold.
let lastLevel = 0, noiseFloor = 0.002;
function renderSensitivity() {
  const s = clampSensitivity(settings.sensitivity);
  const threshold = effectiveThreshold(s, noiseFloor);
  const text = `Sensitivity ${s} of 10 · triggers above ${threshold.toFixed(3)}`
    + ` · room noise ${noiseFloor.toFixed(3)} · level ${lastLevel.toFixed(3)}`;
  if (els.sensReadout) els.sensReadout.textContent = text;
  if (els.sensNote) els.sensNote.textContent =
    `Higher hears quieter sounds. Changes apply immediately, even while listening. ${text}.`;
}

// Settings wiring. The listening loop reads settings.sensitivity on every
// frame, so moving this slider takes effect at once, no restart needed.
els.sensitivity.addEventListener("input", () => {
  settings.sensitivity = clampSensitivity(els.sensitivity.value);
  els.sensitivityVal.textContent = settings.sensitivity;
  // Forget any inflated noise floor so the new sensitivity is felt now.
  noiseFloor = Math.min(noiseFloor, thresholdForSensitivity(settings.sensitivity));
  saveSettings();
  renderSensitivity();
});
els.flashToggle.addEventListener("change", () => { settings.flash = els.flashToggle.checked; saveSettings(); });
els.vibrationToggle.addEventListener("change", () => { settings.vibration = els.vibrationToggle.checked; saveSettings(); });
els.name.addEventListener("input", () => { settings.name = els.name.value; saveSettings(); });
els.contact.addEventListener("input", () => { settings.contact = els.contact.value; saveSettings(); });

// Emergency help. Location is requested only when the button is tapped,
// never on page load. If GPS is blocked, the typed location is used so
// the message can still be sent straight away.
let gpsLocation = null;
function refreshHelpMessage(note) {
  const message = buildEmergencyMessage({
    name: settings.name, location: gpsLocation,
    manualLocation: settings.manualLocation || "",
  });
  els.helpText.value = message;
  els.helpSms.href = smsLink(settings.contact, message);
  if (note) els.helpNote.textContent = note;
}
els.manualLocation?.addEventListener("input", () => {
  settings.manualLocation = els.manualLocation.value;
  saveSettings();
  if (!els.helpOut.hidden) refreshHelpMessage();
});
els.helpBtn.addEventListener("click", () => {
  els.helpOut.hidden = false;
  // Show a sendable message immediately, before GPS answers.
  refreshHelpMessage("Getting your location… You can send this message now, or wait for GPS.");
  if (!navigator.geolocation) {
    refreshHelpMessage("This browser has no location support. Type your location below and send.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      gpsLocation = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      refreshHelpMessage("GPS location added. Choose how to send it.");
    },
    (err) => {
      gpsLocation = null;
      refreshHelpMessage(locationErrorMessage(err && err.code));
    },
    { timeout: 10000, maximumAge: 60000 }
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
let stream = null, audioCtx = null, rafId = null, processor = null;
let lastAlertAt = 0, lastAlertType = "", loudSince = 0, burstTimes = [], wasLoud = false;
let listening = false, wakeLock = null;
let featureFrames = [], lastModelRun = 0, lastReadoutAt = 0, yamnetSuggestion = null;
let pcmChunks = [], pcmSamples = 0; // about 3 seconds of raw audio for YAMNet
let audioClassifier = null, modelState = "idle"; // idle|loading|ready|failed

// YAMNet through MediaPipe Tasks Audio, loaded lazily from CDN. Audio is
// classified on this device; only the model file is downloaded once.
async function loadSoundModel() {
  if (modelState === "loading" || modelState === "ready") return;
  modelState = "loading";
  els.modelNote.textContent = "Loading sound recognition model (one time download, about 4 MB). Pattern detection works meanwhile.";
  try {
    const { AudioClassifier, FilesetResolver } = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-audio@0.10.14/+esm"
    );
    const fileset = await FilesetResolver.forAudioTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-audio@0.10.14/wasm"
    );
    audioClassifier = await AudioClassifier.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          "https://huggingface.co/litert-community/MediaPipe-AudioClassifier-YAMNet/resolve/main/yamnet.tflite",
      },
      maxResults: 8,
    });
    modelState = "ready";
    els.modelNote.textContent = "Sound recognition model ready. HearMe suggests the type of sound it hears, on this device.";
  } catch {
    modelState = "failed";
    els.modelNote.textContent = "Sound model could not load (network). Using pattern detection to suggest the sound type instead.";
  }
}

function recentPcm(seconds = 2) {
  const want = Math.floor((audioCtx?.sampleRate || 44100) * seconds);
  const out = new Float32Array(Math.min(want, pcmSamples));
  let pos = out.length;
  for (let i = pcmChunks.length - 1; i >= 0 && pos > 0; i--) {
    const chunk = pcmChunks[i];
    const take = Math.min(chunk.length, pos);
    out.set(chunk.subarray(chunk.length - take), pos - take);
    pos -= take;
  }
  return out;
}

function runYamnet() {
  if (modelState !== "ready" || !audioClassifier || pcmSamples < audioCtx.sampleRate * 0.6) return;
  try {
    const results = audioClassifier.classify(recentPcm(2), audioCtx.sampleRate);
    const categories = results?.[0]?.classifications?.[0]?.categories || [];
    yamnetSuggestion = mapYamnetCategories(categories, 0.28 - 0.015 * clampSensitivity(settings.sensitivity));
  } catch { yamnetSuggestion = null; }
}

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
    // Raw audio: noise suppression and auto gain hide doorbells and alarms.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch {
      setStatus("Microphone permission was not given. Allow the microphone, then tap Start listening again.");
      return;
    }
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  await audioCtx.resume().catch(() => {});
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.35;
  source.connect(analyser);

  // Capture raw PCM for YAMNet (ScriptProcessor works in Safari and Chrome).
  processor = audioCtx.createScriptProcessor(4096, 1, 1);
  const mute = audioCtx.createGain();
  mute.gain.value = 0;
  processor.onaudioprocess = (e) => {
    const data = e.inputBuffer.getChannelData(0);
    pcmChunks.push(new Float32Array(data));
    pcmSamples += data.length;
    const cap = audioCtx.sampleRate * 3;
    while (pcmSamples > cap && pcmChunks.length > 1) {
      pcmSamples -= pcmChunks[0].length;
      pcmChunks.shift();
    }
  };
  source.connect(processor);
  processor.connect(mute);
  mute.connect(audioCtx.destination);

  const timeData = new Float32Array(analyser.fftSize);
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  els.start.disabled = true;
  els.stop.disabled = false;
  listening = true;
  document.body.classList.add("listening");
  if (els.stateWord) els.stateWord.textContent = "Listening now";
  featureFrames = []; burstTimes = []; loudSince = 0; wasLoud = false; noiseFloor = 0.002; lastLevel = 0; renderSensitivity();
  requestWakeLock();
  loadSoundModel();
  setStatus("Listening now. Keep this page open with the screen on. HearMe will suggest the type of sound it hears.", true);
  els.hearing.textContent = "Hearing: quiet";

  const tick = () => {
    if (!listening) return;
    analyser.getFloatTimeDomainData(timeData);
    analyser.getByteFrequencyData(freqData);
    let sum = 0, crossings = 0;
    for (let i = 0; i < timeData.length; i++) {
      sum += timeData[i] * timeData[i];
      if (i > 0 && (timeData[i] >= 0) !== (timeData[i - 1] >= 0)) crossings++;
    }
    const rms = Math.sqrt(sum / timeData.length);
    els.meter.style.width = `${Math.min(100, Math.sqrt(rms) * 240)}%`;
    paintWave(rms);

    // Spectral features from the FFT magnitude spectrum.
    const binHz = audioCtx.sampleRate / analyser.fftSize;
    let peakBin = 1, total = 0, low = 0, mid = 0, high = 0, weighted = 0, logSum = 0, bins = 0;
    for (let i = 1; i < freqData.length; i++) {
      const hz = i * binHz;
      if (hz > 8000) break;
      const mag = freqData[i] / 255;
      total += mag; weighted += mag * hz; bins++;
      logSum += Math.log(mag + 1e-4);
      if (hz < 300) low += mag; else if (hz <= 2000) mid += mag; else high += mag;
      if (freqData[i] > freqData[peakBin]) peakBin = i;
    }
    const centroid = total ? weighted / total : 0;
    const flatness = total && bins
      ? Math.min(1, Math.exp(logSum / bins) / (total / bins))
      : 0.5;
    const peakMag = freqData[peakBin] / 255;
    const harmonicRatio = total ? Math.min(1, (peakMag * bins) / (total * 6)) : 0;

    const now = Date.now();
    lastLevel = rms;
    // Room noise floor learned from quiet moments only, and capped so it
    // can never cancel out a high sensitivity setting.
    noiseFloor = updateNoiseFloor(noiseFloor, rms, settings.sensitivity);
    const threshold = effectiveThreshold(settings.sensitivity, noiseFloor);
    if (now - lastReadoutAt > 200) { lastReadoutAt = now; renderSensitivity(); }
    const loud = rms >= threshold;
    if (loud && !wasLoud) { burstTimes.push(now); if (!loudSince) loudSince = now; }
    if (!loud && now - (burstTimes[burstTimes.length - 1] || 0) > 1200) loudSince = 0;
    wasLoud = loud;
    burstTimes = burstTimes.filter((t) => now - t < 5000);

    featureFrames.push({
      at: now, rms,
      peakFrequency: peakBin * binHz,
      spectralCentroid: centroid,
      highRatio: total ? high / total : 0,
      midRatio: total ? mid / total : 0,
      lowRatio: total ? low / total : 0,
      flatness, harmonicRatio,
      zeroCrossingRate: crossings / timeData.length,
      burstCount: Math.max(1, burstTimes.length),
      durationMs: loudSince ? now - loudSince : 0,
    });
    featureFrames = featureFrames.filter((f) => now - f.at < 2500);

    if (loud) {
      // Let the event develop briefly so bursts and pitch movement count,
      // then suggest a type. YAMNet runs at most twice a second.
      if (now - lastModelRun > 550) { lastModelRun = now; runYamnet(); }
      const heuristic = classifyWindow(featureFrames, settings.sensitivity);
      const suggestion = combineSuggestions(yamnetSuggestion, heuristic);
      if (suggestion) {
        els.hearing.textContent =
          `Hearing: ${suggestion.label.toLowerCase()} (${suggestion.confidence} confidence)`;
        const cooledDown = now - lastAlertAt > 6000 || suggestion.type !== lastAlertType;
        const developed = loudSince && now - loudSince > 450;
        const urgent = suggestion.type === "alarm" && suggestion.score >= 0.5;
        const scoreFloor = Math.max(0.22, 0.4 - 0.015 * clampSensitivity(settings.sensitivity));
        if ((developed || urgent) && cooledDown && suggestion.score >= scoreFloor) {
          lastAlertAt = now;
          lastAlertType = suggestion.type;
          showAlert(createAlert(suggestion.type, "microphone", now, suggestion));
        }
      }
    } else if (now - lastAlertAt > 2500) {
      els.hearing.textContent = "Hearing: quiet";
      yamnetSuggestion = null;
    }
    rafId = requestAnimationFrame(tick);
  };
  tick();
}

function stopListening() {
  listening = false;
  document.body.classList.remove("listening");
  if (els.stateWord) els.stateWord.textContent = "Not listening";
  restWave();
  releaseWakeLock();
  els.wakeNote.textContent = "";
  els.hearing.textContent = "";
  cancelAnimationFrame(rafId);
  processor?.disconnect();
  processor = null;
  stream?.getTracks().forEach((t) => t.stop());
  audioCtx?.close().catch(() => {});
  stream = null; audioCtx = null;
  pcmChunks = []; pcmSamples = 0; featureFrames = [];
  els.meter.style.width = "0%";
  els.start.disabled = false;
  els.stop.disabled = true;
  setStatus("Stopped. Tap Start listening when you want HearMe to listen again.");
}

els.start.addEventListener("click", startListening);
els.stop.addEventListener("click", stopListening);

applySettingsToForm();
renderHistory();
renderSensitivity();

// Deep links for demos and judges: #try, #history, #help, #settings,
// or #demo-alarm / #demo-doorbell / #demo-baby / #demo-name.
const hash = location.hash.replace("#", "");
if (["listen", "try", "history", "help", "settings"].includes(hash)) showView(hash);
if (hash.startsWith("demo-")) {
  const type = hash.slice(5);
  if (ALERT_TYPES[type]) trigger(type, "simulation");
}
