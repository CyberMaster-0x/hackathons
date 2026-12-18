// SolarSizer NG app wiring. Maths lives in logic.js (tested).
(function () {
  'use strict';
  var S = window.SolarSizer;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    selection: { tv: 1, fan: 1 },
    mode: 'custom',
    region: 'middle',
    charge: 82,
    backup: 8,
    nepa: 6,
    genHours: 5,
    fuelPrice: 950,
    batteryTest: 5,      // kWh used by the runtime tracker
    batteryTouched: false,
    shaded: {}           // panel index -> true
  };

  try {
    var saved = JSON.parse(localStorage.getItem('solarsizer') || 'null');
    if (saved && saved.selection) state = Object.assign(state, saved);
  } catch (e) { /* fresh start */ }

  function persist() {
    try { localStorage.setItem('solarsizer', JSON.stringify(state)); } catch (e) {}
  }

  // ---- Appliance picker ----
  var appsBox = $('apps');
  S.APPLIANCES.forEach(function (a) {
    var div = document.createElement('div');
    div.className = 'app';
    div.id = 'app-' + a.id;
    div.innerHTML =
      '<span class="ic">' + a.icon + '</span>' +
      '<span><b>' + a.name + '</b><span class="w">' + a.watts + 'W · about ' + a.hours + ' hrs a day</span></span>' +
      '<span class="qty"><button aria-label="Remove one ' + a.name + '">−</button>' +
      '<span class="n">0</span>' +
      '<button class="plus" aria-label="Add one ' + a.name + '">+</button></span>';
    var btns = div.querySelectorAll('button');
    btns[0].onclick = function () { setQty(a.id, (state.selection[a.id] || 0) - 1); };
    btns[1].onclick = function () { setQty(a.id, (state.selection[a.id] || 0) + 1); };
    appsBox.appendChild(div);
  });

  function setQty(id, qty) {
    qty = S.clamp(Math.round(qty), 0, 20);
    if (qty) state.selection[id] = qty; else delete state.selection[id];
    state.mode = 'custom';
    render();
  }

  var modeBtns = document.querySelectorAll('#modes button');
  modeBtns.forEach(function (b) {
    b.onclick = function () {
      state.mode = b.dataset.mode;
      state.selection = Object.assign({}, S.MODES[state.mode]);
      render();
    };
  });

  // ---- Battery size tester ----
  var battBox = $('battpick');
  S.BATTERY_SIZES_KWH.forEach(function (kwh) {
    var b = document.createElement('button');
    b.textContent = kwh + ' kWh';
    b.dataset.kwh = kwh;
    b.onclick = function () {
      state.batteryTest = kwh;
      state.batteryTouched = true;
      render();
    };
    battBox.appendChild(b);
  });

  // ---- Sliders and region ----
  function bindRange(id, key, fmt) {
    var el = $(id);
    el.value = state[key];
    el.oninput = function () { state[key] = +el.value; render(); };
    if (fmt) fmt();
  }
  bindRange('charge', 'charge');
  bindRange('backup', 'backup');
  bindRange('nepa', 'nepa');
  bindRange('genHours', 'genHours');
  bindRange('fuelPrice', 'fuelPrice');
  $('region').value = state.region;
  $('region').onchange = function () { state.region = this.value; render(); };

  // ---- Carousel ----
  var slides = [].slice.call(document.querySelectorAll('.slide'));
  var bars = [].slice.call(document.querySelectorAll('.bars i'));
  var rail = [].slice.call(document.querySelectorAll('#rail button'));
  var cur = 0, timer = null;
  function show(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
    rail.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
    bars.forEach(function (b, i) {
      b.classList.remove('on'); void b.offsetWidth;
      if (i === cur) b.classList.add('on');
    });
    clearInterval(timer);
    timer = setInterval(function () { show(cur + 1); }, 5000);
  }
  rail.forEach(function (b, i) { b.onclick = function () { show(i); }; });
  var params = new URLSearchParams(location.search);
  show(params.get('slide') !== null ? +params.get('slide') : 0);
  if (params.get('still')) clearInterval(timer);

  // ---- Sun curve path ----
  (function drawSun() {
    var pts = [];
    for (var h = 6.5; h <= 18.5; h += 0.25) {
      var x = 10 + (h - 6.5) / 12 * 580;
      var y = 166 - S.sunFraction(h) * 142;
      pts.push((pts.length ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1));
    }
    $('sunPath').setAttribute('d', pts.join(' ') + ' L590 166 L10 166 Z');
  })();

  function fmtHours(h) {
    if (!h) return '—';
    if (h >= 48) return Math.round(h) + '';
    return h.toFixed(1);
  }

  function render() {
    var region = S.REGIONS[state.region] || S.REGIONS.middle;
    var r = S.sizeSystem({
      selection: state.selection, sunHours: region.sunHours,
      backupHours: state.backup, nepaHours: state.nepa
    });
    var hours = S.runtimeHours(r.loadW, state.batteryTest, state.charge);
    var save = S.savings({
      genHoursPerDay: state.genHours, fuelPricePerLitre: state.fuelPrice, costMid: r.costMid
    });

    // Picker state
    S.APPLIANCES.forEach(function (a) {
      var div = $('app-' + a.id);
      var qty = state.selection[a.id] || 0;
      div.classList.toggle('off', !qty);
      div.querySelector('.n').textContent = qty;
    });
    modeBtns.forEach(function (b) { b.classList.toggle('on', b.dataset.mode === state.mode); });
    battBox.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('on', +b.dataset.kwh === state.batteryTest);
    });

    // Labels
    $('chargeVal').textContent = state.charge + '%';
    $('backupVal').textContent = state.backup + ' hours';
    $('nepaVal').textContent = state.nepa + ' hours';
    $('genVal').textContent = state.genHours + ' hours';
    $('fuelVal').textContent = S.formatNairaFull(state.fuelPrice);

    // Runtime panel
    $('hours').textContent = fmtHours(hours);
    $('meter').style.width = state.charge + '%';
    $('load').textContent = r.loadW + 'W';
    $('battLabel').textContent = state.batteryTest + ' kWh lithium';
    $('panelsLabel').textContent = r.panels ? r.panels + ' × 550W' : '—';
    $('inverterLabel').textContent = r.inverterKva ? r.inverterKva + ' kVA' : '—';
    $('dailyLabel').textContent = r.dailyKwh.toFixed(1) + ' kWh';
    $('costLabel').textContent = r.costMid
      ? S.formatNaira(r.costLow) + ' to ' + S.formatNaira(r.costHigh) : '—';

    // Carousel live values
    $('slideHours').textContent = fmtHours(hours);
    $('ringPct').textContent = state.charge + '%';
    $('ring').style.background =
      'conic-gradient(var(--lime) 0 ' + state.charge + '%, rgba(255,255,255,.22) ' + state.charge + '%)';
    $('slideRuntimeText').textContent = r.loadW
      ? 'At ' + state.charge + '% charge, your load of ' + r.loadW + 'W runs about ' +
        fmtHours(hours) + ' hours on a ' + state.batteryTest + ' kWh battery. Turn things off below and watch it rise.'
      : 'Pick what you power below, and watch the hours change at once.';
    $('slideInverter').textContent = r.inverterKva || '—';
    $('slideSaving').textContent = save.monthlySaving ? S.formatNaira(save.monthlySaving) : '₦0';
    $('railPanels').textContent = r.panels ? r.panels + ' panels for your roof' : 'Sunlight in';
    $('railHours').textContent = fmtHours(hours) + ' hours live';

    // Energy flow
    $('flowSun').textContent = region.sunHours + ' sun hours';
    $('flowPanels').textContent = r.panels + (r.panels === 1 ? ' panel' : ' panels');
    $('flowPeak').textContent = (r.panelWatts / 1000).toFixed(1) + ' kW peak';
    $('flowInverter').textContent = r.inverterKva + ' kVA';
    $('flowBattery').textContent = state.batteryTest + ' kWh · ' + state.charge + '%';
    $('flowLoad').textContent = r.loadW + 'W now';

    // Breakdown table
    var maxDaily = r.items.length ? r.items[0].dailyWh : 1;
    $('breakdown').innerHTML = r.items.map(function (it) {
      return '<tr><td>' + it.icon + ' ' + it.name + (it.qty > 1 ? ' ×' + it.qty : '') + '</td>' +
        '<td class="r">' + it.watts + 'W</td><td class="r">' + it.hours + '</td>' +
        '<td class="r">' + (it.dailyWh / 1000).toFixed(2) + '</td>' +
        '<td><div class="bar"><i style="width:' + Math.round(it.dailyWh / maxDaily * 100) + '%"></i></div></td></tr>';
    }).join('') || '<tr><td colspan="5">Nothing picked yet. Tap plus on an item above.</td></tr>';
    $('planSummary').innerHTML = r.loadW
      ? '<b>Your plan:</b> ' + r.panels + ' × 550W panels, ' + r.batteryKwh + ' kWh lithium battery, ' +
        r.inverterKva + ' kVA hybrid inverter. Daily need about ' + r.dailyKwh.toFixed(1) +
        ' kWh. Estimated cost ' + S.formatNairaFull(r.costLow) + ' to ' + S.formatNairaFull(r.costHigh) +
        ', including mounting, cables and labour.'
      : '';

    // Roof panel map
    var tiles = $('tiles');
    tiles.innerHTML = '';
    var shadedCount = 0;
    for (var i = 0; i < r.panels; i++) {
      (function (idx) {
        var t = document.createElement('button');
        var shaded = !!state.shaded[idx];
        if (shaded) shadedCount++;
        t.className = shaded ? 'warn' : 'good';
        t.setAttribute('aria-label', 'Panel ' + (idx + 1) + (shaded ? ', shaded' : ', strong'));
        t.onclick = function () {
          if (state.shaded[idx]) delete state.shaded[idx]; else state.shaded[idx] = true;
          render();
        };
        tiles.appendChild(t);
      })(i);
    }
    var lostKwh = shadedCount * S.PANEL_WATTS * region.sunHours * 0.78 * 0.6 / 1000;
    $('panelHealth').innerHTML = r.panels
      ? '<b>Panel health: ' + (r.panels - shadedCount) + ' of ' + r.panels + ' strong.</b> ' +
        (shadedCount
          ? 'Shade on ' + shadedCount + ' panel' + (shadedCount > 1 ? 's' : '') +
            ' costs about ' + lostKwh.toFixed(1) + ' kWh a day. Trim the branch or move the panel if you can.'
          : 'Tap a tile to see what afternoon shade would cost you.')
      : 'Pick your load above and your panel map appears here.';
    $('sunPeak').textContent = 'Midday peak ' + (r.panelWatts / 1000).toFixed(1) + ' kW';

    // Savings
    $('saveMonth').textContent = S.formatNairaFull(save.monthlySaving);
    $('saveYear').textContent = S.formatNairaFull(save.yearlySaving);
    $('payback').textContent = save.paybackMonths
      ? Math.round(save.paybackMonths) + ' months' : '—';

    state._last = { r: r, hours: hours, save: save, region: region };
    persist();
  }

  $('downloadPlan').onclick = function () {
    var last = state._last; if (!last) return;
    var r = last.r;
    var lines = [
      'SolarSizer NG — my solar plan',
      '=============================',
      '',
      'What I want to power:',
      r.items.map(function (it) {
        return '- ' + it.name + ' x' + it.qty + ' (' + it.watts + 'W, about ' +
          (it.dailyWh / 1000).toFixed(2) + ' kWh a day)';
      }).join('\n'),
      '',
      'Load right now: ' + r.loadW + 'W',
      'Daily need: about ' + r.dailyKwh.toFixed(1) + ' kWh',
      'Backup wanted: ' + state.backup + ' hours a day',
      'NEPA usually: ' + state.nepa + ' hours a day',
      'Region: ' + last.region.label + ' (' + last.region.sunHours + ' sun hours)',
      '',
      'Recommended system:',
      '- Panels: ' + r.panels + ' x 550W (' + (r.panelWatts / 1000).toFixed(1) + ' kW peak)',
      '- Battery: ' + r.batteryKwh + ' kWh lithium',
      '- Inverter: ' + r.inverterKva + ' kVA hybrid',
      '- Battery runtime on this load at full charge: about ' +
        fmtHours(S.runtimeHours(r.loadW, r.batteryKwh, 100)) + ' hours',
      '',
      'Estimated cost guide: ' + S.formatNairaFull(r.costLow) + ' to ' +
        S.formatNairaFull(r.costHigh) + ' including mounting, cables and labour.',
      'Generator saving at my figures: ' + S.formatNairaFull(last.save.monthlySaving) + ' a month.',
      '',
      'Guide figures from SolarSizer NG, not a seller quote. Please confirm',
      'cable sizes, protection and exact brands before installation.'
    ].join('\n');
    var blob = new Blob([lines], { type: 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'SolarSizer_My_Plan.txt';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };

  render();
})();

/* App section navigation */
(function(){
  var pages=[].slice.call(document.querySelectorAll('.page'));
  var btns=[].slice.call(document.querySelectorAll('[data-goto]'));
  function go(name, push){
    if(!pages.some(function(p){return p.dataset.page===name;})) name='home';
    pages.forEach(function(p){p.classList.toggle('on',p.dataset.page===name);});
    btns.forEach(function(b){b.classList.toggle('on',b.dataset.goto===name);});
    if(push!==false && location.hash!=='#'+name) history.pushState(null,'','#'+name);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  btns.forEach(function(b){b.addEventListener('click',function(){go(b.dataset.goto);});});
  window.addEventListener('hashchange',function(){go(location.hash.slice(1)||'home',false);});
  go(location.hash.slice(1)||'home',false);
  var h=document.getElementById('hours'), sh=document.getElementById('sideHours'), sl=document.getElementById('sideLoad'), ld=document.getElementById('load');
  if(h&&sh){new MutationObserver(function(){sh.textContent=h.textContent+' hours'; if(ld) sl.textContent='on '+ld.textContent+' load right now';}).observe(h,{childList:true,characterData:true,subtree:true});}
})();
