(function () {
  'use strict';
  var L = window.PhysicsLab;
  var $ = function (id) { return document.getElementById(id); };
  var INK = '#2b2118', TERRA = '#e4572e', TEAL = '#177e70', AMBER = '#f2a900', CREAM = '#fff6e9';

  /* ---------- app sections + topic tabs ---------- */
  var tabs = document.querySelectorAll('.tab');
  var PANELS = ['projectile', 'mechanics', 'circuit', 'magnetism', 'waves', 'sound',
    'optics', 'thermo', 'fluids', 'relativity', 'quantum'];
  var TITLES = { projectile: 'Projectile motion', mechanics: 'Forces and motion',
    circuit: 'Electric circuits', magnetism: 'Magnetism', waves: 'Waves', sound: 'Sound',
    optics: 'Optics, lens', thermo: 'Thermodynamics', fluids: 'Fluids and floating',
    relativity: 'Relativity', quantum: 'Quantum physics' };
  var VIEWS = ['home', 'lab', 'formulas', 'about'];
  var VIEW_TITLES = { home: 'Home', lab: 'Lab benches', formulas: 'Formulas', about: 'About and limits' };
  var visited = {}, currentView = 'home', currentPanel = 'projectile';

  function setHash(h) {
    try { history.replaceState(null, '', '#' + h); } catch (e) { location.hash = h; }
  }
  function showView(name, keepHash) {
    if (VIEWS.indexOf(name) < 0) name = 'home';
    currentView = name;
    document.querySelectorAll('[data-view-panel]').forEach(function (v) {
      var on = v.dataset.viewPanel === name;
      v.hidden = !on; v.classList.toggle('is-active', on);
    });
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.view === name);
    });
    if ($('topSection')) $('topSection').textContent = name === 'lab' ? TITLES[currentPanel] : VIEW_TITLES[name];
    if (!keepHash) setHash(name === 'lab' ? currentPanel : name);
    syncLoops();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function syncLoops() {
    var active = currentView === 'lab' ? currentPanel : '';
    if (active === 'circuit') startCircuitLoop(); else stopCircuitLoop();
    if (active === 'waves') startWaveLoop(); else stopWaveLoop();
    if (active === 'optics') startLensLoop(); else stopLensLoop();
    if (active === 'thermo') startGasLoop(); else stopGasLoop();
    if (active === 'mechanics') startMechLoop(); else stopMechLoop();
    if (active === 'magnetism') startMagLoop(); else stopMagLoop();
    if (active === 'sound') startSoundLoop(); else stopSoundLoop();
    if (active === 'fluids') startFluidLoop(); else stopFluidLoop();
    if (active === 'relativity') startRelLoop(); else stopRelLoop();
    if (active === 'quantum') startQuantLoop(); else stopQuantLoop();
  }
  function showTab(name) {
    if (PANELS.indexOf(name) < 0) name = 'projectile';
    currentPanel = name;
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    PANELS.forEach(function (id) {
      $(id).hidden = id !== name;
      $(id).classList.toggle('is-active', id === name);
    });
    visited[name] = true;
    document.querySelectorAll('.topic-card[data-topic]').forEach(function (card) {
      card.classList.toggle('is-active', card.dataset.topic === name);
      card.classList.toggle('is-visited', !!visited[card.dataset.topic]);
      card.setAttribute('aria-pressed', card.dataset.topic === name ? 'true' : 'false');
    });
    document.querySelectorAll('.side-topic').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.topic === name);
      b.classList.toggle('is-visited', !!visited[b.dataset.topic]);
    });
    var done = Object.keys(visited).length;
    if ($('dashProgress')) $('dashProgress').textContent = done + ' of 11 topics explored';
    if ($('dashBar')) $('dashBar').style.width = (done / 11 * 100) + '%';
    if ($('sideProgress')) $('sideProgress').textContent = done + ' of 11 topics';
    if ($('sideBar')) $('sideBar').style.width = (done / 11 * 100) + '%';
    if ($('labTitle')) $('labTitle').textContent = TITLES[name];
    if (currentView === 'lab' && $('topSection')) $('topSection').textContent = TITLES[name];
    syncLoops();
  }
  function openTopic(name) { showTab(name); showView('lab'); }
  tabs.forEach(function (t) { t.addEventListener('click', function () { showTab(t.dataset.tab); setHash(t.dataset.tab); }); });
  document.querySelectorAll('[data-topic]').forEach(function (el) {
    el.addEventListener('click', function () { openTopic(el.dataset.topic); });
  });
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () { showView(b.dataset.view); });
  });
  document.querySelectorAll('[data-view-link]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); showView(a.dataset.viewLink); });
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

  /* ================= shared loop helper ================= */
  function makeLoop(draw) {
    var raf = null;
    return {
      start: function () {
        if (raf) return;
        var step = function (now) { draw(now); raf = requestAnimationFrame(step); };
        raf = requestAnimationFrame(step);
      },
      stop: function () { if (raf) cancelAnimationFrame(raf); raf = null; },
      running: function () { return !!raf; }
    };
  }
  function bgGrad(ctx, W, H, a, b) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function arrow(ctx, x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 16 * Math.cos(a - 0.45), y2 - 16 * Math.sin(a - 0.45));
    ctx.lineTo(x2 - 16 * Math.cos(a + 0.45), y2 - 16 * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
  }

  /* ================= MECHANICS ================= */
  var mc = $('mechCanvas'), mctx = mc.getContext('2d');
  var mechStart = null;
  function mechParams() {
    return L.mechanics(+$('mass').value, +$('push').value, +$('friction').value, +$('pushTime').value);
  }
  function refreshMechanics() {
    var m = mechParams();
    $('massOut').textContent = m.mass + ' kg';
    $('pushOut').textContent = m.pushForce + ' N';
    $('frictionOut').textContent = 'μ ' + L.round(m.frictionCoeff, 2);
    $('pushTimeOut').textContent = L.round(m.seconds, 1) + ' s';
    $('statNet').textContent = L.round(m.netForce, 1) + ' N';
    $('statAccel').textContent = L.round(m.acceleration, 2) + ' m/s²';
    $('statMechSpeed').textContent = L.round(m.velocity, 1) + ' m/s';
    $('statMechDist').textContent = L.round(m.distance, 1) + ' m';
    $('mechExplain').textContent = L.explainMechanics(m);
    $('mechanicsBadge').textContent = m.moving
      ? 'Net ' + L.round(m.netForce, 0) + ' N, accelerating at ' + L.round(m.acceleration, 2) + ' m/s²'
      : 'Stuck: friction wins';
    if (!mechLoop.running()) drawMechanics(performance.now());
  }
  function drawMechanics(now) {
    var W = mc.width, H = mc.height, ground = 430, m = mechParams();
    bgGrad(mctx, W, H, '#ffe9cf', '#fff3da');
    mctx.beginPath(); mctx.arc(850, 84, 38, 0, 7); mctx.fillStyle = AMBER; mctx.fill();
    // hills
    mctx.fillStyle = '#f4c98b'; mctx.beginPath(); mctx.moveTo(0, ground);
    mctx.quadraticCurveTo(240, ground - 96, 500, ground - 24);
    mctx.quadraticCurveTo(740, ground - 110, W, ground - 36);
    mctx.lineTo(W, ground); mctx.closePath(); mctx.fill();
    // floor texture by friction
    mctx.fillStyle = m.frictionCoeff < 0.15 ? '#cfe8dd' : m.frictionCoeff < 0.55 ? '#d98e4a' : '#b07a45';
    mctx.fillRect(0, ground, W, H - ground);
    mctx.fillStyle = 'rgba(43,33,24,.35)';
    var bumps = Math.round(m.frictionCoeff * 46);
    for (var i = 0; i < bumps; i++) {
      var bx = (i * 97) % W;
      mctx.beginPath(); mctx.arc(bx, ground + 14 + (i * 29) % 70, 4 + (i % 3) * 2, 0, 7); mctx.fill();
    }
    mctx.font = '700 14px system-ui, sans-serif'; mctx.textAlign = 'center'; mctx.fillStyle = '#6f5d4c';
    var span = Math.max(36, m.distance * 1.35);
    for (var d = 0; d <= span; d += Math.max(5, Math.round(span / 8 / 5) * 5)) {
      var gx = 70 + d / span * 790;
      mctx.fillText(d + ' m', gx, ground + 34);
      mctx.strokeStyle = 'rgba(111,93,76,.3)'; mctx.beginPath();
      mctx.moveTo(gx, ground); mctx.lineTo(gx, ground + 14); mctx.stroke();
    }
    // cart position: animate over push time, then rest at distance
    var frac = 1, speedNow = m.velocity;
    if (mechStart) {
      var el = (now - mechStart) / 1000;
      var t = Math.min(el, m.seconds);
      frac = m.distance > 0 ? (0.5 * m.acceleration * t * t) / m.distance : 0;
      speedNow = m.acceleration * t;
      if (el > m.seconds + 1.2) mechStart = null;
    }
    var cx = 70 + (m.distance * frac) / span * 790;
    var cartW = 86 + m.mass * 0.9, cartH = 62 + m.mass * 0.45;
    // speed lines
    if (speedNow > 1) {
      mctx.strokeStyle = 'rgba(228,87,46,.55)'; mctx.lineWidth = 4; mctx.lineCap = 'round';
      for (var s2 = 0; s2 < 4; s2++) {
        var ly = ground - cartH + 14 + s2 * 20, len = Math.min(90, speedNow * 4);
        mctx.beginPath(); mctx.moveTo(cx - cartW / 2 - 14 - len, ly); mctx.lineTo(cx - cartW / 2 - 14, ly); mctx.stroke();
      }
    }
    // crate
    mctx.fillStyle = TERRA; roundRect(mctx, cx - cartW / 2, ground - 34 - cartH, cartW, cartH, 12); mctx.fill();
    mctx.lineWidth = 4; mctx.strokeStyle = INK; roundRect(mctx, cx - cartW / 2, ground - 34 - cartH, cartW, cartH, 12); mctx.stroke();
    mctx.strokeStyle = 'rgba(255,246,233,.7)'; mctx.lineWidth = 5;
    mctx.beginPath(); mctx.moveTo(cx - cartW / 2 + 8, ground - 34 - cartH + 8);
    mctx.lineTo(cx + cartW / 2 - 8, ground - 42); mctx.stroke();
    mctx.fillStyle = '#fff'; mctx.font = '800 19px system-ui, sans-serif';
    mctx.fillText(m.mass + ' kg', cx, ground - 34 - cartH / 2 + 7);
    // wheels
    [-cartW / 3, cartW / 3].forEach(function (off) {
      mctx.beginPath(); mctx.arc(cx + off, ground - 20, 20, 0, 7); mctx.fillStyle = CREAM; mctx.fill();
      mctx.lineWidth = 4; mctx.strokeStyle = INK; mctx.stroke();
      mctx.beginPath(); mctx.arc(cx + off, ground - 20, 5, 0, 7); mctx.fillStyle = INK; mctx.fill();
    });
    // force arrows
    var pushLen = Math.min(190, m.pushForce * 0.42), fricLen = Math.min(190, m.friction * 0.42);
    if (m.pushForce > 0) arrow(mctx, cx - cartW / 2 - pushLen - 12, ground - 70, cx - cartW / 2 - 12, ground - 70, TEAL, 8);
    if (m.friction > 0) arrow(mctx, cx + cartW / 2 + fricLen + 12, ground - 8, cx + cartW / 2 + 12, ground - 8, TERRA, 8);
    mctx.font = '800 16px system-ui, sans-serif';
    mctx.fillStyle = TEAL; mctx.fillText('push ' + m.pushForce + ' N', cx - cartW / 2 - pushLen / 2 - 12, ground - 92);
    mctx.fillStyle = TERRA; mctx.fillText('friction ' + L.round(m.friction, 0) + ' N', cx + cartW / 2 + fricLen / 2 + 12, ground + 62 > H - 8 ? ground - 30 : ground + 62);
    // readout
    mctx.fillStyle = 'rgba(43,33,24,.9)'; roundRect(mctx, 500, 28, 430, 44, 12); mctx.fill();
    mctx.fillStyle = CREAM; mctx.font = '700 17px system-ui, sans-serif';
    mctx.fillText('a = F/m = ' + L.round(m.netForce, 1) + ' / ' + m.mass + ' = ' +
      L.round(m.acceleration, 2) + ' m/s²   v = ' + L.round(speedNow, 1) + ' m/s', 715, 56);
  }
  var mechLoop = makeLoop(drawMechanics);
  function startMechLoop() { mechLoop.start(); } function stopMechLoop() { mechLoop.stop(); }
  ['mass', 'push', 'friction', 'pushTime'].forEach(function (id) {
    $(id).addEventListener('input', function () { mechStart = null; refreshMechanics(); });
  });
  $('pushBtn').addEventListener('click', function () { mechStart = performance.now(); });

  /* ================= MAGNETISM ================= */
  var mgc = $('magCanvas'), mgctx = mgc.getContext('2d');
  var magFlip = 1, magT = 0, magLast = 0;
  function magParams() {
    return L.magnetism(+$('coilCurrent').value, +$('turns').value, +$('coilLength').value, 20, +$('wireAngle').value);
  }
  function refreshMagnetism() {
    var m = magParams();
    $('coilCurrentOut').textContent = L.round(m.current, 1) + ' A';
    $('turnsOut').textContent = m.turns;
    $('coilLengthOut').textContent = m.coilLengthCm + ' cm';
    $('wireAngleOut').textContent = m.angleDeg + '°';
    $('statField').textContent = L.round(m.fieldMT, 2) + ' mT';
    $('statEarthField').textContent = L.round(m.earthFields) + '×';
    $('statWireForce').textContent = L.round(m.forceN * 1000, 2) + ' mN';
    $('statPoles').textContent = m.current === 0 ? 'no magnet' : (magFlip > 0 ? 'N right · S left' : 'N left · S right');
    $('magExplain').textContent = L.explainMagnetism(m);
    $('magnetismBadge').textContent = m.current === 0 ? 'No current, no magnet'
      : 'B = ' + L.round(m.fieldMT, 2) + ' mT inside the coil';
    if (!magLoop.running()) drawMagnetism(performance.now());
  }
  function drawMagnetism(now) {
    var W = mgc.width, H = mgc.height, m = magParams();
    var dt = Math.min(0.05, (now - magLast) / 1000 || 0); magLast = now; magT += dt;
    bgGrad(mgctx, W, H, '#e7f2ea', '#fff3da');
    var cx = 480, cy = 262, coilW = 120 + m.coilLengthCm * 9, coilH = 150;
    var strength = L.clamp(m.fieldMT / 12, 0, 1);
    // field lines looping through coil
    if (m.current > 0) {
      for (var ring = 0; ring < 4; ring++) {
        var rw = coilW / 2 + 70 + ring * 62, rh = 58 + ring * 42;
        mgctx.strokeStyle = 'rgba(23,126,112,' + (0.25 + strength * 0.55) + ')';
        mgctx.lineWidth = 3 + strength * 2;
        mgctx.beginPath(); mgctx.ellipse(cx, cy, rw, rh, 0, 0, 7); mgctx.stroke();
        // arrowheads showing direction (top moves with flip)
        var ax = cx + (magFlip > 0 ? rw * 0.45 : -rw * 0.45), ay = cy - rh * 0.9;
        arrow(mgctx, ax - magFlip * 22, ay, ax + magFlip * 22, ay, TEAL, 4);
        var bx = cx - (magFlip > 0 ? rw * 0.45 : -rw * 0.45), by = cy + rh * 0.9;
        arrow(mgctx, bx + magFlip * 22, by, bx - magFlip * 22, by, TEAL, 4);
      }
      // iron filings
      mgctx.fillStyle = 'rgba(43,33,24,.55)';
      for (var f = 0; f < 70; f++) {
        var fx = 60 + (f * 137) % 840, fy = 60 + (f * 89) % 420;
        if (Math.abs(fx - cx) < coilW / 2 + 16 && Math.abs(fy - cy) < coilH / 2 + 10) continue;
        var ang = Math.atan2(fy - cy, fx - cx) + Math.PI / 2;
        mgctx.save(); mgctx.translate(fx, fy); mgctx.rotate(ang);
        mgctx.fillRect(-7, -1.6, 14, 3.2); mgctx.restore();
      }
    }
    // iron core
    mgctx.fillStyle = '#8a7458'; roundRect(mgctx, cx - coilW / 2 - 26, cy - 34, coilW + 52, 68, 14); mgctx.fill();
    mgctx.lineWidth = 4; mgctx.strokeStyle = INK; roundRect(mgctx, cx - coilW / 2 - 26, cy - 34, coilW + 52, 68, 14); mgctx.stroke();
    // coil windings (count shown scaled)
    var shown = Math.round(6 + (m.turns / 1000) * 15);
    for (var i = 0; i < shown; i++) {
      var x = cx - coilW / 2 + (i + 0.5) * coilW / shown;
      mgctx.strokeStyle = m.current > 0 ? TERRA : '#a08b6d'; mgctx.lineWidth = 7;
      mgctx.beginPath(); mgctx.ellipse(x, cy, coilW / shown * 0.42, coilH / 2, 0, 0, 7); mgctx.stroke();
    }
    // poles
    if (m.current > 0) {
      [['N', cx + magFlip * (coilW / 2 + 78), TERRA], ['S', cx - magFlip * (coilW / 2 + 78), TEAL]].forEach(function (pole) {
        mgctx.beginPath(); mgctx.arc(pole[1], cy, 30, 0, 7); mgctx.fillStyle = pole[2]; mgctx.fill();
        mgctx.lineWidth = 3.5; mgctx.strokeStyle = INK; mgctx.stroke();
        mgctx.fillStyle = '#fff'; mgctx.font = '800 24px system-ui, sans-serif'; mgctx.textAlign = 'center';
        mgctx.fillText(pole[0], pole[1], cy + 8);
      });
    }
    // battery + wires
    mgctx.strokeStyle = INK; mgctx.lineWidth = 5;
    mgctx.beginPath(); mgctx.moveTo(cx - coilW / 2, cy + coilH / 2); mgctx.lineTo(cx - coilW / 2, 478);
    mgctx.lineTo(392, 478); mgctx.stroke();
    mgctx.beginPath(); mgctx.moveTo(cx + coilW / 2, cy + coilH / 2); mgctx.lineTo(cx + coilW / 2, 478);
    mgctx.lineTo(568, 478); mgctx.stroke();
    mgctx.fillStyle = '#fffdf7'; roundRect(mgctx, 392, 446, 176, 64, 14); mgctx.fill();
    mgctx.lineWidth = 3.5; mgctx.strokeStyle = INK; roundRect(mgctx, 392, 446, 176, 64, 14); mgctx.stroke();
    mgctx.font = '800 20px system-ui, sans-serif'; mgctx.textAlign = 'center';
    mgctx.fillStyle = TERRA; mgctx.fillText(magFlip > 0 ? '+' : '−', 430, 486);
    mgctx.fillStyle = INK; mgctx.fillText(magFlip > 0 ? '−' : '+', 530, 486);
    mgctx.font = '700 15px system-ui, sans-serif'; mgctx.fillStyle = '#6f5d4c';
    mgctx.fillText(L.round(m.current, 1) + ' A', 480, 486);
    // current dots on wires
    if (m.current > 0) {
      for (var k = 0; k < 8; k++) {
        var prog = ((magT * (0.15 + m.current * 0.06) * magFlip + k / 8) % 1 + 1) % 1;
        var px = 392 + prog * 176;
        mgctx.beginPath(); mgctx.arc(px, 478, 6, 0, 7); mgctx.fillStyle = AMBER; mgctx.fill();
        mgctx.lineWidth = 2; mgctx.strokeStyle = INK; mgctx.stroke();
      }
    }
    // compass needles
    [[150, 120], [810, 120], [150, 404], [810, 404]].forEach(function (pt) {
      mgctx.beginPath(); mgctx.arc(pt[0], pt[1], 30, 0, 7); mgctx.fillStyle = '#fffdf7'; mgctx.fill();
      mgctx.lineWidth = 3; mgctx.strokeStyle = INK; mgctx.stroke();
      var dir = m.current === 0 ? -Math.PI / 2 : (magFlip > 0 ? 0 : Math.PI) +
        Math.atan2(pt[1] - cy, pt[0] - cx) * 0.35;
      arrow(mgctx, pt[0] - Math.cos(dir) * 18, pt[1] - Math.sin(dir) * 18,
        pt[0] + Math.cos(dir) * 20, pt[1] + Math.sin(dir) * 20, TERRA, 5);
    });
    mgctx.fillStyle = 'rgba(15,95,84,.94)'; roundRect(mgctx, 462, 28, 470, 44, 12); mgctx.fill();
    mgctx.fillStyle = '#eafff8'; mgctx.font = '700 17px system-ui, sans-serif'; mgctx.textAlign = 'center';
    mgctx.fillText('B = μ₀NI/L = ' + L.round(m.fieldMT, 2) + ' mT   (' + m.turns + ' turns, ' +
      L.round(m.current, 1) + ' A)', 697, 56);
  }
  var magLoop = makeLoop(drawMagnetism);
  function startMagLoop() { magLoop.start(); } function stopMagLoop() { magLoop.stop(); }
  ['coilCurrent', 'turns', 'coilLength', 'wireAngle'].forEach(function (id) {
    $(id).addEventListener('input', refreshMagnetism);
  });
  $('flipBtn').addEventListener('click', function () { magFlip = -magFlip; refreshMagnetism(); });

  /* ================= SOUND ================= */
  var sc = $('soundCanvas'), sctx = sc.getContext('2d');
  var soundT = 0, soundLast = 0, audioCtx = null;
  function soundParams() {
    return L.sound(+$('pitch').value, +$('loudness').value, +$('distance').value, 343);
  }
  function refreshSound() {
    var s = soundParams();
    $('pitchOut').textContent = s.frequency + ' Hz';
    $('loudnessOut').textContent = s.levelAt1mDb + ' dB';
    $('distanceOut').textContent = s.distanceM + ' m';
    $('statSoundWave').textContent = L.round(s.wavelength, 2) + ' m';
    $('statDb').textContent = L.round(s.levelDb, 1) + ' dB';
    $('statBand').textContent = s.band.split(',')[0];
    $('statSoundPeriod').textContent = L.round(s.periodMs, 2) + ' ms';
    $('soundExplain').textContent = L.explainSound(s);
    $('soundBadge').textContent = s.frequency + ' Hz, ' + L.round(s.levelDb, 0) + ' dB where you stand';
    if (!soundLoop.running()) drawSound(performance.now());
  }
  function drawSound(now) {
    var W = sc.width, H = sc.height, s = soundParams();
    var dt = Math.min(0.05, (now - soundLast) / 1000 || 0); soundLast = now; soundT += dt;
    bgGrad(sctx, W, H, '#ffe9cf', '#e7f2ea');
    var spkX = 150, spkY = 270;
    var spacing = L.clamp(s.wavelength * 90, 26, 260);
    var loud = L.clamp((s.levelDb - 20) / 90, 0, 1);
    // expanding arcs
    for (var i = 0; i < 9; i++) {
      var r = ((soundT * 190 + i * spacing) % (spacing * 9));
      var alpha = Math.max(0, 0.85 - r / (spacing * 9)) * (0.25 + loud * 0.75);
      sctx.strokeStyle = i % 2 ? 'rgba(23,126,112,' + alpha + ')' : 'rgba(228,87,46,' + alpha + ')';
      sctx.lineWidth = 5;
      sctx.beginPath(); sctx.arc(spkX + 40, spkY, 30 + r, -1.05, 1.05); sctx.stroke();
    }
    // speaker (cone vibrates faster with pitch, wider with loudness)
    var vib = Math.sin(soundT * Math.min(60, 8 + s.frequency / 40)) * (2 + loud * 7);
    sctx.fillStyle = INK; roundRect(sctx, spkX - 78, spkY - 105, 74, 210, 16); sctx.fill();
    sctx.fillStyle = TERRA;
    sctx.beginPath(); sctx.moveTo(spkX - 4, spkY - 34); sctx.lineTo(spkX + 52 + vib, spkY - 88);
    sctx.lineTo(spkX + 52 + vib, spkY + 88); sctx.lineTo(spkX - 4, spkY + 34); sctx.closePath(); sctx.fill();
    sctx.lineWidth = 4; sctx.strokeStyle = INK; sctx.stroke();
    sctx.beginPath(); sctx.arc(spkX - 42, spkY - 52, 24, 0, 7); sctx.fillStyle = AMBER; sctx.fill(); sctx.stroke();
    sctx.beginPath(); sctx.arc(spkX - 42, spkY + 46, 34, 0, 7); sctx.fillStyle = CREAM; sctx.fill(); sctx.stroke();
    sctx.fillStyle = INK; sctx.font = '800 16px system-ui, sans-serif'; sctx.textAlign = 'center';
    sctx.fillText(s.frequency + ' Hz', spkX - 20, spkY + 140);
    // listener position by distance (log scale)
    var lx = 330 + Math.log10(s.distanceM) / 2 * 500;
    lx = Math.min(850, lx);
    // person
    sctx.beginPath(); sctx.arc(lx, 238, 27, 0, 7); sctx.fillStyle = '#8a5a3b'; sctx.fill();
    sctx.lineWidth = 3.5; sctx.strokeStyle = INK; sctx.stroke();
    sctx.fillStyle = TEAL; roundRect(sctx, lx - 30, 268, 60, 96, 20); sctx.fill(); sctx.stroke();
    sctx.strokeStyle = INK; sctx.lineWidth = 9; sctx.lineCap = 'round';
    sctx.beginPath(); sctx.moveTo(lx - 14, 364); sctx.lineTo(lx - 20, 448); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(lx + 14, 364); sctx.lineTo(lx + 20, 448); sctx.stroke();
    // ear waves / cover ears when loud
    if (s.levelDb > 95) {
      sctx.fillStyle = TERRA; sctx.font = '800 17px system-ui, sans-serif';
      sctx.fillText('Too loud, protect your ears', lx, 186);
    }
    sctx.fillStyle = INK; sctx.font = '800 16px system-ui, sans-serif';
    sctx.fillText('you, ' + s.distanceM + ' m away', lx, 486);
    // distance line
    sctx.strokeStyle = 'rgba(111,93,76,.55)'; sctx.lineWidth = 2.5; sctx.setLineDash([6, 7]);
    sctx.beginPath(); sctx.moveTo(spkX + 60, 452); sctx.lineTo(lx, 452); sctx.stroke(); sctx.setLineDash([]);
    // dB meter
    var mx = 836, my = 92, mh = 300;
    sctx.fillStyle = '#fffdf7'; roundRect(sctx, mx - 26, my - 34, 76, mh + 92, 16); sctx.fill();
    sctx.lineWidth = 3; sctx.strokeStyle = INK; roundRect(sctx, mx - 26, my - 34, 76, mh + 92, 16); sctx.stroke();
    var frac = L.clamp(s.levelDb / 120, 0, 1);
    var grad = sctx.createLinearGradient(0, my + mh, 0, my);
    grad.addColorStop(0, TEAL); grad.addColorStop(0.65, AMBER); grad.addColorStop(1, TERRA);
    sctx.fillStyle = grad; roundRect(sctx, mx - 10, my + mh * (1 - frac), 28, mh * frac, 10); sctx.fill();
    sctx.fillStyle = INK; sctx.font = '800 17px system-ui, sans-serif';
    sctx.fillText(L.round(s.levelDb, 0) + ' dB', mx + 4, my + mh + 38);
    sctx.font = '700 13px system-ui, sans-serif'; sctx.fillStyle = '#6f5d4c';
    sctx.fillText('at your ear', mx + 4, my + mh + 58);
    sctx.fillStyle = 'rgba(43,33,24,.9)'; roundRect(sctx, 352, 28, 440, 44, 12); sctx.fill();
    sctx.fillStyle = CREAM; sctx.font = '700 17px system-ui, sans-serif';
    sctx.fillText('λ = v/f = 343/' + s.frequency + ' = ' + L.round(s.wavelength, 2) + ' m', 572, 56);
  }
  var soundLoop = makeLoop(drawSound);
  function startSoundLoop() { soundLoop.start(); } function stopSoundLoop() { soundLoop.stop(); }
  ['pitch', 'loudness', 'distance'].forEach(function (id) { $(id).addEventListener('input', refreshSound); });
  $('toneBtn').addEventListener('click', function () {
    var s = soundParams();
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.frequency.value = s.frequency; osc.type = 'sine';
      var vol = Math.min(0.12, Math.pow(10, (s.levelDb - 100) / 20) * 0.12);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.4);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + 1.45);
      $('soundBadge').textContent = 'Playing ' + s.frequency + ' Hz, kept quiet for your ears';
    } catch (e) { $('soundBadge').textContent = 'Audio not available in this browser'; }
  });

  /* ================= FLUIDS ================= */
  var fc = $('fluidCanvas'), fctx = fc.getContext('2d');
  var fluidT = 0, fluidLast = 0, dropStart = null;
  function fluidParams() {
    return L.fluids(+$('fluidDensity').value, +$('depth').value, +$('objectDensity').value, +$('objectVolume').value);
  }
  function refreshFluids() {
    var f = fluidParams();
    $('fluidDensityOut').textContent = f.fluidDensity + ' kg/m³';
    $('depthOut').textContent = L.round(f.depthM, 1) + ' m';
    $('objectDensityOut').textContent = f.objectDensity + ' kg/m³';
    $('objectVolumeOut').textContent = f.objectVolumeLitres + ' L';
    $('statFluidPressure').textContent = L.round(f.pressureKPa, 1) + ' kPa';
    $('statBuoyancy').textContent = L.round(f.buoyancyN, 1) + ' N';
    $('statFluidWeight').textContent = L.round(f.weightN, 1) + ' N';
    $('statFloat').textContent = f.floats ? 'Floats ' + Math.round(f.submergedFraction * 100) + '% under' : 'Sinks';
    $('fluidExplain').textContent = L.explainFluids(f);
    $('fluidsBadge').textContent = f.floats ? 'It floats' : 'It sinks';
    if (!fluidLoop.running()) drawFluids(performance.now());
  }
  function drawFluids(now) {
    var W = fc.width, H = fc.height, f = fluidParams();
    var dt = Math.min(0.05, (now - fluidLast) / 1000 || 0); fluidLast = now; fluidT += dt;
    bgGrad(fctx, W, H, '#e7f2ea', '#fff3da');
    var tankX = 190, tankW = 520, tankTop = 86, tankBot = 478, surface = 168;
    // tank glass + fluid (colour deepens with density)
    var deep = L.clamp((f.fluidDensity - 600) / 800, 0, 1);
    fctx.fillStyle = 'rgba(23,126,112,' + (0.22 + deep * 0.4) + ')';
    fctx.fillRect(tankX, surface, tankW, tankBot - surface);
    // surface waves
    fctx.strokeStyle = TEAL; fctx.lineWidth = 5; fctx.beginPath();
    for (var x = tankX; x <= tankX + tankW; x += 6) {
      var y = surface + Math.sin(x / 34 + fluidT * 2.4) * 4;
      if (x === tankX) fctx.moveTo(x, y); else fctx.lineTo(x, y);
    }
    fctx.stroke();
    // depth ruler + pressure shading bands
    fctx.font = '700 14px system-ui, sans-serif'; fctx.textAlign = 'right';
    for (var d = 0; d <= 30; d += 5) {
      var ry = surface + d / 30 * (tankBot - surface - 12);
      fctx.fillStyle = '#6f5d4c'; fctx.fillText(d + ' m', tankX - 14, ry + 5);
      fctx.strokeStyle = 'rgba(23,126,112,.25)'; fctx.lineWidth = 1.5;
      fctx.beginPath(); fctx.moveTo(tankX, ry); fctx.lineTo(tankX + tankW, ry); fctx.stroke();
    }
    // depth marker
    var depthY = surface + f.depthM / 30 * (tankBot - surface - 12);
    fctx.strokeStyle = TERRA; fctx.lineWidth = 3.5; fctx.setLineDash([7, 6]);
    fctx.beginPath(); fctx.moveTo(tankX, depthY); fctx.lineTo(tankX + tankW, depthY); fctx.stroke();
    fctx.setLineDash([]);
    fctx.fillStyle = TERRA; fctx.font = '800 15px system-ui, sans-serif'; fctx.textAlign = 'left';
    fctx.fillText('depth ' + L.round(f.depthM, 1) + ' m: +' + L.round(f.pressureKPa, 1) + ' kPa', tankX + 12, depthY - 10);
    // bubbles rising (more pressure, smaller bubbles feel)
    fctx.fillStyle = 'rgba(255,253,247,.75)';
    for (var b = 0; b < 26; b++) {
      var bx = tankX + 24 + (b * 173) % (tankW - 48);
      var by = tankBot - ((fluidT * (26 + b % 5 * 9) + b * 61) % (tankBot - surface - 20));
      fctx.beginPath(); fctx.arc(bx, by, 3 + (b % 4), 0, 7); fctx.fill();
    }
    // object block: size by volume, resting position by float/sink
    var size = 54 + Math.cbrt(f.objectVolumeLitres) * 26;
    var bob = Math.sin(fluidT * 1.8) * 4;
    var targetY = f.floats ? surface - size * (1 - f.submergedFraction) + bob : tankBot - size;
    var objY = targetY;
    if (dropStart) {
      var el = (now - dropStart) / 1000;
      var k = Math.min(1, el / 1.1);
      var ease = 1 - Math.pow(1 - k, 3);
      objY = (surface - size - 46) + (targetY - (surface - size - 46)) * ease;
      if (el > 1.6) dropStart = null;
    }
    var objX = tankX + tankW / 2 - size / 2;
    fctx.fillStyle = f.objectDensity < 700 ? '#d98e4a' : f.objectDensity < 1200 ? AMBER : '#8a7458';
    roundRect(fctx, objX, objY, size, size, 12); fctx.fill();
    fctx.lineWidth = 4; fctx.strokeStyle = INK; roundRect(fctx, objX, objY, size, size, 12); fctx.stroke();
    fctx.strokeStyle = 'rgba(43,33,24,.35)'; fctx.lineWidth = 3;
    fctx.beginPath(); fctx.moveTo(objX + 8, objY + size * 0.35); fctx.lineTo(objX + size - 8, objY + size * 0.35); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(objX + 8, objY + size * 0.68); fctx.lineTo(objX + size - 8, objY + size * 0.68); fctx.stroke();
    fctx.fillStyle = INK; fctx.font = '800 15px system-ui, sans-serif'; fctx.textAlign = 'center';
    fctx.fillText(f.objectDensity + ' kg/m³', objX + size / 2, objY + size / 2 + 5);
    // force arrows
    var bLen = L.clamp(f.buoyancyN * 0.55, 18, 150), wLen = L.clamp(f.weightN * 0.55, 18, 150);
    arrow(fctx, objX - 34, objY + size / 2 + bLen / 2, objX - 34, objY + size / 2 - bLen / 2, TEAL, 8);
    arrow(fctx, objX + size + 34, objY + size / 2 - wLen / 2, objX + size + 34, objY + size / 2 + wLen / 2, TERRA, 8);
    fctx.font = '800 15px system-ui, sans-serif';
    fctx.fillStyle = TEAL; fctx.fillText('buoyancy', objX - 34, objY + size / 2 - bLen / 2 - 14);
    fctx.fillText(L.round(f.buoyancyN, 0) + ' N', objX - 34, objY + size / 2 + bLen / 2 + 24);
    fctx.fillStyle = TERRA; fctx.fillText('weight', objX + size + 34, objY + size / 2 - wLen / 2 - 14);
    fctx.fillText(L.round(f.weightN, 0) + ' N', objX + size + 34, objY + size / 2 + wLen / 2 + 24);
    // tank outline
    fctx.strokeStyle = INK; fctx.lineWidth = 6; fctx.lineJoin = 'round';
    fctx.beginPath(); fctx.moveTo(tankX, tankTop); fctx.lineTo(tankX, tankBot);
    fctx.lineTo(tankX + tankW, tankBot); fctx.lineTo(tankX + tankW, tankTop); fctx.stroke();
    // side readout
    fctx.fillStyle = '#fffdf7'; roundRect(fctx, 748, 120, 184, 210, 16); fctx.fill();
    fctx.lineWidth = 3; fctx.strokeStyle = INK; roundRect(fctx, 748, 120, 184, 210, 16); fctx.stroke();
    fctx.fillStyle = INK; fctx.font = '800 16px system-ui, sans-serif';
    fctx.fillText(f.floats ? 'FLOATS' : 'SINKS', 840, 158);
    fctx.font = '700 14px system-ui, sans-serif'; fctx.fillStyle = '#6f5d4c';
    fctx.fillText('fluid ' + f.fluidDensity + ' kg/m³', 840, 192);
    fctx.fillText('object ' + f.objectDensity + ' kg/m³', 840, 220);
    fctx.fillText(f.floats ? Math.round(f.submergedFraction * 100) + '% submerged' : 'fully under, still sinking', 840, 248);
    fctx.fillText('P = ρgh', 840, 292);
    fctx.fillStyle = 'rgba(15,95,84,.94)'; roundRect(fctx, 462, 28, 470, 44, 12); fctx.fill();
    fctx.fillStyle = '#eafff8'; fctx.font = '700 16px system-ui, sans-serif';
    fctx.fillText('Buoyancy = ρVg = ' + L.round(f.buoyancyN, 1) + ' N   Weight = ' + L.round(f.weightN, 1) + ' N', 697, 56);
  }
  var fluidLoop = makeLoop(drawFluids);
  function startFluidLoop() { fluidLoop.start(); } function stopFluidLoop() { fluidLoop.stop(); }
  ['fluidDensity', 'depth', 'objectDensity', 'objectVolume'].forEach(function (id) {
    $(id).addEventListener('input', refreshFluids);
  });
  $('dropBtn').addEventListener('click', function () { dropStart = performance.now(); });

  /* ================= RELATIVITY ================= */
  var rc = $('relCanvas'), rctx = rc.getContext('2d');
  var relT = 0, relLast = 0, raceStart = null;
  function relParams() {
    return L.relativity(+$('beta').value / 100, +$('tripYears').value, +$('shipLength').value, 1);
  }
  function drawClock(ctx, x, y, r, years, label, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#fffdf7'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2;
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
      ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5)); ctx.stroke();
    }
    var hand = -Math.PI / 2 + (years % 12) / 12 * Math.PI * 2;
    arrow(ctx, x, y, x + Math.cos(hand) * (r - 20), y + Math.sin(hand) * (r - 20), color, 6);
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = INK; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + r + 26);
    ctx.fillStyle = color; ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(L.round(years, 1) + ' years', x, y + r + 52);
  }
  function refreshRelativity() {
    var r = relParams();
    $('betaOut').textContent = Math.round(r.beta * 100) + '% of c';
    $('tripYearsOut').textContent = r.properYears + ' years';
    $('shipLengthOut').textContent = r.restLengthM + ' m';
    $('statGamma').textContent = L.round(r.gamma, 2);
    $('statEarthYears').textContent = L.round(r.earthYears, 1) + ' years';
    $('statContracted').textContent = L.round(r.contractedLengthM, 1) + ' m';
    $('statRelSpeed').textContent = L.round(r.speed / 1000).toLocaleString('en-GB') + ' km/s';
    $('relExplain').textContent = L.explainRelativity(r);
    $('relativityBadge').textContent = 'γ = ' + L.round(r.gamma, 2) + ' at ' + Math.round(r.beta * 100) + '% of light speed';
    if (!relLoop.running()) drawRelativity(performance.now());
  }
  function drawRelativity(now) {
    var W = rc.width, H = rc.height, r = relParams();
    var dt = Math.min(0.05, (now - relLast) / 1000 || 0); relLast = now; relT += dt;
    bgGrad(rctx, W, H, '#3a2a1c', '#6b4423');
    // stars streaking by, faster with beta
    for (var i = 0; i < 90; i++) {
      var speed = 30 + r.beta * 900;
      var sx = W - ((i * 173 + relT * speed * (0.4 + (i % 5) / 6)) % (W + 160));
      var sy = 30 + (i * 97) % 430;
      var len = 4 + r.beta * 90 * (0.4 + (i % 4) / 5);
      rctx.strokeStyle = 'rgba(255,233,184,' + (0.35 + (i % 4) * 0.16) + ')';
      rctx.lineWidth = 2.4; rctx.lineCap = 'round';
      rctx.beginPath(); rctx.moveTo(sx, sy); rctx.lineTo(sx + len, sy); rctx.stroke();
    }
    // Earth left
    rctx.beginPath(); rctx.arc(96, 150, 54, 0, 7); rctx.fillStyle = TEAL; rctx.fill();
    rctx.lineWidth = 4; rctx.strokeStyle = CREAM; rctx.stroke();
    rctx.fillStyle = '#7fc46a';
    rctx.beginPath(); rctx.ellipse(78, 132, 26, 16, 0.5, 0, 7); rctx.fill();
    rctx.beginPath(); rctx.ellipse(112, 172, 20, 13, -0.4, 0, 7); rctx.fill();
    rctx.fillStyle = CREAM; rctx.font = '800 16px system-ui, sans-serif'; rctx.textAlign = 'center';
    rctx.fillText('Earth', 96, 232);
    // ship: length contracted along motion
    var shipW = 90 + (r.contractedLengthM / 500) * 300;
    var shipX = 480, shipY = 218;
    if (raceStart) {
      var el = (now - raceStart) / 1000;
      shipX = 250 + Math.min(1, el / 2.6) * 470;
      if (el > 3.6) raceStart = null;
    }
    // engine flame
    var flame = 26 + r.beta * 130 + Math.sin(relT * 22) * 8;
    rctx.beginPath();
    rctx.moveTo(shipX - shipW / 2, shipY - 20);
    rctx.lineTo(shipX - shipW / 2 - flame, shipY);
    rctx.lineTo(shipX - shipW / 2, shipY + 20); rctx.closePath();
    rctx.fillStyle = AMBER; rctx.fill();
    rctx.beginPath();
    rctx.moveTo(shipX - shipW / 2, shipY - 11);
    rctx.lineTo(shipX - shipW / 2 - flame * 0.55, shipY);
    rctx.lineTo(shipX - shipW / 2, shipY + 11); rctx.closePath();
    rctx.fillStyle = TERRA; rctx.fill();
    // hull
    rctx.fillStyle = '#fff3da';
    rctx.beginPath();
    rctx.moveTo(shipX - shipW / 2, shipY - 34);
    rctx.quadraticCurveTo(shipX + shipW / 2, shipY - 40, shipX + shipW / 2 + 44, shipY);
    rctx.quadraticCurveTo(shipX + shipW / 2, shipY + 40, shipX - shipW / 2, shipY + 34);
    rctx.closePath(); rctx.fill();
    rctx.lineWidth = 4; rctx.strokeStyle = INK; rctx.stroke();
    // fins + windows
    rctx.fillStyle = TERRA;
    rctx.beginPath(); rctx.moveTo(shipX - shipW / 2 + 6, shipY - 30);
    rctx.lineTo(shipX - shipW / 2 - 22, shipY - 66); rctx.lineTo(shipX - shipW / 2 + 52, shipY - 34);
    rctx.closePath(); rctx.fill(); rctx.stroke();
    rctx.beginPath(); rctx.moveTo(shipX - shipW / 2 + 6, shipY + 30);
    rctx.lineTo(shipX - shipW / 2 - 22, shipY + 66); rctx.lineTo(shipX - shipW / 2 + 52, shipY + 34);
    rctx.closePath(); rctx.fill(); rctx.stroke();
    for (var wnd = 0; wnd < 4; wnd++) {
      var wx = shipX - shipW / 4 + wnd * shipW / 5.2;
      rctx.beginPath(); rctx.arc(wx, shipY - 4, 11, 0, 7); rctx.fillStyle = TEAL; rctx.fill();
      rctx.lineWidth = 3; rctx.strokeStyle = INK; rctx.stroke();
    }
    rctx.fillStyle = CREAM; rctx.font = '800 15px system-ui, sans-serif';
    rctx.fillText('ship measures ' + L.round(r.contractedLengthM, 1) + ' m (was ' + r.restLengthM + ' m)',
      shipX, shipY + 92);
    // clocks
    drawClock(rctx, 250, 420, 56, r.earthYears, 'Clock at home', TERRA);
    drawClock(rctx, 700, 420, 56, r.properYears, 'Traveller clock', TEAL);
    rctx.fillStyle = CREAM; rctx.font = '800 19px system-ui, sans-serif';
    rctx.fillText('Traveller ages ' + L.round(r.properYears, 1) + ' years. Home ages ' +
      L.round(r.earthYears, 1) + '.', 480, 348);
    rctx.fillStyle = 'rgba(255,246,233,.92)'; roundRect(rctx, 288, 28, 384, 44, 12); rctx.fill();
    rctx.fillStyle = INK; rctx.font = '700 17px system-ui, sans-serif';
    rctx.fillText('v = ' + Math.round(r.beta * 100) + '% of c    γ = ' + L.round(r.gamma, 2), 480, 56);
  }
  var relLoop = makeLoop(drawRelativity);
  function startRelLoop() { relLoop.start(); } function stopRelLoop() { relLoop.stop(); }
  ['beta', 'tripYears', 'shipLength'].forEach(function (id) { $(id).addEventListener('input', refreshRelativity); });
  $('raceBtn').addEventListener('click', function () { raceStart = performance.now(); });

  /* ================= QUANTUM ================= */
  var qc = $('quantCanvas'), qctx = qc.getContext('2d');
  var quantT = 0, quantLast = 0, photonStart = null;
  function quantParams() {
    return L.quantum(+$('wavelength').value, +$('workFunction').value, +$('intensity').value);
  }
  function photonColor(nm) {
    if (nm < 400) return '#8b5cf6';
    if (nm < 450) return '#5b6ee1';
    if (nm < 495) return '#2e9e8f';
    if (nm < 570) return '#58a83c';
    if (nm < 590) return '#e3b505';
    if (nm < 620) return '#e07b24';
    if (nm <= 700) return '#d63a2a';
    return '#9c4a2f';
  }
  function refreshQuantum() {
    var q = quantParams();
    $('wavelengthOut').textContent = q.wavelengthNm + ' nm';
    $('workFunctionOut').textContent = L.round(q.workFunctionEv, 1) + ' eV';
    $('intensityOut').textContent = q.intensity + '%';
    $('statPhoton').textContent = L.round(q.energyEv, 2) + ' eV';
    $('statElectron').textContent = q.emits ? L.round(q.maxKineticEv, 2) + ' eV' : 'none escape';
    $('statEmission').textContent = q.emits ? q.electronsPerSecond.toLocaleString('en-GB') : '0';
    $('statRegion').textContent = q.region;
    $('quantExplain').textContent = L.explainQuantum(q);
    $('quantumBadge').textContent = q.emits
      ? 'Electrons escaping, fastest at ' + L.round(q.maxKineticEv, 2) + ' eV'
      : 'Too weak: no electrons, however bright';
    if (!quantLoop.running()) drawQuantum(performance.now());
  }
  function drawQuantum(now) {
    var W = qc.width, H = qc.height, q = quantParams();
    var dt = Math.min(0.05, (now - quantLast) / 1000 || 0); quantLast = now; quantT += dt;
    bgGrad(qctx, W, H, '#3a2a1c', '#5c3d22');
    var color = photonColor(q.wavelengthNm);
    var plateX = 620, plateTop = 110, plateBot = 440;
    var burst = photonStart ? Math.min(1, (now - photonStart) / 900) : 0;
    if (photonStart && now - photonStart > 1600) photonStart = null;
    // incoming photon wave packets
    var count = Math.round(2 + q.intensity / 100 * 9);
    var wiggle = L.clamp(9000 / q.wavelengthNm, 8, 42); // shorter wavelength, tighter wave
    for (var i = 0; i < count; i++) {
      var laneY = 140 + i * (280 / Math.max(1, count - 1 || 1));
      var prog = ((quantT * 0.55 + i * 0.37) % 1);
      var headX = 60 + prog * (plateX - 130);
      qctx.strokeStyle = color; qctx.lineWidth = 4; qctx.lineCap = 'round';
      qctx.beginPath();
      for (var x = 0; x <= 74; x += 4) {
        var px = headX - x, py = laneY + Math.sin(x / 74 * Math.PI * 2 * (wiggle / 12)) * 9;
        if (x === 0) qctx.moveTo(px, py); else qctx.lineTo(px, py);
      }
      qctx.stroke();
      qctx.beginPath(); qctx.arc(headX + 8, laneY, 7, 0, 7); qctx.fillStyle = color; qctx.fill();
      qctx.lineWidth = 2; qctx.strokeStyle = CREAM; qctx.stroke();
    }
    qctx.fillStyle = CREAM; qctx.font = '800 16px system-ui, sans-serif'; qctx.textAlign = 'center';
    qctx.fillText('photons, ' + q.wavelengthNm + ' nm (' + q.region + ')', 270, 92);
    qctx.font = '700 14px system-ui, sans-serif';
    qctx.fillText('each carries ' + L.round(q.energyEv, 2) + ' eV', 270, 116);
    // metal plate
    var plateGrad = qctx.createLinearGradient(plateX, 0, plateX + 54, 0);
    plateGrad.addColorStop(0, '#c9a86a'); plateGrad.addColorStop(0.5, '#e8cf9a'); plateGrad.addColorStop(1, '#a9854e');
    qctx.fillStyle = plateGrad; roundRect(qctx, plateX, plateTop, 54, plateBot - plateTop, 10); qctx.fill();
    qctx.lineWidth = 4; qctx.strokeStyle = INK; roundRect(qctx, plateX, plateTop, 54, plateBot - plateTop, 10); qctx.stroke();
    qctx.save(); qctx.translate(plateX + 27, (plateTop + plateBot) / 2); qctx.rotate(-Math.PI / 2);
    qctx.fillStyle = INK; qctx.font = '800 17px system-ui, sans-serif';
    qctx.fillText('METAL · work function ' + L.round(q.workFunctionEv, 1) + ' eV', 0, 6); qctx.restore();
    // electrons in plate / escaping
    for (var e = 0; e < 16; e++) {
      var ey = 136 + (e * 53) % 282;
      if (q.emits) {
        var eprog = ((quantT * (0.35 + q.maxKineticEv * 0.22) + e * 0.29) % 1);
        var ex = plateX + 62 + eprog * 230;
        var eyy = ey - eprog * 60 + Math.sin(quantT * 6 + e) * 5;
        qctx.strokeStyle = 'rgba(127,196,106,.5)'; qctx.lineWidth = 2.5;
        qctx.beginPath(); qctx.moveTo(ex - 26, eyy + 8); qctx.lineTo(ex, eyy); qctx.stroke();
        qctx.beginPath(); qctx.arc(ex, eyy, 8, 0, 7); qctx.fillStyle = '#7fc46a'; qctx.fill();
        qctx.lineWidth = 2.5; qctx.strokeStyle = INK; qctx.stroke();
        qctx.fillStyle = INK; qctx.font = '800 11px system-ui, sans-serif';
        qctx.fillText('e−', ex, eyy + 4);
      } else {
        var jx = plateX + 27 + Math.sin(quantT * 9 + e * 2.1) * 5;
        qctx.beginPath(); qctx.arc(jx, ey, 7, 0, 7); qctx.fillStyle = '#7fc46a'; qctx.fill();
        qctx.lineWidth = 2; qctx.strokeStyle = INK; qctx.stroke();
      }
    }
    qctx.fillStyle = CREAM; qctx.font = '800 16px system-ui, sans-serif';
    qctx.fillText(q.emits ? 'electrons escape' : 'electrons stay trapped', 800, 92);
    if (!q.emits) {
      qctx.font = '700 14px system-ui, sans-serif';
      qctx.fillText('need wavelength under ' + Math.round(q.thresholdNm) + ' nm', 800, 116);
    }
    // energy bars
    var barX = 120, barY = 472, barW = 700, scale = barW / 6;
    qctx.fillStyle = 'rgba(255,246,233,.16)'; roundRect(qctx, barX, barY, barW, 20, 10); qctx.fill();
    qctx.fillStyle = color; roundRect(qctx, barX, barY, Math.min(barW, q.energyEv * scale), 20, 10); qctx.fill();
    var threshX = barX + q.workFunctionEv * scale;
    qctx.strokeStyle = CREAM; qctx.lineWidth = 4;
    qctx.beginPath(); qctx.moveTo(threshX, barY - 12); qctx.lineTo(threshX, barY + 32); qctx.stroke();
    qctx.fillStyle = CREAM; qctx.font = '800 14px system-ui, sans-serif'; qctx.textAlign = 'left';
    qctx.fillText('photon ' + L.round(q.energyEv, 2) + ' eV', barX, barY - 16);
    qctx.textAlign = 'center';
    qctx.fillText('escape cost ' + L.round(q.workFunctionEv, 1) + ' eV', threshX, barY + 52);
    if (burst > 0 && q.emits) {
      qctx.strokeStyle = 'rgba(255,233,184,' + (1 - burst) + ')'; qctx.lineWidth = 5;
      qctx.beginPath(); qctx.arc(plateX + 27, 275, 40 + burst * 150, 0, 7); qctx.stroke();
    }
  }
  var quantLoop = makeLoop(drawQuantum);
  function startQuantLoop() { quantLoop.start(); } function stopQuantLoop() { quantLoop.stop(); }
  ['wavelength', 'workFunction', 'intensity'].forEach(function (id) {
    $(id).addEventListener('input', refreshQuantum);
  });
  $('photonBtn').addEventListener('click', function () { photonStart = performance.now(); });

  /* ================= presets ================= */
  var PRESETS = {
    'mech-ice': function () { $('friction').value = 0.05; refreshMechanics(); },
    'mech-wood': function () { $('friction').value = 0.35; refreshMechanics(); },
    'mech-sand': function () { $('friction').value = 0.85; refreshMechanics(); },
    'mag-weak': function () { $('coilCurrent').value = 0.8; $('turns').value = 80; refreshMagnetism(); },
    'mag-strong': function () { $('coilCurrent').value = 8; $('turns').value = 900; refreshMagnetism(); },
    'mag-off': function () { $('coilCurrent').value = 0; refreshMagnetism(); },
    'sound-drum': function () { $('pitch').value = 90; $('loudness').value = 100; refreshSound(); },
    'sound-voice': function () { $('pitch').value = 220; $('loudness').value = 65; refreshSound(); },
    'sound-whistle': function () { $('pitch').value = 3200; $('loudness').value = 85; refreshSound(); },
    'fluid-wood': function () { $('objectDensity').value = 550; refreshFluids(); dropStart = performance.now(); },
    'fluid-ice': function () { $('objectDensity').value = 917; refreshFluids(); dropStart = performance.now(); },
    'fluid-rock': function () { $('objectDensity').value = 2700; refreshFluids(); dropStart = performance.now(); },
    'rel-car': function () { $('beta').value = 1; refreshRelativity(); },
    'rel-half': function () { $('beta').value = 50; refreshRelativity(); },
    'rel-near': function () { $('beta').value = 97; refreshRelativity(); raceStart = performance.now(); },
    'quant-sodium': function () { $('workFunction').value = 2.3; $('wavelength').value = 450; refreshQuantum(); },
    'quant-zinc': function () { $('workFunction').value = 4.3; $('wavelength').value = 300; refreshQuantum(); },
    'quant-red': function () { $('workFunction').value = 2.3; $('wavelength').value = 800; $('intensity').value = 100; refreshQuantum(); }
  };
  document.querySelectorAll('[data-preset]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var fn = PRESETS[chip.dataset.preset];
      if (fn) fn();
    });
  });

  refreshProjectile(); refreshCircuit(); refreshWave(); refreshLens(); refreshGas();
  refreshMechanics(); refreshMagnetism(); refreshSound(); refreshFluids();
  refreshRelativity(); refreshQuantum();
  // deep links: #circuit opens that bench in the Lab, #formulas opens Formulas
  var startHash = location.hash.replace('#', '');
  if (PANELS.indexOf(startHash) >= 0) { showTab(startHash); showView('lab', true); }
  else if (VIEWS.indexOf(startHash) >= 0) { showTab('projectile'); showView(startHash, true); }
  else { showTab('projectile'); showView('home', true); }
})();
