// SolarSizer logic tests. Run: node tests/logic.test.js
const assert = require('assert');
const S = require('../logic.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function near(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`); }

// Runtime tracker: the exact examples Joseph asked for.
test('TV + fan on full 5kWh lasts about 31 hours', () => {
  near(S.runtimeHours(132, 5, 100), 31.4, 0.2, 'tv+fan');
});
test('TV only lasts longer than TV + fan', () => {
  assert.ok(S.runtimeHours(72, 5, 100) > S.runtimeHours(132, 5, 100));
  near(S.runtimeHours(72, 5, 100), 57.5, 0.3, 'tv only');
});
test('TV + 3 fans + lights drops to about 13 hours', () => {
  near(S.runtimeHours(324, 5, 100), 12.8, 0.2, 'heavy load');
});
test('82% charge gives about 25.7 hours on TV + fan', () => {
  near(S.runtimeHours(132, 5, 82), 25.7, 0.2, '82 pct');
});
test('half charge halves the hours', () => {
  near(S.runtimeHours(132, 5, 50), S.runtimeHours(132, 5, 100) / 2, 0.01, 'half');
});
test('no load or no battery gives zero hours, never NaN', () => {
  assert.strictEqual(S.runtimeHours(0, 5, 100), 0);
  assert.strictEqual(S.runtimeHours(132, 0, 100), 0);
  assert.strictEqual(S.runtimeHours(NaN, NaN, NaN), 0);
});
test('bigger battery lasts proportionally longer', () => {
  near(S.runtimeHours(132, 10, 100), S.runtimeHours(132, 5, 100) * 2, 0.01, 'double');
});

// Load summary
test('essential preset load and daily energy', () => {
  const s = S.loadSummary(S.MODES.essential);
  assert.strictEqual(s.loadW, 72 + 60 + 72 + 80);
  near(s.dailyKwh, (72*8 + 60*12 + 72*8 + 80*8) / 1000, 0.001, 'daily');
});
test('quantities multiply watts', () => {
  assert.strictEqual(S.loadSummary({ fan: 3 }).loadW, 180);
});
test('motor surge exceeds running load', () => {
  const s = S.loadSummary({ pump: 1, tv: 1 });
  assert.ok(s.surgeW > s.loadW);
  near(s.surgeW, 722 + 650 * 1.5, 0.01, 'surge');
});
test('unknown appliances and silly quantities are clamped', () => {
  assert.strictEqual(S.loadSummary({ nope: 5, fan: 999 }).loadW, 60 * 20);
  assert.strictEqual(S.loadSummary(null).loadW, 0);
});

// Sizing
test('full house needs more panels and battery than essential', () => {
  const a = S.sizeSystem({ selection: S.MODES.essential, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  const b = S.sizeSystem({ selection: S.MODES.full, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  assert.ok(b.panels > a.panels && b.batteryKwh >= a.batteryKwh && b.inverterKva > a.inverterKva);
  assert.ok(b.costHigh > a.costHigh);
});
test('more sun hours means fewer or equal panels', () => {
  const south = S.sizeSystem({ selection: S.MODES.comfort, sunHours: 4.5, backupHours: 8, nepaHours: 6 });
  const north = S.sizeSystem({ selection: S.MODES.comfort, sunHours: 6.0, backupHours: 8, nepaHours: 6 });
  assert.ok(north.panels <= south.panels);
});
test('recommended battery actually carries the load for backup hours', () => {
  const r = S.sizeSystem({ selection: S.MODES.comfort, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  assert.ok(S.runtimeHours(r.loadW, r.batteryKwh, 100) >= 8 - 0.01);
});
test('empty selection sizes to zero, no NaN', () => {
  const r = S.sizeSystem({ selection: {} });
  assert.strictEqual(r.panels, 0); assert.strictEqual(r.costMid, 0);
});
test('cost range is ordered and in naira millions for full house', () => {
  const r = S.sizeSystem({ selection: S.MODES.full, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  assert.ok(r.costLow < r.costMid && r.costMid < r.costHigh);
  assert.ok(r.costMid > 1000000);
});

// Savings
test('generator savings and payback', () => {
  const s = S.savings({ genHoursPerDay: 5, fuelPricePerLitre: 950, costMid: 2650000 });
  assert.strictEqual(s.monthlySaving, Math.round(5 * 0.8 * 950 * 30));
  near(s.paybackMonths, 2650000 / s.monthlySaving, 0.2, 'payback');
});
test('no generator hours means no saving and no payback claim', () => {
  const s = S.savings({ genHoursPerDay: 0, costMid: 1000000 });
  assert.strictEqual(s.monthlySaving, 0); assert.strictEqual(s.paybackMonths, 0);
});

// Sun curve + formatting
test('sun peaks at midday and is zero at night', () => {
  assert.ok(S.sunFraction(13) > 0.95);
  assert.strictEqual(S.sunFraction(2), 0);
  assert.ok(S.sunFraction(9) < S.sunFraction(13));
});
test('naira formatting', () => {
  assert.strictEqual(S.formatNaira(2400000), '₦2.4m');
  assert.strictEqual(S.formatNaira(68000), '₦68k');
  assert.strictEqual(S.formatNairaFull(1234567), '₦1,234,567');
});

// Editable wattage, quantity and hours per gadget. People own different
// wattages of the same gadget, so no figure may stay fixed.
test('user wattage replaces the typical wattage', () => {
  const s = S.loadSummary({ tv: 1, fan: 1 }, { tv: { watts: 150 }, fan: { watts: 35 } });
  assert.strictEqual(s.loadW, 185);
  assert.strictEqual(s.items.find(i => i.id === 'tv').unitWatts, 150);
});
test('watts are per gadget, quantity multiplies them', () => {
  const s = S.loadSummary({ tv: { qty: 2, watts: 120, hours: 5 } });
  assert.strictEqual(s.loadW, 240);
  near(s.dailyKwh, 1.2, 0.001, 'two tv daily');
});
test('user hours change daily energy, not the instant load', () => {
  const a = S.loadSummary({ fan: 1 }, { fan: { hours: 12 } });
  const b = S.loadSummary({ fan: 1 }, { fan: { hours: 4 } });
  assert.strictEqual(a.loadW, b.loadW);
  near(a.dailyWh, b.dailyWh * 3, 0.01, 'hours scale energy');
});
test('a bigger TV shortens battery runtime', () => {
  const small = S.loadSummary({ tv: 1 }, { tv: { watts: 45 } });
  const big = S.loadSummary({ tv: 1 }, { tv: { watts: 180 } });
  assert.ok(S.runtimeHours(small.loadW, 5, 100) > S.runtimeHours(big.loadW, 5, 100) * 3);
});
test('motor surge uses one gadget at the user wattage', () => {
  const s = S.loadSummary({ pump: 2 }, { pump: { watts: 1000 } });
  assert.strictEqual(s.loadW, 2000);
  near(s.surgeW, 2000 + 1000 * 1.5, 0.01, 'surge one motor');
});
test('custom gadget joins load, energy and surge', () => {
  const custom = [{ id: 'custom-1', name: 'Microwave', watts: 1200, hours: 0.5, motor: false }];
  const s = S.loadSummary({ 'custom-1': 1, tv: 1 }, {}, custom);
  assert.strictEqual(s.loadW, 1272);
  near(s.dailyWh, 1200 * 0.5 + 72 * 8, 0.01, 'custom daily');
  assert.strictEqual(s.items[0].name, 'Microwave');
});
test('custom gadget figures stay editable after adding', () => {
  const custom = [{ id: 'custom-1', name: 'Big freezer', watts: 350, hours: 12, motor: true }];
  const s = S.loadSummary({ 'custom-1': 2 }, { 'custom-1': { watts: 280, hours: 10 } }, custom);
  assert.strictEqual(s.loadW, 560);
  near(s.dailyKwh, 5.6, 0.001, 'edited custom daily');
});
test('silly entered figures are clamped, never NaN', () => {
  const s = S.loadSummary({ tv: { qty: 99, watts: 999999, hours: 99 } });
  assert.strictEqual(s.loadW, 20 * 10000);
  assert.ok(s.items[0].hours <= 24 && isFinite(s.dailyWh));
  const z = S.loadSummary({ tv: { qty: 1, watts: 'abc', hours: 'x' } });
  assert.strictEqual(z.loadW, 72);
});
test('edited figures flow through full sizing', () => {
  const base = S.sizeSystem({ selection: S.MODES.essential, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  const heavy = S.sizeSystem({
    selection: S.MODES.essential, sunHours: 5.2, backupHours: 8, nepaHours: 6,
    overrides: { tv: { watts: 200, hours: 14 }, fridge: { watts: 300 } }
  });
  assert.ok(heavy.loadW > base.loadW && heavy.dailyKwh > base.dailyKwh);
  assert.ok(heavy.panels >= base.panels);
});

test('feasibility verdict and panel energy are reported', () => {
  const r = S.sizeSystem({ selection: S.MODES.essential, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  assert.ok(r.panelDailyKwh > 0 && r.batteryUsableKwh > 0);
  assert.ok(/workable|care/.test(r.verdict));
  assert.ok(Array.isArray(r.warnings));
});
test('heavy simultaneous load gets a plain warning', () => {
  const r = S.sizeSystem({ selection: { ac: 3, pump: 1, freezer: 1 }, sunHours: 5.2, backupHours: 8, nepaHours: 6 });
  assert.ok(r.loadW >= 3000);
  assert.ok(r.warnings.some(w => /heavy load|stagger/.test(w)));
});
test('plan leaning on NEPA is flagged', () => {
  const r = S.sizeSystem({ selection: S.MODES.comfort, sunHours: 4.5, backupHours: 8, nepaHours: 12 });
  assert.ok(r.warnings.some(w => /NEPA/.test(w)));
});

console.log(`\n${passed} tests passed`);
