(function () {
  'use strict';
  var L = window.PhysicsLab;
  var $ = function (id) { return document.getElementById(id); };
  var INK = '#2b2118', TERRA = '#e4572e', TEAL = '#177e70', AMBER = '#f2a900', CREAM = '#fff6e9';

  /* ---------- tabs ---------- */
  var tabs = document.querySelectorAll('.tab');
  function showTab(name) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('projectile').hidden = name !== 'projectile';
    $('projectile').classList.toggle('is-active', name === 'projectile');
    $('circuit').hidden = name !== 'circuit';
    $('circuit').classList.toggle('is-active', name === 'circuit');
    if (name === 'circuit') startCircuitLoop(); else stopCircuitLoop();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { showTab(t.dataset.tab); }); });
  document.querySelectorAll('a[href="#circuit"]').forEach(function (a) {
    a.addEventListener('click', function () { showTab('circuit'); });
  });
  document.querySelectorAll('a[href="#projectile"]').forEach(function (a) {
    a.addEventListener('click', function () { showTab('projectile'); });
  });

  /* ================= PROJECTILE ================= */
  var pc = $('projCanvas'), pctx = pc.getContext('2d');
  var gravity = 9.81, planet = 'Earth';
  var target = L.newTarget(), attempts = 0, bestScore = 0;
  var flight = null; // {p, start, slow, trail:[]}
  var landed = null; // {x, score}

  function projParams() {
    return L.projectile(+$('speed').value, +$('angle').value, gravity, +$('height').value);
  }

  function drawProjectile(now) {
    var W = pc.width, H = pc.height, ground = H - 70, left = 90;
    var p = projParams();
    var maxX = Math.max(p.range, target, 60) * 1.12;
    var maxY = Math.max(p.maxHeight, p.height + 8, 18) * 1.25;
    var sx = (W - left - 50) / maxX, sy = (ground - 60) / maxY;
    var X = function (x) { return left + x * sx; };
    var Y = function (y) { return ground - y * sy; };

    // warm sky
    var sky = pctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#ffe9cf'); sky.addColorStop(0.65, '#fff3da'); sky.addColorStop(1, '#ffe3c2');
    pctx.fillStyle = sky; pctx.fillRect(0, 0, W, H);
    // sun
    pctx.beginPath(); pctx.arc(W - 110, 88, 40, 0, 7); pctx.fillStyle = AMBER; pctx.fill();
    pctx.beginPath(); pctx.arc(W - 110, 88, 54, 0, 7); pctx.strokeStyle = 'rgba(242,169,0,.45)'; pctx.lineWidth = 10; pctx.stroke();
    // hills
    pctx.fillStyle = '#f4c98b';
    pctx.beginPath(); pctx.moveTo(0, ground);
    pctx.quadraticCurveTo(W * 0.25, ground - 90, W * 0.5, ground - 18);
    pctx.quadraticCurveTo(W * 0.78, ground - 105, W, ground - 30);
    pctx.lineTo(W, ground); pctx.closePath(); pctx.fill();
    // grid + distance markers
    pctx.font = '700 15px system-ui, sans-serif'; pctx.textAlign = 'center';
    for (var d = 0; d <= maxX; d += 10) {
      pctx.strokeStyle = 'rgba(111,93,76,.18)'; pctx.lineWidth = 1;
      pctx.beginPath(); pctx.moveTo(X(d), 46); pctx.lineTo(X(d), ground); pctx.stroke();
      pctx.fillStyle = '#6f5d4c'; pctx.fillText(d + ' m', X(d), ground + 30);
    }
    // ground
    pctx.fillStyle = '#d98e4a'; pctx.fillRect(0, ground, W, H - ground);
    pctx.fillStyle = TEAL; pctx.fillRect(0, ground, W, 10);

    // tower
    if (p.height > 0) {
      pctx.fillStyle = '#b07a45';
      pctx.fillRect(X(0) - 26, Y(p.height), 52, ground - Y(p.height));
      pctx.fillStyle = 'rgba(43,33,24,.25)';
      for (var ty = Y(p.height) + 16; ty < ground - 8; ty += 26) pctx.fillRect(X(0) - 26, ty, 52, 4);
    }
    // predicted path
    pctx.strokeStyle = 'rgba(228,87,46,.55)'; pctx.lineWidth = 3; pctx.setLineDash([8, 9]);
    pctx.beginPath();
    for (var i = 0; i <= 60; i++) {
      var pt = L.projectilePoint(p, p.flightTime * i / 60);
      if (i === 0) pctx.moveTo(X(pt.x), Y(pt.y)); else pctx.lineTo(X(pt.x), Y(pt.y));
    }
    pctx.stroke(); pctx.setLineDash([]);
    // peak marker
    var peak = L.projectilePoint(p, p.timeToPeak);
    pctx.beginPath(); pctx.arc(X(peak.x), Y(peak.y), 6, 0, 7); pctx.fillStyle = AMBER; pctx.fill();
    pctx.lineWidth = 2.5; pctx.strokeStyle = INK; pctx.stroke();
    pctx.fillStyle = INK; pctx.font = '800 16px system-ui, sans-serif';
    pctx.fillText(L.round(p.maxHeight, 1) + ' m', X(peak.x), Y(peak.y) - 16);

    // target flag + rings
    [26, 17, 9].forEach(function (r, i) {
      pctx.beginPath(); pctx.ellipse(X(target), ground + 4, r * 1.7, r * 0.42, 0, 0, 7);
      pctx.fillStyle = i % 2 ? CREAM : TERRA; pctx.fill();
    });
    pctx.strokeStyle = INK; pctx.lineWidth = 4;
    pctx.beginPath(); pctx.moveTo(X(target), ground); pctx.lineTo(X(target), ground - 74); pctx.stroke();
    pctx.beginPath(); pctx.moveTo(X(target), ground - 74); pctx.lineTo(X(target) + 40, ground - 62);
    pctx.lineTo(X(target), ground - 50); pctx.closePath(); pctx.fillStyle = TEAL; pctx.fill();
    pctx.fillStyle = INK; pctx.font = '800 16px system-ui, sans-serif';
    pctx.fillText('target ' + target + ' m', X(target), ground - 86);

    // cannon
    var cx = X(0), cy = Y(p.height);
    pctx.save(); pctx.translate(cx, cy); pctx.rotate(-p.angleDeg * Math.PI / 180);
    pctx.fillStyle = INK; roundRect(pctx, -14, -13, 74, 26, 13); pctx.fill();
    pctx.fillStyle = TERRA; roundRect(pctx, 44, -13, 16, 26, 7); pctx.fill();
    pctx.restore();
    pctx.beginPath(); pctx.arc(cx, cy + 16, 17, 0, 7); pctx.fillStyle = CREAM; pctx.fill();
    pctx.lineWidth = 4; pctx.strokeStyle = INK; pctx.stroke();
    pctx.beginPath(); pctx.arc(cx, cy + 16, 5, 0, 7); pctx.fillStyle = INK; pctx.fill();

    // flying ball + trail
    if (flight) {
      var elapsed = (now - flight.start) / 1000 * (flight.slow ? 0.32 : 1);
      var t = Math.min(elapsed, flight.p.flightTime);
      var pos = L.projectilePoint(flight.p, t);
      flight.trail.push({ x: pos.x, y: pos.y });
      if (flight.trail.length > 90) flight.trail.shift();
      flight.trail.forEach(function (q, i) {
        pctx.beginPath(); pctx.arc(X(q.x), Y(q.y), 3 + i / 14, 0, 7);
        pctx.fillStyle = 'rgba(242,169,0,' + (i / flight.trail.length * 0.75) + ')'; pctx.fill();
      });
      drawBall(X(pos.x), Y(pos.y));
      // live readout
      pctx.fillStyle = 'rgba(43,33,24,.9)'; roundRect(pctx, W - 300, H - 62, 272, 42, 12); pctx.fill();
      pctx.fillStyle = CREAM; pctx.font = '700 17px system-ui, sans-serif'; pctx.textAlign = 'center';
      pctx.fillText('x ' + L.round(pos.x, 1) + ' m   y ' + L.round(pos.y, 1) + ' m   t ' + L.round(t, 2) + ' s', W - 164, H - 35);
      if (elapsed >= flight.p.flightTime) finishFlight(flight.p);
      else requestAnimationFrame(drawProjectile);
    } else if (landed) {
      drawBall(X(landed.x), Y(0) - 13);
      pctx.strokeStyle = INK; pctx.lineWidth = 3; pctx.setLineDash([4, 5]);
      pctx.beginPath(); pctx.moveTo(X(landed.x), ground); pctx.lineTo(X(landed.x), ground - 46); pctx.stroke();
      pctx.setLineDash([]);
      pctx.fillStyle = INK; pctx.font = '800 17px system-ui, sans-serif'; pctx.textAlign = 'center';
      pctx.fillText(L.round(landed.x, 1) + ' m', X(landed.x), ground - 56);
    } else {
      var start = L.projectilePoint(p, 0);
      drawBall(X(start.x) + 34 * Math.cos(p.angleDeg * Math.PI / 180),
               Y(start.y) - 34 * Math.sin(p.angleDeg * Math.PI / 180));
    }
  }
  function drawBall(x, y) {
    pctx.beginPath(); pctx.arc(x, y, 14, 0, 7); pctx.fillStyle = TERRA; pctx.fill();
    pctx.lineWidth = 3.5; pctx.strokeStyle = INK; pctx.stroke();
    pctx.beginPath(); pctx.arc(x - 4.5, y - 4.5, 4, 0, 7); pctx.fillStyle = 'rgba(255,246,233,.9)'; pctx.fill();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function refreshProjectile() {
    var p = projParams();
    $('angleOut').textContent = p.angleDeg + '°';
    $('speedOut').textContent = p.speed + ' m/s';
    $('heightOut').textContent = p.height + ' m';
    $('statRange').textContent = L.round(p.range, 1) + ' m';
    $('statPeak').textContent = L.round(p.maxHeight, 1) + ' m';
    $('statTime').textContent = L.round(p.flightTime, 2) + ' s';
    $('statBest').textContent = L.round(L.bestAngle(p.speed, gravity, p.height)) + '°';
    $('projExplain').textContent = L.explainProjectile(p) + ' Gravity: ' + planet + ' (' + gravity + ' m/s²).';
    $('targetDist').textContent = target + ' m';
    if (!flight) drawProjectile(performance.now());
  }
  ['angle', 'speed', 'height'].forEach(function (id) {
    $(id).addEventListener('input', function () { landed = null; refreshProjectile(); });
  });
  document.querySelectorAll('[data-gravity]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      document.querySelectorAll('[data-gravity]').forEach(function (c) { c.classList.remove('is-active'); });
      chip.classList.add('is-active');
      gravity = +chip.dataset.gravity; planet = chip.dataset.name; landed = null;
      refreshProjectile();
    });
  });
  var slow = false;
  $('slowBtn').addEventListener('click', function () {
    slow = !slow; this.setAttribute('aria-pressed', slow ? 'true' : 'false');
    this.textContent = slow ? 'Slow motion: ON' : 'Slow motion';
  });
  $('launchBtn').addEventListener('click', function () {
    if (flight) return;
    landed = null; attempts++;
    $('attempts').textContent = attempts;
    $('projBadge').textContent = 'Ball in the air…';
    flight = { p: projParams(), start: performance.now(), slow: slow, trail: [] };
    requestAnimationFrame(drawProjectile);
  });
  function finishFlight(p) {
    var s = L.challengeScore(p.range, target);
    landed = { x: p.range }; flight = null;
    bestScore = Math.max(bestScore, s.points);
    $('bestScore').textContent = bestScore;
    $('projBadge').textContent = 'Landed at ' + L.round(p.range, 1) + ' m';
    $('challengeResult').textContent = s.points + ' points. ' + s.verdict +
      ' You landed ' + L.round(s.error, 1) + ' m from the flag.';
    drawProjectile(performance.now());
  }
  $('newTargetBtn').addEventListener('click', function () {
    target = L.newTarget(); attempts = 0; landed = null;
    $('attempts').textContent = '0';
    $('challengeResult').textContent = 'New flag planted at ' + target + ' m. Press Launch.';
    refreshProjectile();
  });

  /* ================= CIRCUIT ================= */
  var cc = $('circCanvas'), cctx = cc.getContext('2d');
  var mode = 'series', switchOn = true, circRaf = null, phase = 0, lastT = 0;

  function circParams() {
    return L.circuit(+$('voltage').value, +$('r1').value, +$('r2').value, mode, switchOn);
  }
  function refreshCircuit() {
    var c = circParams();
    $('voltageOut').textContent = c.voltage + ' V';
    $('r1Out').textContent = c.r1 + ' Ω';
    $('r2Out').textContent = c.r2 + ' Ω';
    $('statCurrent').textContent = L.round(c.current, 2) + ' A';
    $('statResistance').textContent = L.round(c.totalResistance, 1) + ' Ω';
    $('statPower').textContent = L.round(c.totalPower, 1) + ' W';
    $('statBright').textContent = Math.round(c.brightness * 100) + '%';
    $('branch1').textContent = L.round(c.branch1.voltage, 1) + ' V · ' + L.round(c.branch1.current, 2) +
      ' A · ' + L.round(c.branch1.power, 1) + ' W';
    $('branch2').textContent = L.round(c.branch2.voltage, 1) + ' V · ' + L.round(c.branch2.current, 2) +
      ' A · ' + L.round(c.branch2.power, 1) + ' W';
    $('circExplain').textContent = L.explainCircuit(c);
    $('circBadge').textContent = switchOn
      ? 'Circuit closed, ' + L.round(c.current, 2) + ' A flowing'
      : 'Switch open, no current';
    if (!circRaf) drawCircuit(performance.now());
  }

  // wire path as polyline points; electrons travel along it
  function wirePath(c) {
    var W = cc.width;
    if (c.mode === 'series') {
      return [[190, 400], [190, 150], [430, 150], [640, 150], [800, 150], [800, 400], [560, 400], [330, 400], [190, 400]];
    }
    return [[190, 400], [190, 140], [800, 140], [800, 400], [560, 400], [330, 400], [190, 400]];
  }
  function pointAlong(path, dist) {
    var total = 0, segs = [];
    for (var i = 0; i < path.length - 1; i++) {
      var dx = path[i + 1][0] - path[i][0], dy = path[i + 1][1] - path[i][1];
      var len = Math.hypot(dx, dy); segs.push(len); total += len;
    }
    var d = ((dist % total) + total) % total;
    for (var j = 0; j < segs.length; j++) {
      if (d <= segs[j]) {
        var f = segs[j] ? d / segs[j] : 0;
        return [path[j][0] + (path[j + 1][0] - path[j][0]) * f,
                path[j][1] + (path[j + 1][1] - path[j][1]) * f];
      }
      d -= segs[j];
    }
    return path[0];
  }
  function pathLength(path) {
    var t = 0;
    for (var i = 0; i < path.length - 1; i++) t += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    return t;
  }

  function drawBulb(x, y, glow, label, sub) {
    if (glow > 0.02) {
      var g = cctx.createRadialGradient(x, y, 4, x, y, 46 + glow * 70);
      g.addColorStop(0, 'rgba(255,196,64,' + (0.25 + glow * 0.6) + ')');
      g.addColorStop(1, 'rgba(255,196,64,0)');
      cctx.beginPath(); cctx.arc(x, y, 46 + glow * 70, 0, 7); cctx.fillStyle = g; cctx.fill();
    }
    cctx.beginPath(); cctx.arc(x, y, 34, 0, 7);
    cctx.fillStyle = glow > 0.02 ? '#ffd166' : '#efe3cf'; cctx.fill();
    cctx.lineWidth = 4; cctx.strokeStyle = INK; cctx.stroke();
    // filament zigzag
    cctx.beginPath(); cctx.moveTo(x - 14, y + 8);
    cctx.lineTo(x - 7, y - 9); cctx.lineTo(x, y + 8); cctx.lineTo(x + 7, y - 9); cctx.lineTo(x + 14, y + 8);
    cctx.strokeStyle = glow > 0.02 ? TERRA : '#8a7458'; cctx.lineWidth = 3.5; cctx.stroke();
    cctx.fillStyle = INK; cctx.font = '800 17px system-ui, sans-serif'; cctx.textAlign = 'center';
    cctx.fillText(label, x, y + 62);
    cctx.font = '700 15px system-ui, sans-serif'; cctx.fillStyle = '#6f5d4c';
    cctx.fillText(sub, x, y + 84);
  }

  function drawCircuit(now) {
    var W = cc.width, H = cc.height;
    var c = circParams();
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
    if (switchOn) phase += dt * (30 + c.current * 55); // faster dots, more current

    var bg = cctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#e7f2ea'); bg.addColorStop(1, '#fff3da');
    cctx.fillStyle = bg; cctx.fillRect(0, 0, W, H);
    cctx.strokeStyle = 'rgba(23,126,112,.14)'; cctx.lineWidth = 1;
    for (var gx = 40; gx < W; gx += 44) { cctx.beginPath(); cctx.moveTo(gx, 0); cctx.lineTo(gx, H); cctx.stroke(); }
    for (var gy = 40; gy < H; gy += 44) { cctx.beginPath(); cctx.moveTo(0, gy); cctx.lineTo(W, gy); cctx.stroke(); }

    var path = wirePath(c);
    // wires
    cctx.strokeStyle = INK; cctx.lineWidth = 7; cctx.lineJoin = 'round'; cctx.lineCap = 'round';
    cctx.beginPath();
    path.forEach(function (pt, i) { if (i === 0) cctx.moveTo(pt[0], pt[1]); else cctx.lineTo(pt[0], pt[1]); });
    cctx.stroke();
    if (c.mode === 'parallel') {
      // middle branch with bulb 2
      cctx.beginPath(); cctx.moveTo(495, 140); cctx.lineTo(495, 400); cctx.stroke();
      [[495, 140], [495, 400]].forEach(function (pt) {
        cctx.beginPath(); cctx.arc(pt[0], pt[1], 8, 0, 7); cctx.fillStyle = INK; cctx.fill();
      });
    }
    // electrons
    if (switchOn && c.current > 0) {
      var total = pathLength(path), n = 26;
      for (var i = 0; i < n; i++) {
        var pt = pointAlong(path, phase + total * i / n);
        cctx.beginPath(); cctx.arc(pt[0], pt[1], 6, 0, 7); cctx.fillStyle = AMBER; cctx.fill();
        cctx.lineWidth = 2; cctx.strokeStyle = INK; cctx.stroke();
      }
      if (c.mode === 'parallel') {
        for (var k = 0; k < 7; k++) {
          var yy = 140 + ((phase * 0.9 + k * 40) % 260);
          cctx.beginPath(); cctx.arc(495, yy, 6, 0, 7); cctx.fillStyle = AMBER; cctx.fill();
          cctx.lineWidth = 2; cctx.strokeStyle = INK; cctx.stroke();
        }
      }
    }

    // battery on the left wire
    cctx.fillStyle = '#fffdf7'; roundRect(cctx, 128, 238, 124, 86, 16); cctx.fill();
    cctx.lineWidth = 3.5; cctx.strokeStyle = INK; cctx.stroke();
    cctx.fillStyle = TERRA; roundRect(cctx, 146, 256, 34, 50, 6); cctx.fill();
    cctx.fillStyle = INK; roundRect(cctx, 196, 266, 34, 30, 6); cctx.fill();
    cctx.font = '800 19px system-ui, sans-serif'; cctx.textAlign = 'center'; cctx.fillStyle = INK;
    cctx.fillText(c.voltage + ' V', 190, 352);
    cctx.font = '700 14px system-ui, sans-serif'; cctx.fillStyle = '#6f5d4c';
    cctx.fillText('battery', 190, 374);

    // switch on the bottom wire
    var swx = 680, swy = 400;
    cctx.beginPath(); cctx.arc(swx - 42, swy, 8, 0, 7); cctx.fillStyle = INK; cctx.fill();
    cctx.beginPath(); cctx.arc(swx + 42, swy, 8, 0, 7); cctx.fillStyle = INK; cctx.fill();
    cctx.strokeStyle = TERRA; cctx.lineWidth = 8; cctx.lineCap = 'round';
    cctx.beginPath(); cctx.moveTo(swx - 42, swy);
    if (switchOn) cctx.lineTo(swx + 42, swy); else cctx.lineTo(swx + 30, swy - 52);
    cctx.stroke();
    cctx.fillStyle = INK; cctx.font = '800 16px system-ui, sans-serif';
    cctx.fillText(switchOn ? 'switch ON' : 'switch OFF', swx, swy + 44);

    // bulbs
    var glow1 = L.clamp(c.branch1.power / 60, 0, 1), glow2 = L.clamp(c.branch2.power / 60, 0, 1);
    if (c.mode === 'series') {
      drawBulb(430, 150, glow1, 'Bulb 1 · ' + c.r1 + ' Ω', L.round(c.branch1.power, 1) + ' W');
      drawBulb(680, 150, glow2, 'Bulb 2 · ' + c.r2 + ' Ω', L.round(c.branch2.power, 1) + ' W');
      cctx.fillStyle = TEAL; cctx.font = '800 17px system-ui, sans-serif';
      cctx.fillText('Series: one path, same current everywhere', W / 2, 66);
    } else {
      drawBulb(680, 140, glow1, 'Bulb 1 · ' + c.r1 + ' Ω', L.round(c.branch1.power, 1) + ' W');
      drawBulb(495, 270, glow2, 'Bulb 2 · ' + c.r2 + ' Ω', L.round(c.branch2.power, 1) + ' W');
      cctx.fillStyle = TEAL; cctx.font = '800 17px system-ui, sans-serif';
      cctx.fillText('Parallel: two paths, full voltage on each bulb', W / 2, 66);
    }
    // current readout
    cctx.fillStyle = 'rgba(15,95,84,.94)'; roundRect(cctx, 28, H - 62, 300, 42, 12); cctx.fill();
    cctx.fillStyle = '#eafff8'; cctx.font = '700 17px system-ui, sans-serif'; cctx.textAlign = 'center';
    cctx.fillText('I = V / R = ' + c.voltage + ' / ' + L.round(c.totalResistance, 1) + ' = ' +
      L.round(c.current, 2) + ' A', 178, H - 35);
  }
  function startCircuitLoop() {
    if (circRaf) return;
    lastT = performance.now();
    var loop = function (now) { drawCircuit(now); circRaf = requestAnimationFrame(loop); };
    circRaf = requestAnimationFrame(loop);
  }
  function stopCircuitLoop() {
    if (circRaf) cancelAnimationFrame(circRaf);
    circRaf = null;
  }
  ['voltage', 'r1', 'r2'].forEach(function (id) { $(id).addEventListener('input', refreshCircuit); });
  document.querySelectorAll('[data-mode]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      document.querySelectorAll('[data-mode]').forEach(function (ch) { ch.classList.remove('is-active'); });
      chip.classList.add('is-active'); mode = chip.dataset.mode; refreshCircuit();
    });
  });
  $('switchBtn').addEventListener('click', function () {
    switchOn = !switchOn;
    this.textContent = switchOn ? 'Switch: ON' : 'Switch: OFF';
    this.setAttribute('aria-pressed', switchOn ? 'true' : 'false');
    refreshCircuit();
  });
  $('bulbBtn').addEventListener('click', function () {
    $('voltage').value = 6; $('r1').value = 12; $('r2').value = 12;
    refreshCircuit();
  });

  refreshProjectile();
  refreshCircuit();
  // deep link: #circuit opens the circuit tab (used for screenshots and sharing)
  if (location.hash === '#circuit') showTab('circuit');
})();
