// SolarSizer NG core maths. Pure functions, no DOM, tested in tests/logic.test.js.
// Works in the browser (window.SolarSizer) and in Node (module.exports).
(function (global) {
  'use strict';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function round(v, dp) { var f = Math.pow(10, dp || 0); return Math.round(v * f) / f; }

  // Nigerian home appliances: typical watts, typical hours used per day,
  // motor = pulls extra power when it starts (surge), mode = preset group.
  var APPLIANCES = [
    { id: 'tv',      icon: '📺', name: 'TV and decoder',      watts: 72,  hours: 8,  motor: false, mode: 'essential' },
    { id: 'fan',     icon: '🌀', name: 'Standing fan',        watts: 60,  hours: 12, motor: true,  mode: 'essential' },
    { id: 'lights',  icon: '💡', name: 'LED bulbs (set of 8)', watts: 72, hours: 8,  motor: false, mode: 'essential' },
    { id: 'laptop',  icon: '💻', name: 'Laptop and phones',   watts: 80,  hours: 8,  motor: false, mode: 'essential' },
    { id: 'fridge',  icon: '🧊', name: 'Fridge',              watts: 150, hours: 14, motor: true,  mode: 'comfort' },
    { id: 'freezer', icon: '❄️', name: 'Deep freezer',        watts: 200, hours: 14, motor: true,  mode: 'comfort' },
    { id: 'washer',  icon: '👕', name: 'Washing machine',     watts: 500, hours: 1,  motor: true,  mode: 'comfort' },
    { id: 'blender', icon: '🥤', name: 'Blender',             watts: 400, hours: 0.5, motor: true, mode: 'comfort' },
    { id: 'pump',    icon: '💧', name: 'Pumping machine',     watts: 650, hours: 1,  motor: true,  mode: 'full' },
    { id: 'ac',      icon: '🌡️', name: 'Air conditioner 1hp', watts: 900, hours: 6,  motor: true,  mode: 'full' }
  ];

  var MODES = {
    essential: { tv: 1, fan: 1, lights: 1, laptop: 1 },
    comfort:   { tv: 1, fan: 2, lights: 1, laptop: 1, fridge: 1, freezer: 1, washer: 1, blender: 1 },
    full:      { tv: 1, fan: 3, lights: 1, laptop: 1, fridge: 1, freezer: 1, washer: 1, blender: 1, pump: 1, ac: 1 }
  };

  // Average peak sun hours by Nigerian region (guide figures).
  var REGIONS = {
    south:  { label: 'South (Lagos, Port Harcourt, Ibadan)', sunHours: 4.5 },
    middle: { label: 'Middle Belt (Abuja, Jos, Ilorin)',     sunHours: 5.2 },
    north:  { label: 'North (Kano, Kaduna, Maiduguri)',      sunHours: 6.0 }
  };

  var PANEL_WATTS = 550;
  var PANEL_DERATE = 0.78;      // heat, dust, cable and controller losses
  var LITHIUM_DOD = 0.9;        // usable share of a lithium battery
  var INVERTER_EFF = 0.92;      // inverter conversion loss
  var SURGE_FACTOR = 2.5;       // motor start-up pull vs running watts
  var POWER_FACTOR = 0.8;       // watts to VA
  var BATTERY_SIZES_KWH = [2.5, 5, 7.5, 10, 15, 20, 30];
  var INVERTER_SIZES_KVA = [1.5, 2.5, 3.5, 5, 7.5, 10, 15];

  // Nigerian market guide ranges in naira (Dec 2026, not a seller quote).
  var PRICES = {
    panel550:    { low: 165000, high: 225000 },
    batteryKwh:  { low: 230000, high: 320000 },   // lithium, per kWh
    inverterKva: { low: 110000, high: 160000 },   // hybrid, per kVA
    installShare: { low: 0.12, high: 0.18 }       // mounting, cables, labour
  };

  function appliance(id) {
    for (var i = 0; i < APPLIANCES.length; i++) if (APPLIANCES[i].id === id) return APPLIANCES[i];
    return null;
  }

  // selection: { applianceId: quantity }. Returns load, daily energy, surge.
  function loadSummary(selection) {
    var loadW = 0, dailyWh = 0, biggestMotorW = 0, items = [];
    APPLIANCES.forEach(function (a) {
      var qty = clamp(Math.round(+((selection || {})[a.id]) || 0), 0, 20);
      if (!qty) return;
      var w = a.watts * qty;
      loadW += w;
      dailyWh += w * a.hours;
      // Motors do not all start in the same second. The inverter must
      // survive the single biggest motor starting on top of the load.
      if (a.motor) biggestMotorW = Math.max(biggestMotorW, a.watts);
    });
    var surgeW = loadW + biggestMotorW * (SURGE_FACTOR - 1);
    APPLIANCES.forEach(function (a) {
      var qty = clamp(Math.round(+((selection || {})[a.id]) || 0), 0, 20);
      if (!qty) return;
      var w = a.watts * qty;
      items.push({ id: a.id, name: a.name, icon: a.icon, qty: qty, watts: w, hours: a.hours, dailyWh: w * a.hours });
    });
    items.sort(function (x, y) { return y.dailyWh - x.dailyWh; });
    return { loadW: loadW, dailyWh: dailyWh, dailyKwh: dailyWh / 1000, surgeW: surgeW, items: items };
  }

  // How long a battery carries a load. The heart of the runtime tracker:
  // TV + fan (132W) on a full 5 kWh lithium battery lasts far longer than
  // TV + 3 fans + lights (324W), and turning things off raises the hours.
  function runtimeHours(loadW, batteryKwh, chargePct) {
    loadW = Math.max(0, +loadW || 0);
    batteryKwh = clamp(+batteryKwh || 0, 0, 100);
    chargePct = clamp(+chargePct == null || isNaN(+chargePct) ? 100 : +chargePct, 0, 100);
    if (!loadW || !batteryKwh || !chargePct) return 0;
    var usableWh = batteryKwh * 1000 * LITHIUM_DOD * INVERTER_EFF * (chargePct / 100);
    return usableWh / loadW;
  }

  function pickSize(sizes, need) {
    for (var i = 0; i < sizes.length; i++) if (sizes[i] >= need) return sizes[i];
    return sizes[sizes.length - 1];
  }

  // Full sizing: panels, battery, inverter, cost range.
  function sizeSystem(opts) {
    opts = opts || {};
    var sum = loadSummary(opts.selection);
    var sunHours = clamp(+opts.sunHours || 5.2, 2, 8);
    var backupHours = clamp(+opts.backupHours || 8, 1, 24);
    var nepaHours = clamp(+opts.nepaHours == null ? 6 : +opts.nepaHours, 0, 24);

    // Panels must refill a normal day of use. NEPA hours reduce what solar
    // alone must supply, but never below half the day (NEPA is not promised).
    var solarShare = clamp(1 - nepaHours / 24, 0.5, 1);
    var panelWattsNeeded = sum.dailyWh * solarShare / (sunHours * PANEL_DERATE);
    var panels = sum.dailyWh ? Math.max(1, Math.ceil(panelWattsNeeded / PANEL_WATTS)) : 0;

    // Battery must carry the chosen load for the backup hours wanted.
    var batteryNeedKwh = sum.loadW * backupHours / (1000 * LITHIUM_DOD * INVERTER_EFF);
    var batteryKwh = sum.loadW ? pickSize(BATTERY_SIZES_KWH, batteryNeedKwh) : 0;

    // Inverter must survive motor start-up surge, with headroom.
    var inverterNeedKva = sum.surgeW / POWER_FACTOR / 1000 * 1.15;
    var inverterKva = sum.loadW ? pickSize(INVERTER_SIZES_KVA, inverterNeedKva) : 0;

    var partsLow = panels * PRICES.panel550.low + batteryKwh * PRICES.batteryKwh.low + inverterKva * PRICES.inverterKva.low;
    var partsHigh = panels * PRICES.panel550.high + batteryKwh * PRICES.batteryKwh.high + inverterKva * PRICES.inverterKva.high;
    var costLow = partsLow * (1 + PRICES.installShare.low);
    var costHigh = partsHigh * (1 + PRICES.installShare.high);

    return {
      loadW: sum.loadW, dailyWh: sum.dailyWh, dailyKwh: sum.dailyKwh,
      surgeW: sum.surgeW, items: sum.items,
      sunHours: sunHours, backupHours: backupHours, nepaHours: nepaHours,
      panels: panels, panelWatts: panels * PANEL_WATTS,
      batteryKwh: batteryKwh, batteryNeedKwh: round(batteryNeedKwh, 2),
      inverterKva: inverterKva,
      costLow: Math.round(costLow), costHigh: Math.round(costHigh),
      costMid: Math.round((costLow + costHigh) / 2)
    };
  }

  // Generator money saved. A small generator burns about 0.8 litres an hour
  // under a home load. Solar replaces those generator hours.
  function savings(opts) {
    opts = opts || {};
    var genHours = clamp(+opts.genHoursPerDay == null ? 5 : +opts.genHoursPerDay, 0, 24);
    var fuelPrice = clamp(+opts.fuelPricePerLitre || 950, 0, 5000);
    var litresPerHour = clamp(+opts.litresPerHour || 0.8, 0.1, 5);
    var costMid = Math.max(0, +opts.costMid || 0);
    var monthly = genHours * litresPerHour * fuelPrice * 30;
    return {
      monthlySaving: Math.round(monthly),
      yearlySaving: Math.round(monthly * 12),
      paybackMonths: monthly > 0 && costMid > 0 ? round(costMid / monthly, 1) : 0
    };
  }

  // Sun curve: output fraction through the day, peak at 1pm.
  function sunFraction(hour) {
    hour = clamp(+hour || 0, 0, 24);
    if (hour <= 6.5 || hour >= 18.5) return 0;
    return Math.sin(Math.PI * (hour - 6.5) / 12);
  }

  function formatNaira(v) {
    v = Math.round(+v || 0);
    if (v >= 1000000) return '₦' + round(v / 1000000, 2).toFixed(2).replace(/0$/, '') + 'm';
    if (v >= 1000) return '₦' + Math.round(v / 1000) + 'k';
    return '₦' + v;
  }

  function formatNairaFull(v) {
    return '₦' + Math.round(+v || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var api = {
    APPLIANCES: APPLIANCES, MODES: MODES, REGIONS: REGIONS, PRICES: PRICES,
    PANEL_WATTS: PANEL_WATTS, BATTERY_SIZES_KWH: BATTERY_SIZES_KWH,
    INVERTER_SIZES_KVA: INVERTER_SIZES_KVA,
    clamp: clamp, round: round, appliance: appliance,
    loadSummary: loadSummary, runtimeHours: runtimeHours,
    sizeSystem: sizeSystem, savings: savings, sunFraction: sunFraction,
    formatNaira: formatNaira, formatNairaFull: formatNairaFull
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SolarSizer = api;
})(typeof window !== 'undefined' ? window : globalThis);
