(function () {
  'use strict';
  var L = window.PhysicsLab;
  var $ = function (id) { return document.getElementById(id); };
  var INK = '#2b2118', TERRA = '#e4572e', TEAL = '#177e70', AMBER = '#f2a900', CREAM = '#fff6e9';

  /* ---------- tabs ---------- */
  var tabs = document.querySelectorAll('.tab');
  var PANELS = ['projectile', 'circuit', 'waves', 'optics', 'thermo'];
  var visited = {};
  function showTab(name) {
    if (PANELS.indexOf(name) < 0) name = 'projectile';
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    PANELS.forEach(function (id) {
      $(id).hidden = id !== name;
      $(id).classList.toggle('is-active', id === name);
    });
    visited[name] = true;
    document.querySelectorAll('[data-topic]').forEach(function (card) {
      card.classList.toggle('is-active', card.dataset.topic === name);
      card.classList.toggle('is-visited', !!visited[card.dataset.topic]);
      card.setAttribute('aria-pressed', card.dataset.topic === name ? 'true' : 'false');
    });
    var done = Object.keys(visited).length;
    if ($('dashProgress')) $('dashProgress').textContent = done + ' of 5 topics explored';
    if ($('dashBar')) $('dashBar').style.width = (done / 5 * 100) + '%';
    if (name === 'circuit') startCircuitLoop(); else stopCircuitLoop();
    if (name === 'waves') startWaveLoop(); else stopWaveLoop();
    if (name === 'optics') startLensLoop(); else stopLensLoop();
    if (name === 'thermo') startGasLoop(); else stopGasLoop();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { showTab(t.dataset.tab); }); });
  PANELS.forEach(function (name) {
    document.querySelectorAll('a[href="#' + name + '"]').forEach(function (a) {
      a.addEventListener('click', function () { showTab(name); });
    });
  });
  document.querySelectorAll('[data-topic]').forEach(function (card) {
    card.addEventListener('click', function () {
      showTab(card.dataset.topic);
      document.getElementById('lab').scrollIntoView({ behavior: 'smooth' });
    });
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


  /* ================= WAVES ================= */
  var wc = $('waveCanvas'), wctx = wc.getContext('2d');
  var waveRaf = null, waveT = 0, waveLast = 0, wavePaused = false, waveSlow = false;
  function waveParams() {
    return L.wave(+$('frequency').value, +$('amplitude').value, +$('waveSpeed').value);
  }
  function refreshWave() {
    var w = waveParams();
    $('frequencyOut').textContent = L.round(w.frequency, 1) + ' Hz';
    $('amplitudeOut').textContent = L.round(w.amplitude, 1) + ' cm';
    $('waveSpeedOut').textContent = L.round(w.speed, 1) + ' m/s';
    $('statWavelength').textContent = L.round(w.wavelength, 2) + ' m';
    $('statPeriod').textContent = L.round(w.period, 2) + ' s';
    $('statWaveSpeed').textContent = L.round(w.speed, 1) + ' m/s';
    $('statIntensity').textContent = L.round(w.intensity, 0) + ' units';
    $('waveExplain').textContent = L.explainWave(w);
    $('waveBadge').textContent = wavePaused ? 'Frozen: measure crest to crest'
      : 'λ = ' + L.round(w.wavelength, 2) + ' m, crests every ' + L.round(w.period, 2) + ' s';
    if (!waveRaf) drawWave(performance.now());
  }
  function drawWave(now) {
    var W = wc.width, H = wc.height, midY = 270, left = 70, right = W - 50;
    var w = waveParams();
    var dt = Math.min(0.05, (now - waveLast) / 1000 || 0); waveLast = now;
    if (!wavePaused) waveT += dt * (waveSlow ? 0.25 : 1);
    var bg = wctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#e7f2ea'); bg.addColorStop(0.55, '#fff3da'); bg.addColorStop(1, '#ffe3c2');
    wctx.fillStyle = bg; wctx.fillRect(0, 0, W, H);
    // tank
    wctx.fillStyle = 'rgba(23,126,112,.13)'; roundRect(wctx, left - 24, 92, right - left + 48, 356, 26); wctx.fill();
    wctx.strokeStyle = 'rgba(23,126,112,.4)'; wctx.lineWidth = 3; roundRect(wctx, left - 24, 92, right - left + 48, 356, 26); wctx.stroke();
    // equilibrium line + grid
    wctx.strokeStyle = 'rgba(111,93,76,.35)'; wctx.lineWidth = 2; wctx.setLineDash([6, 7]);
    wctx.beginPath(); wctx.moveTo(left, midY); wctx.lineTo(right, midY); wctx.stroke(); wctx.setLineDash([]);
    wctx.font = '700 14px system-ui, sans-serif'; wctx.textAlign = 'center'; wctx.fillStyle = '#6f5d4c';
    var span = Math.max(12, w.wavelength * 3.2); // metres shown across tank
    var pxPerM = (right - left) / span;
    for (var d = 0; d <= span; d += Math.max(1, Math.round(span / 8))) {
      var gx = left + d * pxPerM;
      wctx.strokeStyle = 'rgba(111,93,76,.15)'; wctx.lineWidth = 1;
      wctx.beginPath(); wctx.moveTo(gx, 104); wctx.lineTo(gx, 436); wctx.stroke();
      wctx.fillText(d + ' m', gx, 472);
    }
    var ampPx = w.amplitude * 24;
    function yAt(xPx) {
      var xM = (xPx - left) / pxPerM;
      return midY - L.wavePoint(w, xM, waveT) * 24;
    }
    // filled water under wave
    wctx.beginPath(); wctx.moveTo(left, yAt(left));
    for (var x = left; x <= right; x += 4) wctx.lineTo(x, yAt(x));
    wctx.lineTo(right, 448); wctx.lineTo(left, 448); wctx.closePath();
    wctx.fillStyle = 'rgba(23,126,112,.28)'; wctx.fill();
    // wave line
    wctx.beginPath();
    for (var x2 = left; x2 <= right; x2 += 3) {
      if (x2 === left) wctx.moveTo(x2, yAt(x2)); else wctx.lineTo(x2, yAt(x2));
    }
    wctx.strokeStyle = TERRA; wctx.lineWidth = 6; wctx.lineCap = 'round'; wctx.stroke();
    // crest markers + wavelength bracket (first two crests)
    var crests = [];
    for (var x3 = left + 4; x3 < right - 4 && crests.length < 3; x3 += 2) {
      if (yAt(x3) < yAt(x3 - 4) && yAt(x3) <= yAt(x3 + 4) && yAt(x3) < midY - ampPx * 0.92) {
        if (!crests.length || x3 - crests[crests.length - 1] > w.wavelength * pxPerM * 0.6) crests.push(x3);
      }
    }
    crests.forEach(function (cx) {
      wctx.beginPath(); wctx.arc(cx, yAt(cx), 9, 0, 7); wctx.fillStyle = AMBER; wctx.fill();
      wctx.lineWidth = 3; wctx.strokeStyle = INK; wctx.stroke();
    });
    if (crests.length >= 2) {
      var yb = 128;
      wctx.strokeStyle = INK; wctx.lineWidth = 3;
      wctx.beginPath(); wctx.moveTo(crests[0], yb); wctx.lineTo(crests[1], yb); wctx.stroke();
      [crests[0], crests[1]].forEach(function (cx) {
        wctx.beginPath(); wctx.moveTo(cx, yb - 9); wctx.lineTo(cx, yb + 9); wctx.stroke();
        wctx.strokeStyle = 'rgba(43,33,24,.35)'; wctx.lineWidth = 2; wctx.setLineDash([4, 5]);
        wctx.beginPath(); wctx.moveTo(cx, yb + 12); wctx.lineTo(cx, yAt(cx) - 14); wctx.stroke(); wctx.setLineDash([]);
        wctx.strokeStyle = INK; wctx.lineWidth = 3;
      });
      wctx.fillStyle = INK; roundRect(wctx, (crests[0] + crests[1]) / 2 - 92, yb - 46, 184, 34, 17); wctx.fill();
      wctx.fillStyle = CREAM; wctx.font = '800 16px system-ui, sans-serif';
      wctx.fillText('λ = ' + L.round(w.wavelength, 2) + ' m', (crests[0] + crests[1]) / 2, yb - 24);
    }
    // amplitude arrow at left
    wctx.strokeStyle = TEAL; wctx.lineWidth = 4;
    wctx.beginPath(); wctx.moveTo(left + 18, midY); wctx.lineTo(left + 18, midY - ampPx); wctx.stroke();
    wctx.beginPath(); wctx.moveTo(left + 8, midY - ampPx + 12); wctx.lineTo(left + 18, midY - ampPx);
    wctx.lineTo(left + 28, midY - ampPx + 12); wctx.stroke();
    wctx.fillStyle = TEAL; wctx.font = '800 15px system-ui, sans-serif'; wctx.textAlign = 'left';
    wctx.fillText('amplitude', left + 34, midY - ampPx / 2);
    // floating buoy riding the wave
    var bx = left + (right - left) * 0.72;
    wctx.beginPath(); wctx.arc(bx, yAt(bx) - 12, 15, 0, 7); wctx.fillStyle = '#fffdf7'; wctx.fill();
    wctx.lineWidth = 3.5; wctx.strokeStyle = INK; wctx.stroke();
    wctx.fillStyle = TERRA; wctx.fillRect(bx - 15, yAt(bx) - 16, 30, 8);
    // readout
    wctx.fillStyle = 'rgba(43,33,24,.9)'; roundRect(wctx, W - 392, H - 62, 364, 42, 12); wctx.fill();
    wctx.fillStyle = CREAM; wctx.font = '700 17px system-ui, sans-serif'; wctx.textAlign = 'center';
    wctx.fillText('v = fλ = ' + L.round(w.frequency, 1) + ' × ' + L.round(w.wavelength, 2) +
      ' = ' + L.round(w.speed, 1) + ' m/s', W - 210, H - 35);
  }
  function startWaveLoop() {
    if (waveRaf) return; waveLast = performance.now();
    var loop = function (now) { drawWave(now); waveRaf = requestAnimationFrame(loop); };
    waveRaf = requestAnimationFrame(loop);
  }
  function stopWaveLoop() { if (waveRaf) cancelAnimationFrame(waveRaf); waveRaf = null; }
  ['frequency', 'amplitude', 'waveSpeed'].forEach(function (id) { $(id).addEventListener('input', refreshWave); });
  document.querySelectorAll('[data-wave-preset]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var presets = { sound: [5, 1.5, 30], ripple: [1, 2, 3], rope: [2.5, 5, 12] };
      var v = presets[chip.dataset.wavePreset];
      $('frequency').value = v[0]; $('amplitude').value = v[1]; $('waveSpeed').value = v[2];
      refreshWave();
    });
  });
  $('wavePauseBtn').addEventListener('click', function () {
    wavePaused = !wavePaused;
    this.textContent = wavePaused ? 'Let it move' : 'Freeze the wave';
    this.setAttribute('aria-pressed', wavePaused ? 'true' : 'false'); refreshWave();
  });
  $('waveSlowBtn').addEventListener('click', function () {
    waveSlow = !waveSlow;
    this.textContent = waveSlow ? 'Slow motion: ON' : 'Slow motion';
    this.setAttribute('aria-pressed', waveSlow ? 'true' : 'false');
  });

  /* ================= OPTICS ================= */
  var lc = $('lensCanvas'), lctx = lc.getContext('2d');
  var lensRaf = null, lensT = 0, lensLast = 0, raysOn = true;
  function lensParams() {
    return L.lens(+$('focal').value, +$('objectDist').value, +$('objectHeight').value);
  }
  function refreshLens() {
    var l = lensParams();
    $('focalOut').textContent = l.focalLength + ' cm';
    $('objectDistOut').textContent = l.objectDistance + ' cm';
    $('objectHeightOut').textContent = L.round(l.objectHeight, 1) + ' cm';
    $('statImageDist').textContent = l.atFocus ? 'at infinity' : L.round(Math.abs(l.imageDistance), 1) + ' cm' + (l.virtual ? ' (virtual)' : '');
    $('statMagnification').textContent = l.atFocus ? '—' : L.round(l.magnification, 2) + '×';
    $('statImageHeight').textContent = l.atFocus ? 'no image' : L.round(Math.abs(l.imageHeight), 1) + ' cm ' + (l.inverted ? 'inverted' : 'upright');
    $('statDioptres').textContent = '+' + L.round(l.powerDioptres, 1) + ' D';
    $('lensExplain').textContent = L.explainLens(l);
    $('lensBadge').textContent = l.atFocus ? 'Object at focus: rays leave parallel'
      : l.virtual ? 'Virtual image: magnifying glass mode' : 'Real image ' + L.round(l.imageDistance, 1) + ' cm beyond lens';
    if (!lensRaf) drawLens(performance.now());
  }
  function drawArrow(ctx, x, baseY, tipY, color, label) {
    ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, tipY); ctx.stroke();
    var dir = tipY < baseY ? -1 : 1;
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, tipY + dir * 6); ctx.lineTo(x - 13, tipY - dir * 16); ctx.lineTo(x + 13, tipY - dir * 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, dir < 0 ? tipY - 26 : tipY + 38);
  }
  function drawLens(now) {
    var W = lc.width, H = lc.height, axisY = 290, lensX = 520;
    var l = lensParams();
    var dt = Math.min(0.05, (now - lensLast) / 1000 || 0); lensLast = now; lensT += dt;
    var bg = lctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fff3da'); bg.addColorStop(1, '#e7f2ea');
    lctx.fillStyle = bg; lctx.fillRect(0, 0, W, H);
    var pxPerCm = 4.4;
    var objX = lensX - l.objectDistance * pxPerCm;
    var objTipY = axisY - l.objectHeight * 13;
    var imgX = l.atFocus ? W - 60 : lensX + l.imageDistance * pxPerCm;
    imgX = Math.max(56, Math.min(W - 56, imgX));
    var imgTipY = l.atFocus ? axisY : axisY - l.imageHeight * 13;
    imgTipY = Math.max(60, Math.min(H - 90, imgTipY));
    // bench + axis
    lctx.fillStyle = '#d98e4a'; lctx.fillRect(30, axisY + 92, W - 60, 16);
    lctx.strokeStyle = 'rgba(111,93,76,.5)'; lctx.lineWidth = 2; lctx.setLineDash([8, 8]);
    lctx.beginPath(); lctx.moveTo(36, axisY); lctx.lineTo(W - 36, axisY); lctx.stroke(); lctx.setLineDash([]);
    // focal points
    [-1, 1].forEach(function (side) {
      var fx = lensX + side * l.focalLength * pxPerCm;
      lctx.beginPath(); lctx.arc(fx, axisY, 7, 0, 7); lctx.fillStyle = AMBER; lctx.fill();
      lctx.lineWidth = 2.5; lctx.strokeStyle = INK; lctx.stroke();
      lctx.fillStyle = INK; lctx.font = '800 16px system-ui, sans-serif'; lctx.textAlign = 'center';
      lctx.fillText('F', fx, axisY + 34);
      var f2x = lensX + side * 2 * l.focalLength * pxPerCm;
      if (f2x > 40 && f2x < W - 40) {
        lctx.beginPath(); lctx.arc(f2x, axisY, 5, 0, 7); lctx.fillStyle = '#fffdf7'; lctx.fill(); lctx.stroke();
        lctx.fillStyle = INK; lctx.fillText('2F', f2x, axisY + 34);
      }
    });
    // rays
    if (raysOn) {
      var rays = [
        { pts: [[objX, objTipY], [lensX, objTipY], [imgX, imgTipY]], color: TERRA },
        { pts: [[objX, objTipY], [lensX, axisY], [imgX, imgTipY]], color: TEAL },
        { pts: [[objX, objTipY], [lensX, imgTipY], [imgX, imgTipY]], color: '#c98a00' }
      ];
      if (l.atFocus) rays = [
        { pts: [[objX, objTipY], [lensX, objTipY], [W - 50, objTipY + 70]], color: TERRA },
        { pts: [[objX, objTipY], [lensX, axisY], [W - 50, axisY + (axisY - objTipY) * 0.8]], color: TEAL }
      ];
      rays.forEach(function (ray) {
        lctx.strokeStyle = ray.color; lctx.lineWidth = 3.5; lctx.lineJoin = 'round';
        if (l.virtual) lctx.setLineDash([]);
        lctx.beginPath();
        ray.pts.forEach(function (pt, i) { if (i === 0) lctx.moveTo(pt[0], pt[1]); else lctx.lineTo(pt[0], pt[1]); });
        lctx.stroke();
        // travelling light pulse
        var total = 0, segs = [];
        for (var i = 0; i < ray.pts.length - 1; i++) {
          var len = Math.hypot(ray.pts[i + 1][0] - ray.pts[i][0], ray.pts[i + 1][1] - ray.pts[i][1]);
          segs.push(len); total += len;
        }
        var d = (lensT * 340) % total;
        for (var j = 0; j < segs.length; j++) {
          if (d <= segs[j]) {
            var f = segs[j] ? d / segs[j] : 0;
            var px = ray.pts[j][0] + (ray.pts[j + 1][0] - ray.pts[j][0]) * f;
            var py = ray.pts[j][1] + (ray.pts[j + 1][1] - ray.pts[j][1]) * f;
            lctx.beginPath(); lctx.arc(px, py, 6, 0, 7); lctx.fillStyle = AMBER; lctx.fill();
            lctx.lineWidth = 2; lctx.strokeStyle = INK; lctx.stroke();
            break;
          }
          d -= segs[j];
        }
      });
      if (l.virtual) { // dashed extensions back to virtual image
        lctx.strokeStyle = 'rgba(228,87,46,.55)'; lctx.lineWidth = 2.5; lctx.setLineDash([6, 7]);
        lctx.beginPath(); lctx.moveTo(lensX, objTipY); lctx.lineTo(imgX, imgTipY); lctx.stroke();
        lctx.beginPath(); lctx.moveTo(lensX, axisY); lctx.lineTo(imgX, imgTipY); lctx.stroke();
        lctx.setLineDash([]);
      }
    }
    // screen for real image
    if (l.real) {
      lctx.fillStyle = '#fffdf7'; roundRect(lctx, imgX + 16, 96, 18, 300, 8); lctx.fill();
      lctx.lineWidth = 3; lctx.strokeStyle = INK; roundRect(lctx, imgX + 16, 96, 18, 300, 8); lctx.stroke();
      lctx.fillStyle = '#6f5d4c'; lctx.font = '700 14px system-ui, sans-serif'; lctx.textAlign = 'center';
      lctx.fillText('screen', imgX + 25, 420);
    }
    // lens
    lctx.beginPath();
    lctx.moveTo(lensX, 96);
    lctx.quadraticCurveTo(lensX + 34, axisY, lensX, 484);
    lctx.quadraticCurveTo(lensX - 34, axisY, lensX, 96);
    lctx.fillStyle = 'rgba(23,126,112,.30)'; lctx.fill();
    lctx.lineWidth = 4; lctx.strokeStyle = TEAL; lctx.stroke();
    lctx.fillStyle = INK; lctx.font = '800 16px system-ui, sans-serif'; lctx.textAlign = 'center';
    lctx.fillText('convex lens', lensX, 72);
    lctx.fillText('f = ' + l.focalLength + ' cm', lensX, 512);
    // object + image arrows (candle-like)
    drawArrow(lctx, objX, axisY, objTipY, TERRA, 'object');
    lctx.beginPath(); lctx.arc(objX, objTipY - 8, 7 + Math.sin(lensT * 9) * 1.6, 0, 7);
    lctx.fillStyle = AMBER; lctx.fill(); lctx.lineWidth = 2; lctx.strokeStyle = INK; lctx.stroke();
    if (!l.atFocus) drawArrow(lctx, imgX, axisY, imgTipY, TEAL, l.virtual ? 'virtual image' : 'image');
    // distance labels
    lctx.fillStyle = '#6f5d4c'; lctx.font = '700 15px system-ui, sans-serif';
    lctx.fillText('do = ' + l.objectDistance + ' cm', (objX + lensX) / 2, axisY + 62);
    if (!l.atFocus) lctx.fillText('di = ' + L.round(Math.abs(l.imageDistance), 1) + ' cm', (imgX + lensX) / 2, axisY + 88);
  }
  function startLensLoop() {
    if (lensRaf) return; lensLast = performance.now();
    var loop = function (now) { drawLens(now); lensRaf = requestAnimationFrame(loop); };
    lensRaf = requestAnimationFrame(loop);
  }
  function stopLensLoop() { if (lensRaf) cancelAnimationFrame(lensRaf); lensRaf = null; }
  ['focal', 'objectDist', 'objectHeight'].forEach(function (id) { $(id).addEventListener('input', refreshLens); });
  document.querySelectorAll('[data-lens-preset]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var presets = { camera: [15, 90, 10], magnifier: [15, 10, 5], projector: [12, 16, 4] };
      var v = presets[chip.dataset.lensPreset];
      $('focal').value = v[0]; $('objectDist').value = v[1]; $('objectHeight').value = v[2];
      refreshLens();
    });
  });
  $('lensRaysBtn').addEventListener('click', function () {
    raysOn = !raysOn;
    this.textContent = raysOn ? 'Rays: ON' : 'Rays: OFF';
    this.setAttribute('aria-pressed', raysOn ? 'true' : 'false');
    if (!lensRaf) drawLens(performance.now());
  });

  /* ================= THERMODYNAMICS ================= */
  var gc = $('gasCanvas'), gctx = gc.getContext('2d');
  var gasRaf = null, gasLast = 0, particles = [];
  function gasParams() {
    return L.gas(+$('moles').value, +$('temperature').value, +$('volume').value);
  }
  function seedParticles(n) {
    particles = [];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      particles.push({ x: Math.random(), y: Math.random(), vx: Math.cos(a), vy: Math.sin(a), r: 7 + Math.random() * 5 });
    }
  }
  seedParticles(42);
  function refreshGas() {
    var g = gasParams();
    $('temperatureOut').textContent = g.temperatureK + ' K';
    $('volumeOut').textContent = g.volumeLitres + ' L';
    $('molesOut').textContent = L.round(g.moles, 1) + ' mol';
    $('statPressure').textContent = L.round(g.pressureKPa, 1) + ' kPa';
    $('statAtm').textContent = L.round(g.pressureAtm, 2) + ' atm';
    $('statKinetic').textContent = L.round(g.avgKineticPerMole / 1000, 2) + ' kJ/mol';
    $('statTempC').textContent = L.round(g.temperatureC) + ' °C';
    $('gasExplain').textContent = L.explainGas(g);
    $('gasBadge').textContent = 'P = ' + L.round(g.pressureKPa, 1) + ' kPa at ' + g.temperatureK + ' K';
    var want = Math.round(18 + g.moles * 22);
    if (particles.length !== want) seedParticles(want);
    if (!gasRaf) drawGas(performance.now());
  }
  function drawGas(now) {
    var W = gc.width, H = gc.height;
    var g = gasParams();
    var dt = Math.min(0.05, (now - gasLast) / 1000 || 0); gasLast = now;
    var heat = L.clamp((g.temperatureK - 100) / 800, 0, 1); // 0 cold .. 1 hot
    var bg = gctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, heat > 0.55 ? '#ffe0c7' : '#e7f2ea'); bg.addColorStop(1, '#fff3da');
    gctx.fillStyle = bg; gctx.fillRect(0, 0, W, H);
    // cylinder: width fixed, piston height follows volume
    var cylX = 250, cylW = 460, baseY = 462;
    var gasH = 120 + (g.volumeLitres - 5) / 55 * 250; // 120..370 px
    var topY = baseY - gasH;
    // flame / cold plate under base
    if (g.temperatureK >= 380) {
      for (var f = 0; f < 7; f++) {
        var fx = cylX + 50 + f * 60, fh = 26 + heat * 46 + Math.sin(now / 90 + f * 1.7) * 8;
        gctx.beginPath(); gctx.moveTo(fx - 17, baseY + 34);
        gctx.quadraticCurveTo(fx, baseY + 34 - fh, fx + 17, baseY + 34); gctx.closePath();
        gctx.fillStyle = f % 2 ? TERRA : AMBER; gctx.fill();
      }
      gctx.fillStyle = INK; gctx.font = '800 15px system-ui, sans-serif'; gctx.textAlign = 'center';
      gctx.fillText('heater', cylX + cylW - 40, baseY + 58);
    } else if (g.temperatureK <= 220) {
      gctx.fillStyle = 'rgba(23,126,112,.35)'; roundRect(gctx, cylX + 30, baseY + 18, cylW - 60, 20, 10); gctx.fill();
      gctx.fillStyle = TEAL; gctx.font = '800 15px system-ui, sans-serif'; gctx.textAlign = 'center';
      gctx.fillText('cold plate', cylX + cylW / 2, baseY + 58);
    }
    // gas chamber
    gctx.fillStyle = 'rgba(242,169,0,' + (0.08 + heat * 0.16) + ')';
    gctx.fillRect(cylX, topY, cylW, gasH);
    // particles: speed scales with sqrt(T)
    var speed = 0.12 + Math.sqrt(g.temperatureK / 300) * 0.30; // chamber widths per second
    particles.forEach(function (pt) {
      pt.x += pt.vx * speed * dt; pt.y += pt.vy * speed * dt * (cylW / gasH);
      if (pt.x < 0.02) { pt.x = 0.02; pt.vx = Math.abs(pt.vx); }
      if (pt.x > 0.98) { pt.x = 0.98; pt.vx = -Math.abs(pt.vx); }
      if (pt.y < 0.03) { pt.y = 0.03; pt.vy = Math.abs(pt.vy); }
      if (pt.y > 0.97) { pt.y = 0.97; pt.vy = -Math.abs(pt.vy); }
      var px = cylX + pt.x * cylW, py = topY + pt.y * gasH;
      gctx.beginPath(); gctx.arc(px, py, pt.r, 0, 7);
      gctx.fillStyle = heat > 0.6 ? TERRA : heat > 0.3 ? AMBER : TEAL; gctx.fill();
      gctx.lineWidth = 2.5; gctx.strokeStyle = INK; gctx.stroke();
      gctx.beginPath(); gctx.arc(px - 2.5, py - 2.5, 2.4, 0, 7);
      gctx.fillStyle = 'rgba(255,246,233,.9)'; gctx.fill();
    });
    // walls
    gctx.strokeStyle = INK; gctx.lineWidth = 7; gctx.lineJoin = 'round';
    gctx.beginPath(); gctx.moveTo(cylX, topY - 46); gctx.lineTo(cylX, baseY); gctx.lineTo(cylX + cylW, baseY);
    gctx.lineTo(cylX + cylW, topY - 46); gctx.stroke();
    // piston
    gctx.fillStyle = '#8a7458'; roundRect(gctx, cylX + 6, topY - 30, cylW - 12, 30, 8); gctx.fill();
    gctx.lineWidth = 3.5; gctx.strokeStyle = INK; roundRect(gctx, cylX + 6, topY - 30, cylW - 12, 30, 8); gctx.stroke();
    gctx.fillStyle = INK; gctx.fillRect(cylX + cylW / 2 - 9, topY - 92, 18, 62);
    gctx.fillStyle = TERRA; roundRect(gctx, cylX + cylW / 2 - 62, topY - 122, 124, 32, 14); gctx.fill();
    gctx.lineWidth = 3; gctx.strokeStyle = INK; roundRect(gctx, cylX + cylW / 2 - 62, topY - 122, 124, 32, 14); gctx.stroke();
    gctx.fillStyle = '#fff'; gctx.font = '800 15px system-ui, sans-serif'; gctx.textAlign = 'center';
    gctx.fillText('PISTON', cylX + cylW / 2, topY - 101);
    // pressure gauge
    var gx2 = 830, gy2 = 210;
    gctx.beginPath(); gctx.arc(gx2, gy2, 74, 0, 7); gctx.fillStyle = '#fffdf7'; gctx.fill();
    gctx.lineWidth = 4; gctx.strokeStyle = INK; gctx.stroke();
    for (var i = 0; i <= 10; i++) {
      var a2 = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      gctx.strokeStyle = INK; gctx.lineWidth = 3;
      gctx.beginPath();
      gctx.moveTo(gx2 + Math.cos(a2) * 56, gy2 + Math.sin(a2) * 56);
      gctx.lineTo(gx2 + Math.cos(a2) * 66, gy2 + Math.sin(a2) * 66); gctx.stroke();
    }
    var frac = L.clamp(g.pressureKPa / 600, 0, 1);
    var na = Math.PI * 0.75 + frac * Math.PI * 1.5;
    gctx.strokeStyle = TERRA; gctx.lineWidth = 6; gctx.lineCap = 'round';
    gctx.beginPath(); gctx.moveTo(gx2, gy2); gctx.lineTo(gx2 + Math.cos(na) * 52, gy2 + Math.sin(na) * 52); gctx.stroke();
    gctx.beginPath(); gctx.arc(gx2, gy2, 9, 0, 7); gctx.fillStyle = INK; gctx.fill();
    gctx.fillStyle = INK; gctx.font = '800 17px system-ui, sans-serif';
    gctx.fillText(L.round(g.pressureKPa, 0) + ' kPa', gx2, gy2 + 104);
    gctx.font = '700 14px system-ui, sans-serif'; gctx.fillStyle = '#6f5d4c';
    gctx.fillText('pressure gauge', gx2, gy2 + 126);
    // thermometer left
    var tx = 130, tTop = 110, tBot = 430;
    gctx.strokeStyle = INK; gctx.lineWidth = 4;
    roundRect(gctx, tx - 15, tTop, 30, tBot - tTop, 15); gctx.stroke();
    var fillH = (tBot - tTop - 16) * heat;
    gctx.fillStyle = heat > 0.55 ? TERRA : AMBER;
    roundRect(gctx, tx - 9, tBot - 8 - fillH, 18, fillH, 9); gctx.fill();
    gctx.beginPath(); gctx.arc(tx, tBot + 14, 24, 0, 7); gctx.fill(); gctx.stroke();
    gctx.fillStyle = INK; gctx.font = '800 16px system-ui, sans-serif';
    gctx.fillText(g.temperatureK + ' K', tx, tTop - 18);
    gctx.font = '700 14px system-ui, sans-serif'; gctx.fillStyle = '#6f5d4c';
    gctx.fillText(L.round(g.temperatureC) + ' °C', tx, tBot + 62);
    // readout
    gctx.fillStyle = 'rgba(43,33,24,.9)'; roundRect(gctx, 196, H - 62, 420, 42, 12); gctx.fill();
    gctx.fillStyle = CREAM; gctx.font = '700 16px system-ui, sans-serif'; gctx.textAlign = 'center';
    gctx.fillText('PV = nRT: ' + L.round(g.pressureKPa, 1) + ' kPa × ' + g.volumeLitres + ' L = ' +
      L.round(g.moles, 1) + ' × 8.314 × ' + g.temperatureK, 406, H - 35);
    gctx.fillStyle = INK; gctx.font = '800 16px system-ui, sans-serif';
    gctx.fillText('V = ' + g.volumeLitres + ' L', cylX + cylW / 2, baseY - 14 > topY + 30 ? baseY - 14 : topY + 44);
  }
  function startGasLoop() {
    if (gasRaf) return; gasLast = performance.now();
    var loop = function (now) { drawGas(now); gasRaf = requestAnimationFrame(loop); };
    gasRaf = requestAnimationFrame(loop);
  }
  function stopGasLoop() { if (gasRaf) cancelAnimationFrame(gasRaf); gasRaf = null; }
  ['temperature', 'volume', 'moles'].forEach(function (id) { $(id).addEventListener('input', refreshGas); });
  document.querySelectorAll('[data-gas-preset]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var presets = { room: [300, 25, 1], tyre: [340, 12, 1.4], freezer: [255, 40, 1] };
      var v = presets[chip.dataset.gasPreset];
      $('temperature').value = v[0]; $('volume').value = v[1]; $('moles').value = v[2];
      refreshGas();
    });
  });
  $('heatBtn').addEventListener('click', function () {
    $('temperature').value = Math.min(900, +$('temperature').value + 100); refreshGas();
  });
  $('coolBtn').addEventListener('click', function () {
    $('temperature').value = Math.max(100, +$('temperature').value - 100); refreshGas();
  });

  refreshProjectile();
  refreshCircuit();
  refreshWave();
  refreshLens();
  refreshGas();
  // deep link: #circuit opens the circuit tab (used for screenshots and sharing)
  var startHash = location.hash.replace('#', '');
  if (PANELS.indexOf(startHash) >= 0) showTab(startHash); else showTab('projectile');
})();
