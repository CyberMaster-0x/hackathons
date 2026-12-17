// PhysicsLab core maths. Pure functions, no DOM, tested in tests/logic.test.js.
// Works in the browser (window.PhysicsLab) and in Node (module.exports).
(function (global) {
  'use strict';

  var GRAVITY = { earth: 9.81, moon: 1.62, mars: 3.71, jupiter: 24.79 };

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function round(v, dp) { var f = Math.pow(10, dp || 0); return Math.round(v * f) / f; }

  // ---- Projectile motion (no air resistance, flat ground, launch height h0) ----
  function projectile(speed, angleDeg, gravity, height) {
    speed = clamp(+speed || 0, 0, 200);
    angleDeg = clamp(+angleDeg || 0, 0, 90);
    gravity = gravity > 0 ? +gravity : GRAVITY.earth;
    height = clamp(+height || 0, 0, 100);
    var rad = angleDeg * Math.PI / 180;
    var vx = speed * Math.cos(rad);
    var vy = speed * Math.sin(rad);
    // time to land: h0 + vy t - g t^2 / 2 = 0, positive root
    var flightTime = (vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity;
    var range = vx * flightTime;
    var maxHeight = height + (vy * vy) / (2 * gravity);
    var timeToPeak = vy / gravity;
    return {
      speed: speed, angleDeg: angleDeg, gravity: gravity, height: height,
      vx: vx, vy: vy, flightTime: flightTime, range: range,
      maxHeight: maxHeight, timeToPeak: timeToPeak
    };
  }

  function projectilePoint(p, t) {
    t = clamp(t, 0, p.flightTime);
    return {
      x: p.vx * t,
      y: Math.max(0, p.height + p.vy * t - 0.5 * p.gravity * t * t),
      vx: p.vx,
      vy: p.vy - p.gravity * t
    };
  }

  // Best angle for range from height h0 (45 degrees when h0 = 0).
  function bestAngle(speed, gravity, height) {
    var best = 45, bestRange = -1;
    for (var a = 1; a <= 89; a += 0.5) {
      var r = projectile(speed, a, gravity, height).range;
      if (r > bestRange) { bestRange = r; best = a; }
    }
    return best;
  }

  // Challenge scoring: full marks inside 1 m, fading to zero at 15 m away.
  function challengeScore(landedAt, target) {
    var err = Math.abs(landedAt - target);
    if (err <= 1) return { points: 100, error: err, verdict: 'Bullseye. That is a direct hit.' };
    if (err <= 3) return { points: 80, error: err, verdict: 'Very close. Small change, big result.' };
    if (err <= 6) return { points: 55, error: err, verdict: 'Close. Adjust speed or angle a little.' };
    if (err <= 10) return { points: 30, error: err, verdict: 'Getting warmer. Check the range formula.' };
    if (err <= 15) return { points: 10, error: err, verdict: 'Far off. Try 45 degrees first, then tune speed.' };
    return { points: 0, error: err, verdict: 'Missed. Remember: range grows with speed squared.' };
  }

  function newTarget(rng) {
    var r = typeof rng === 'function' ? rng() : Math.random();
    return Math.round(25 + r * 55); // 25 m to 80 m, reachable at classroom speeds
  }

  // ---- Electric circuits (Ohm's law, two resistors, series or parallel) ----
  function circuit(voltage, r1, r2, mode, closed) {
    voltage = clamp(+voltage || 0, 0, 48);
    r1 = clamp(+r1 || 1, 1, 1000);
    r2 = clamp(+r2 || 1, 1, 1000);
    mode = mode === 'parallel' ? 'parallel' : 'series';
    var totalR = mode === 'series' ? r1 + r2 : (r1 * r2) / (r1 + r2);
    var on = closed !== false && voltage > 0;
    var current = on ? voltage / totalR : 0; // total current from the battery
    var i1, i2, v1, v2;
    if (!on) { i1 = i2 = v1 = v2 = 0; }
    else if (mode === 'series') { i1 = i2 = current; v1 = current * r1; v2 = current * r2; }
    else { v1 = v2 = voltage; i1 = voltage / r1; i2 = voltage / r2; }
    var p1 = v1 * i1, p2 = v2 * i2;
    return {
      voltage: voltage, r1: r1, r2: r2, mode: mode, closed: closed !== false,
      totalResistance: totalR, current: current,
      branch1: { current: i1, voltage: v1, power: p1 },
      branch2: { current: i2, voltage: v2, power: p2 },
      totalPower: voltage * current,
      // 0..1 glow for the bulb, based on the brighter branch. 60 W reads as full.
      brightness: clamp(Math.max(p1, p2) / 60, 0, 1)
    };
  }

  function explainProjectile(p) {
    return 'At ' + round(p.angleDeg) + ' degrees and ' + round(p.speed) + ' m/s, the ball starts with ' +
      round(p.vx, 1) + ' m/s sideways and ' + round(p.vy, 1) + ' m/s upward. Gravity pulls the upward part down, ' +
      'so it peaks at ' + round(p.maxHeight, 1) + ' m after ' + round(p.timeToPeak, 2) + ' s and lands ' +
      round(p.range, 1) + ' m away after ' + round(p.flightTime, 2) + ' s.';
  }

  function explainCircuit(c) {
    if (!c.closed) return 'The switch is open, so the loop is broken and no current flows. Close the switch to complete the circuit.';
    if (c.mode === 'series') {
      return 'In series the resistors share one path, so resistance adds up to ' + round(c.totalResistance, 1) +
        ' ohms and the same ' + round(c.current, 2) + ' A flows through both. The bigger resistor takes the bigger share of the voltage.';
    }
    return 'In parallel each resistor gets the full ' + round(c.voltage, 1) + ' V on its own path. Total resistance drops to ' +
      round(c.totalResistance, 1) + ' ohms, so the battery supplies ' + round(c.current, 2) + ' A in total.';
  }


  // ---- Waves: v = f lambda, T = 1/f ----
  function wave(frequency, amplitude, speed) {
    frequency = clamp(+frequency || 1, 0.1, 20);
    amplitude = clamp(+amplitude || 0, 0, 20);
    speed = clamp(+speed || 1, 0.1, 100);
    var wavelength = speed / frequency;
    var period = 1 / frequency;
    var angularFrequency = 2 * Math.PI * frequency;
    var waveNumber = 2 * Math.PI / wavelength;
    return { frequency: frequency, amplitude: amplitude, speed: speed,
      wavelength: wavelength, period: period,
      angularFrequency: angularFrequency, waveNumber: waveNumber,
      // relative intensity scales with amplitude squared (arbitrary units)
      intensity: amplitude * amplitude };
  }
  function wavePoint(w, x, t) {
    return w.amplitude * Math.sin(w.waveNumber * x - w.angularFrequency * t);
  }
  function explainWave(w) {
    return 'At ' + round(w.frequency, 2) + ' Hz the wave repeats every ' + round(w.period, 2) +
      ' s. Travelling at ' + round(w.speed, 1) + ' m/s, each crest is ' + round(w.wavelength, 2) +
      ' m from the next, because wavelength = speed / frequency. Bigger amplitude means more energy, but it does not change the speed.';
  }

  // ---- Optics: thin convex lens, 1/f = 1/do + 1/di, m = -di/do ----
  function lens(focalLength, objectDistance, objectHeight) {
    focalLength = clamp(+focalLength || 10, 1, 100);
    objectDistance = clamp(+objectDistance || 30, 1, 300);
    objectHeight = clamp(+objectHeight || 5, 0.1, 50);
    var denom = objectDistance - focalLength;
    var atFocus = Math.abs(denom) < 1e-9;
    var imageDistance = atFocus ? Infinity : (focalLength * objectDistance) / denom;
    var magnification = atFocus ? Infinity : -imageDistance / objectDistance;
    var imageHeight = atFocus ? Infinity : magnification * objectHeight;
    var real = !atFocus && imageDistance > 0;
    return { focalLength: focalLength, objectDistance: objectDistance, objectHeight: objectHeight,
      imageDistance: imageDistance, magnification: magnification, imageHeight: imageHeight,
      real: real, virtual: !atFocus && imageDistance < 0, atFocus: atFocus,
      inverted: !atFocus && magnification < 0,
      powerDioptres: 100 / focalLength }; // f in cm -> dioptres
  }
  function explainLens(l) {
    if (l.atFocus) return 'The object sits exactly at the focal point, so the rays leave the lens parallel and no image forms on a screen.';
    if (l.virtual) return 'The object is inside the focal length, so the lens works like a magnifying glass: the image is virtual, upright and ' +
      round(Math.abs(l.magnification), 2) + ' times taller, on the same side as the object.';
    return 'The image forms ' + round(l.imageDistance, 1) + ' cm beyond the lens. It is real and inverted, ' +
      round(Math.abs(l.magnification), 2) + ' times the object height, so a screen placed there catches it sharp.';
  }

  // ---- Thermodynamics: ideal gas PV = nRT ----
  var GAS_R = 8.314; // J/(mol K)
  function gas(moles, temperatureK, volumeLitres) {
    moles = clamp(+moles || 0.1, 0.01, 10);
    temperatureK = clamp(+temperatureK || 300, 1, 2000);
    volumeLitres = clamp(+volumeLitres || 10, 0.1, 500);
    var volumeM3 = volumeLitres / 1000;
    var pressurePa = moles * GAS_R * temperatureK / volumeM3;
    return { moles: moles, temperatureK: temperatureK, temperatureC: temperatureK - 273.15,
      volumeLitres: volumeLitres, volumeM3: volumeM3,
      pressurePa: pressurePa, pressureKPa: pressurePa / 1000,
      pressureAtm: pressurePa / 101325,
      // average kinetic energy per mole = 3/2 RT (joules)
      avgKineticPerMole: 1.5 * GAS_R * temperatureK,
      internalEnergy: 1.5 * moles * GAS_R * temperatureK }; // monatomic ideal gas
  }
  function explainGas(g) {
    return 'With ' + round(g.moles, 2) + ' mol at ' + round(g.temperatureK) + ' K squeezed into ' +
      round(g.volumeLitres, 1) + ' litres, PV = nRT gives a pressure of ' + round(g.pressureKPa, 1) +
      ' kPa. Heat the gas and the particles move faster and hit the walls harder. Shrink the volume and the same hits land on less wall, so pressure rises either way.';
  }

  var api = {
    GRAVITY: GRAVITY, clamp: clamp, round: round,
    projectile: projectile, projectilePoint: projectilePoint,
    bestAngle: bestAngle, challengeScore: challengeScore, newTarget: newTarget,
    circuit: circuit, explainProjectile: explainProjectile, explainCircuit: explainCircuit,
    wave: wave, wavePoint: wavePoint, explainWave: explainWave,
    lens: lens, explainLens: explainLens, gas: gas, explainGas: explainGas, GAS_R: GAS_R
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PhysicsLab = api;
})(typeof window !== 'undefined' ? window : globalThis);
