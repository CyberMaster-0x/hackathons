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

console.log(`\n${passed} tests passed`);
