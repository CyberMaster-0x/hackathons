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

  // ---- Mechanics: Newton's second law with friction, F = ma ----
  function mechanics(mass, pushForce, frictionCoeff, seconds) {
    mass = clamp(+mass || 1, 0.1, 500);
    pushForce = clamp(+pushForce || 0, 0, 2000);
    frictionCoeff = clamp(+frictionCoeff || 0, 0, 1.5);
    seconds = clamp(+seconds || 0, 0, 60);
    var weight = mass * GRAVITY.earth;
    var maxFriction = frictionCoeff * weight;
    var moving = pushForce > maxFriction;
    var friction = moving ? maxFriction : pushForce; // static friction matches push
    var netForce = moving ? pushForce - maxFriction : 0;
    var acceleration = netForce / mass;
    var velocity = acceleration * seconds;
    var distance = 0.5 * acceleration * seconds * seconds;
    return { mass: mass, pushForce: pushForce, frictionCoeff: frictionCoeff, seconds: seconds,
      weight: weight, friction: friction, maxFriction: maxFriction, netForce: netForce,
      acceleration: acceleration, velocity: velocity, distance: distance,
      momentum: mass * velocity, kineticEnergy: 0.5 * mass * velocity * velocity, moving: moving };
  }
  function explainMechanics(m) {
    if (!m.moving) return 'The push of ' + round(m.pushForce) + ' N does not beat friction, which can hold up to ' +
      round(m.maxFriction, 1) + ' N, so the cart stays put. Push harder, lighten the load, or make the floor smoother.';
    return 'Friction steals ' + round(m.friction, 1) + ' N, leaving a net force of ' + round(m.netForce, 1) +
      ' N. By F = ma the ' + round(m.mass, 1) + ' kg cart accelerates at ' + round(m.acceleration, 2) +
      ' m/s², reaching ' + round(m.velocity, 1) + ' m/s and travelling ' + round(m.distance, 1) + ' m in ' +
      round(m.seconds, 1) + ' s.';
  }

  // ---- Magnetism: solenoid field B = mu0 N I / L, force on a wire F = BIL sin(theta) ----
  var MU0 = 4 * Math.PI * 1e-7;
  function magnetism(current, turns, coilLengthCm, wireLengthCm, angleDeg) {
    current = clamp(+current || 0, 0, 20);
    turns = Math.round(clamp(+turns || 1, 1, 2000));
    coilLengthCm = clamp(+coilLengthCm || 10, 1, 100);
    wireLengthCm = clamp(+wireLengthCm || 10, 1, 200);
    angleDeg = clamp(+angleDeg || 0, 0, 180);
    var fieldT = MU0 * turns * current / (coilLengthCm / 100); // tesla inside solenoid
    var forceN = fieldT * current * (wireLengthCm / 100) * Math.sin(angleDeg * Math.PI / 180);
    return { current: current, turns: turns, coilLengthCm: coilLengthCm, wireLengthCm: wireLengthCm,
      angleDeg: angleDeg, fieldT: fieldT, fieldMT: fieldT * 1000, forceN: forceN,
      earthFields: fieldT / 50e-6 }; // compared with Earth's ~50 microtesla
  }
  function explainMagnetism(m) {
    return 'With ' + m.turns + ' turns carrying ' + round(m.current, 1) + ' A, the solenoid makes a field of ' +
      round(m.fieldMT, 2) + ' millitesla inside, about ' + round(m.earthFields) +
      ' times Earth\u2019s field. More turns or more current means a stronger magnet. A wire at ' +
      round(m.angleDeg) + ' degrees to the field feels a force of ' + round(m.forceN * 1000, 2) +
      ' millinewtons; turn it parallel to the field and the force vanishes.';
  }

  // ---- Sound: wavelength, pitch bands, inverse square loudness ----
  function sound(frequency, levelAt1mDb, distanceM, speed) {
    frequency = clamp(+frequency || 440, 20, 20000);
    levelAt1mDb = clamp(+levelAt1mDb || 0, 0, 140);
    distanceM = clamp(+distanceM || 1, 0.1, 1000);
    speed = clamp(+speed || 343, 100, 6000);
    var wavelength = speed / frequency;
    var levelDb = levelAt1mDb - 20 * Math.log10(distanceM); // -6 dB per doubling
    var band = frequency < 60 ? 'deep bass' : frequency < 250 ? 'low' : frequency < 2000 ? 'midrange, where voices live'
      : frequency < 6000 ? 'bright and clear' : 'very high pitched';
    return { frequency: frequency, levelAt1mDb: levelAt1mDb, distanceM: distanceM, speed: speed,
      wavelength: wavelength, periodMs: 1000 / frequency, levelDb: levelDb, band: band,
      audible: frequency >= 20 && frequency <= 20000 && levelDb > 0 };
  }
  function explainSound(s) {
    return 'At ' + round(s.frequency) + ' Hz the sound is ' + s.band + ', with each wave ' +
      round(s.wavelength, 2) + ' m long. Standing ' + round(s.distanceM, 1) + ' m away drops the level to ' +
      round(s.levelDb, 1) + ' decibels, because every doubling of distance costs about 6 decibels.';
  }

  // ---- Fluids: pressure P = rho g h and buoyancy F = rho V g ----
  function fluids(fluidDensity, depthM, objectDensity, objectVolumeLitres) {
    fluidDensity = clamp(+fluidDensity || 1000, 100, 20000);
    depthM = clamp(+depthM || 0, 0, 100);
    objectDensity = clamp(+objectDensity || 500, 10, 20000);
    objectVolumeLitres = clamp(+objectVolumeLitres || 1, 0.01, 1000);
    var volumeM3 = objectVolumeLitres / 1000;
    var pressurePa = fluidDensity * GRAVITY.earth * depthM;
    var buoyancyN = fluidDensity * volumeM3 * GRAVITY.earth;
    var weightN = objectDensity * volumeM3 * GRAVITY.earth;
    var floats = objectDensity < fluidDensity;
    return { fluidDensity: fluidDensity, depthM: depthM, objectDensity: objectDensity,
      objectVolumeLitres: objectVolumeLitres, pressurePa: pressurePa, pressureKPa: pressurePa / 1000,
      buoyancyN: buoyancyN, weightN: weightN, netForceN: buoyancyN - weightN, floats: floats,
      submergedFraction: floats ? objectDensity / fluidDensity : 1 };
  }
  function explainFluids(f) {
    var verdict = f.floats
      ? 'The object is less dense than the fluid, so it floats with ' + round(f.submergedFraction * 100) + '% under the surface.'
      : 'The object is denser than the fluid, so even fully under water buoyancy cannot hold it up and it sinks.';
    return 'At ' + round(f.depthM, 1) + ' m deep the fluid presses with an extra ' + round(f.pressureKPa, 1) +
      ' kPa. Buoyancy pushes up with ' + round(f.buoyancyN, 1) + ' N against a weight of ' +
      round(f.weightN, 1) + ' N. ' + verdict;
  }

  // ---- Relativity: Lorentz factor, time dilation, length contraction ----
  var C = 299792458;
  function relativity(beta, properYears, restLengthM, massKg) {
    beta = clamp(+beta || 0, 0, 0.9999);
    properYears = clamp(+properYears || 1, 0, 1000);
    restLengthM = clamp(+restLengthM || 100, 0, 1e7);
    massKg = clamp(+massKg || 1, 0, 1e6);
    var gamma = 1 / Math.sqrt(1 - beta * beta);
    return { beta: beta, gamma: gamma, speed: beta * C, properYears: properYears,
      earthYears: properYears * gamma, restLengthM: restLengthM,
      contractedLengthM: restLengthM / gamma, massKg: massKg,
      kineticEnergyJ: (gamma - 1) * massKg * C * C,
      restEnergyJ: massKg * C * C };
  }
  function explainRelativity(r) {
    return 'At ' + round(r.beta * 100, 1) + '% of light speed, gamma is ' + round(r.gamma, 2) +
      '. The traveller ages ' + round(r.properYears, 1) + ' years while ' + round(r.earthYears, 1) +
      ' years pass at home, and a ' + round(r.restLengthM) + ' m ship measures only ' +
      round(r.contractedLengthM, 1) + ' m along its motion. Nothing with mass reaches light speed, because the energy needed grows without limit.';
  }

  // ---- Quantum: photon energy E = hf = hc/lambda, photoelectric effect ----
  var PLANCK = 6.62607015e-34, EV = 1.602176634e-19;
  function quantum(wavelengthNm, workFunctionEv, intensity) {
    wavelengthNm = clamp(+wavelengthNm || 500, 10, 3000);
    workFunctionEv = clamp(+workFunctionEv || 2, 0.1, 10);
    intensity = clamp(+intensity || 1, 0, 100);
    var lambdaM = wavelengthNm * 1e-9;
    var frequency = C / lambdaM;
    var energyJ = PLANCK * frequency;
    var energyEv = energyJ / EV;
    var maxKineticEv = energyEv - workFunctionEv;
    var emits = maxKineticEv > 0;
    var thresholdNm = (PLANCK * C / EV) / workFunctionEv * 1e9;
    return { wavelengthNm: wavelengthNm, workFunctionEv: workFunctionEv, intensity: intensity,
      frequency: frequency, energyJ: energyJ, energyEv: energyEv, emits: emits,
      maxKineticEv: Math.max(0, maxKineticEv), thresholdNm: thresholdNm,
      // brighter light = more electrons, never faster ones
      electronsPerSecond: emits ? Math.round(intensity * 1000) : 0,
      region: wavelengthNm < 400 ? 'ultraviolet' : wavelengthNm <= 700 ? 'visible light' : 'infrared' };
  }
  function explainQuantum(q) {
    if (!q.emits) return 'Each ' + round(q.wavelengthNm) + ' nm photon carries ' + round(q.energyEv, 2) +
      ' eV, less than the ' + round(q.workFunctionEv, 2) + ' eV needed to free an electron. Brighter light sends more photons, but each one is still too weak, so nothing is emitted. That is the photoelectric effect Einstein explained.';
    return 'Each ' + round(q.wavelengthNm) + ' nm photon carries ' + round(q.energyEv, 2) +
      ' eV. Freeing an electron costs ' + round(q.workFunctionEv, 2) + ' eV, so the fastest electrons leave with ' +
      round(q.maxKineticEv, 2) + ' eV. Turn the brightness up and more electrons come out, but none leave faster.';
  }

  var api = {
    GRAVITY: GRAVITY, clamp: clamp, round: round,
    projectile: projectile, projectilePoint: projectilePoint,
    bestAngle: bestAngle, challengeScore: challengeScore, newTarget: newTarget,
    circuit: circuit, explainProjectile: explainProjectile, explainCircuit: explainCircuit,
    wave: wave, wavePoint: wavePoint, explainWave: explainWave,
    lens: lens, explainLens: explainLens, gas: gas, explainGas: explainGas, GAS_R: GAS_R,
    mechanics: mechanics, explainMechanics: explainMechanics,
    magnetism: magnetism, explainMagnetism: explainMagnetism, MU0: MU0,
    sound: sound, explainSound: explainSound,
    fluids: fluids, explainFluids: explainFluids,
    relativity: relativity, explainRelativity: explainRelativity, C: C,
    quantum: quantum, explainQuantum: explainQuantum, PLANCK: PLANCK
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PhysicsLab = api;
})(typeof window !== 'undefined' ? window : globalThis);
