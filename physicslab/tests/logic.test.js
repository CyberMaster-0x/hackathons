// PhysicsLab logic tests. Run: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

const near = (a, b, eps = 0.01) => Math.abs(a - b) <= eps;

test('projectile 45 degrees matches R = v^2 / g', () => {
  const p = L.projectile(28, 45, 9.81, 0);
  assert.ok(near(p.range, (28 * 28) / 9.81, 0.05), p.range);
  assert.ok(near(p.maxHeight, Math.pow(28 * Math.SQRT1_2, 2) / (2 * 9.81), 0.05));
  assert.ok(near(p.flightTime, 2 * p.timeToPeak, 0.001));
});

test('45 degrees beats 30 and 60 at same speed from ground', () => {
  const r45 = L.projectile(30, 45, 9.81, 0).range;
  assert.ok(r45 > L.projectile(30, 30, 9.81, 0).range);
  assert.ok(r45 > L.projectile(30, 60, 9.81, 0).range);
  // 30 and 60 are symmetric from ground level
  assert.ok(near(L.projectile(30, 30, 9.81, 0).range, L.projectile(30, 60, 9.81, 0).range, 0.05));
});

test('moon gravity flies much farther than earth', () => {
  const earth = L.projectile(28, 45, L.GRAVITY.earth, 0).range;
  const moon = L.projectile(28, 45, L.GRAVITY.moon, 0).range;
  assert.ok(moon > earth * 5, `${moon} vs ${earth}`);
});

test('launch height adds range and flight time', () => {
  const flat = L.projectile(20, 45, 9.81, 0);
  const tower = L.projectile(20, 45, 9.81, 30);
  assert.ok(tower.range > flat.range);
  assert.ok(tower.flightTime > flat.flightTime);
  assert.ok(near(tower.maxHeight - flat.maxHeight, 30, 0.01));
});

test('projectilePoint starts at height, peaks, lands at range', () => {
  const p = L.projectile(25, 50, 9.81, 10);
  const start = L.projectilePoint(p, 0);
  assert.ok(near(start.x, 0) && near(start.y, 10));
  const peak = L.projectilePoint(p, p.timeToPeak);
  assert.ok(near(peak.y, p.maxHeight, 0.05));
  assert.ok(near(peak.vy, 0, 0.05));
  const end = L.projectilePoint(p, p.flightTime);
  assert.ok(near(end.x, p.range, 0.05) && near(end.y, 0, 0.05));
});

test('best angle is 45 from ground, lower from a tower', () => {
  assert.ok(Math.abs(L.bestAngle(28, 9.81, 0) - 45) <= 0.5);
  assert.ok(L.bestAngle(20, 9.81, 30) < 45);
});

test('challenge scoring bands', () => {
  assert.strictEqual(L.challengeScore(50, 50).points, 100);
  assert.strictEqual(L.challengeScore(52, 50).points, 80);
  assert.strictEqual(L.challengeScore(55, 50).points, 55);
  assert.strictEqual(L.challengeScore(59, 50).points, 30);
  assert.strictEqual(L.challengeScore(64, 50).points, 10);
  assert.strictEqual(L.challengeScore(80, 50).points, 0);
  assert.ok(near(L.challengeScore(47, 50).error, 3));
});

test('new target stays in reachable band', () => {
  assert.strictEqual(L.newTarget(() => 0), 25);
  assert.strictEqual(L.newTarget(() => 1), 80);
  for (let i = 0; i < 50; i++) {
    const t = L.newTarget();
    assert.ok(t >= 25 && t <= 80);
  }
});

test('series circuit: resistance adds, same current, voltage splits', () => {
  const c = L.circuit(12, 10, 20, 'series', true);
  assert.ok(near(c.totalResistance, 30));
  assert.ok(near(c.current, 0.4));
  assert.ok(near(c.branch1.current, c.branch2.current));
  assert.ok(near(c.branch1.voltage, 4) && near(c.branch2.voltage, 8));
  assert.ok(near(c.branch1.voltage + c.branch2.voltage, 12));
  assert.ok(near(c.totalPower, 4.8));
});

test('parallel circuit: full voltage each, currents add', () => {
  const c = L.circuit(12, 10, 20, 'parallel', true);
  assert.ok(near(c.totalResistance, 20 / 3, 0.01));
  assert.ok(near(c.branch1.voltage, 12) && near(c.branch2.voltage, 12));
  assert.ok(near(c.branch1.current, 1.2) && near(c.branch2.current, 0.6));
  assert.ok(near(c.current, 1.8));
  assert.ok(near(c.totalPower, c.branch1.power + c.branch2.power, 0.01));
});

test('parallel bulbs glow brighter than series at same voltage', () => {
  const s = L.circuit(12, 10, 20, 'series', true);
  const p = L.circuit(12, 10, 20, 'parallel', true);
  assert.ok(p.brightness > s.brightness);
  assert.ok(p.totalPower > s.totalPower);
});

test('open switch means zero current and power', () => {
  const c = L.circuit(12, 10, 20, 'series', false);
  assert.strictEqual(c.current, 0);
  assert.strictEqual(c.totalPower, 0);
  assert.strictEqual(c.brightness, 0);
  assert.match(L.explainCircuit(c), /switch is open/i);
});

test('ohms law: doubling resistance halves current', () => {
  const a = L.circuit(12, 10, 10, 'series', true).current;
  const b = L.circuit(12, 20, 20, 'series', true).current;
  assert.ok(near(a, 2 * b));
});

test('inputs are clamped to safe ranges', () => {
  const p = L.projectile(9999, 200, -5, 9999);
  assert.strictEqual(p.speed, 200);
  assert.strictEqual(p.angleDeg, 90);
  assert.strictEqual(p.gravity, L.GRAVITY.earth);
  assert.strictEqual(p.height, 100);
  const c = L.circuit(999, 0, 0, 'weird', true);
  assert.strictEqual(c.voltage, 48);
  assert.strictEqual(c.mode, 'series');
  assert.ok(c.r1 >= 1 && c.r2 >= 1);
});

test('explanations mention the key numbers', () => {
  const p = L.projectile(28, 45, 9.81, 0);
  const text = L.explainProjectile(p);
  assert.match(text, /45 degrees/);
  assert.match(text, /79\.9 m/);
  assert.match(L.explainCircuit(L.circuit(12, 10, 20, 'parallel', true)), /full 12 V/);
  assert.match(L.explainCircuit(L.circuit(12, 10, 20, 'series', true)), /30 ohms/);
});

test('wave: v = f lambda and T = 1/f', () => {
  const w = L.wave(2, 3, 10);
  assert.ok(near(w.wavelength, 5));
  assert.ok(near(w.period, 0.5));
  assert.ok(near(w.frequency * w.wavelength, w.speed));
  assert.ok(near(w.intensity, 9));
});

test('wave: doubling frequency halves wavelength at same speed', () => {
  assert.ok(near(L.wave(4, 3, 10).wavelength, L.wave(2, 3, 10).wavelength / 2));
  // amplitude changes energy, not wavelength or period
  const a = L.wave(2, 1, 10), b = L.wave(2, 5, 10);
  assert.ok(near(a.wavelength, b.wavelength) && near(a.period, b.period));
  assert.ok(b.intensity > a.intensity * 20);
});

test('wavePoint oscillates within amplitude and travels', () => {
  const w = L.wave(2, 3, 10);
  for (let t = 0; t < 2; t += 0.1) {
    assert.ok(Math.abs(L.wavePoint(w, 1.3, t)) <= 3.0001);
  }
  // one period later the same point repeats
  assert.ok(near(L.wavePoint(w, 1.3, 0.2), L.wavePoint(w, 1.3, 0.2 + w.period), 1e-9));
  // crest moves: value at x,t equals value at x+lambda, t
  assert.ok(near(L.wavePoint(w, 0.7, 0.1), L.wavePoint(w, 0.7 + w.wavelength, 0.1), 1e-9));
});

test('lens: real inverted image beyond focal point', () => {
  const l = L.lens(15, 45, 6);
  assert.ok(near(l.imageDistance, 22.5, 0.01));
  assert.ok(near(l.magnification, -0.5, 0.01));
  assert.ok(l.real && l.inverted && !l.virtual);
  assert.ok(near(l.imageHeight, -3, 0.01));
  assert.ok(near(l.powerDioptres, 100 / 15, 0.01));
  // lens equation holds
  assert.ok(near(1 / l.focalLength, 1 / l.objectDistance + 1 / l.imageDistance, 1e-9));
});

test('lens: object at 2F gives same size image at 2F', () => {
  const l = L.lens(15, 30, 6);
  assert.ok(near(l.imageDistance, 30));
  assert.ok(near(l.magnification, -1));
});

test('lens: inside focal length is a virtual magnifier', () => {
  const l = L.lens(15, 10, 5);
  assert.ok(l.virtual && !l.real && !l.inverted);
  assert.ok(l.imageDistance < 0);
  assert.ok(l.magnification > 1);
  assert.match(L.explainLens(l), /magnifying glass/);
});

test('lens: object at focus forms no screen image', () => {
  const l = L.lens(15, 15, 5);
  assert.ok(l.atFocus);
  assert.strictEqual(l.imageDistance, Infinity);
  assert.match(L.explainLens(l), /parallel/);
});

test('gas: one mole at 300 K in 24.6 L is about one atmosphere', () => {
  const g = L.gas(1, 300, 24.6);
  assert.ok(near(g.pressureAtm, 1, 0.01), g.pressureAtm);
  assert.ok(near(g.pressureKPa, 101.3, 1));
  assert.ok(near(g.temperatureC, 26.85, 0.01));
  // PV = nRT in SI units
  assert.ok(near(g.pressurePa * g.volumeM3, g.moles * L.GAS_R * g.temperatureK, 0.01));
});

test('gas: heating or squeezing raises pressure', () => {
  const base = L.gas(1, 300, 25).pressureKPa;
  assert.ok(near(L.gas(1, 600, 25).pressureKPa, base * 2, 0.01));
  assert.ok(near(L.gas(1, 300, 12.5).pressureKPa, base * 2, 0.01));
  assert.ok(near(L.gas(2, 300, 25).pressureKPa, base * 2, 0.01));
  assert.ok(L.gas(1, 600, 25).avgKineticPerMole > L.gas(1, 300, 25).avgKineticPerMole);
});

test('new module explanations mention key numbers', () => {
  assert.match(L.explainWave(L.wave(2, 3, 10)), /5 m/);
  assert.match(L.explainLens(L.lens(15, 45, 6)), /22\.5 cm/);
  assert.match(L.explainGas(L.gas(1, 300, 25)), /kPa/);
});
