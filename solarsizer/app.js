// SolarSizer NG app wiring. Maths lives in logic.js (tested).
(function () {
  'use strict';
  var S = window.SolarSizer;
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    selection: { tv: 1, fan: 1 },
    overrides: {},       // id -> { watts, hours } entered by the user
    custom: [],          // gadgets the user added themselves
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
    try {
      var copy = Object.assign({}, state); delete copy._last;
      localStorage.setItem('solarsizer', JSON.stringify(copy));
    } catch (e) {}
  }

  // ---- Gadget picker: quantity, watts each and hours a day are all
  // editable per gadget, because no two homes have the same TV or fan.
  var appsBox = $('apps');
  var cardEls = {};

  function iconSvg(id) {
    var paths = {
      tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 21h6"/>',
      fan: '<circle cx="12" cy="12" r="1.6"/><path d="M12 10V4a2 2 0 0 1 4 2c0 2-2 4-4 4zM14 12h6a2 2 0 0 1-2 4c-2 0-4-2-4-4zM12 14v6a2 2 0 0 1-4-2c0-2 2-4 4-4zM10 12H4a2 2 0 0 1 2-4c2 0 4 2 4 4zM12 21v-3"/>',
      lights: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3 11c-.7.5-1 1-1 2h-4c0-1-.3-1.5-1-2a6 6 0 0 1 3-11z"/>',
      laptop: '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M3 19h18"/>',
      fridge: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 7v1M9 13v2"/>',
      freezer: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M4 11h16M9 15h6"/>',
      washer: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 7h.01M11 7h5"/>',
      blender: '<path d="M7 3h10l-2 11H9L7 3zM9 14h6v4H9zM8 21h8"/>',
      pump: '<path d="M12 3c4 5 6 8 6 11a6 6 0 1 1-12 0c0-3 2-6 6-11z"/>',
      ac: '<rect x="3" y="5" width="18" height="7" rx="2"/><path d="M7 16c0 2-1 2-1 4M12 16v5M17 16c0 2 1 2 1 4"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      (paths[id] || '<path d="M9 3v6M15 3v6M7 9h10v3a5 5 0 0 1-10 0V9zM12 17v4"/>') + '</svg>';
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function figures(def) {
    var ov = state.overrides[def.id] || {};
    return {
      watts: ov.watts != null ? ov.watts : def.watts,
      hours: ov.hours != null ? ov.hours : def.hours
    };
  }
  function setFigure(id, key, value) {
    var def = S.allDefinitions(state.custom).filter(function (d) { return d.id === id; })[0];
    if (!def) return;
    var clean = key === 'watts'
      ? S.clamp(Math.round(+value) || def.watts, 1, 10000)
      : S.clamp(Math.round((+value || 0) * 2) / 2, 0, 24);
    state.overrides[id] = state.overrides[id] || {};
    state.overrides[id][key] = clean;
    // Editing watts or hours on a gadget you have none of means you want it.
    if (!state.selection[id]) state.selection[id] = 1;
    state.mode = 'custom';
    render();
  }
  function setQty(id, qty) {
    qty = S.clamp(Math.round(qty), 0, 20);
    if (qty) state.selection[id] = qty; else delete state.selection[id];
    state.mode = 'custom';
    render();
  }

  function buildCards() {
    appsBox.innerHTML = '';
    cardEls = {};
    S.allDefinitions(state.custom).forEach(function (a) {
      var div = document.createElement('article');
      div.className = 'gadget';
      div.id = 'app-' + a.id;
      div.innerHTML =
        '<div class="app-top">' +
          '<span class="ic" aria-hidden="true">' + iconSvg(a.id) + '</span>' +
          '<span class="app-name"><b>' + esc(a.name) + '</b>' +
          '<span class="typical">Typical ' + a.watts + 'W · ' + esc(a.range || '') +
          (a.custom ? ' · added by you' : '') + '</span></span>' +
          '<span class="editedtag" hidden>Your figures</span>' +
        '</div>' +
        '<div class="app-fields">' +
          '<div class="field qtyfield"><span>How many</span>' +
            '<span class="qty"><button type="button" data-act="minus" aria-label="Remove one ' + esc(a.name) + '">−</button>' +
            '<span class="n">0</span>' +
            '<button type="button" class="plus" data-act="plus" aria-label="Add one ' + esc(a.name) + '">+</button></span></div>' +
          '<label class="field"><span>Watts each</span>' +
            '<span class="numwrap"><input class="watts-in" type="number" min="1" max="10000" step="1" inputmode="numeric" aria-label="Watts each for ' + esc(a.name) + '"><i>W</i></span></label>' +
          '<label class="field"><span>Hours a day</span>' +
            '<span class="numwrap"><input class="hours-in" type="number" min="0" max="24" step="0.5" inputmode="decimal" aria-label="Hours a day for ' + esc(a.name) + '"><i>hrs</i></span></label>' +
        '</div>' +
        '<div class="app-foot"><span class="linetotal"></span>' +
          (a.custom
            ? '<button type="button" class="minibtn danger" data-act="remove">Remove gadget</button>'
            : '<button type="button" class="minibtn" data-act="reset" hidden>Back to typical</button>') +
        '</div>';
      div.querySelector('[data-act="minus"]').onclick = function () { setQty(a.id, (state.selection[a.id] || 0) - 1); };
      div.querySelector('[data-act="plus"]').onclick = function () { setQty(a.id, (state.selection[a.id] || 0) + 1); };
      var wIn = div.querySelector('.watts-in'), hIn = div.querySelector('.hours-in');
      wIn.addEventListener('input', function () { if (wIn.value !== '') setFigure(a.id, 'watts', wIn.value); });
      hIn.addEventListener('input', function () { if (hIn.value !== '') setFigure(a.id, 'hours', hIn.value); });
      wIn.addEventListener('change', function () { render(); });
      hIn.addEventListener('change', function () { render(); });
      var reset = div.querySelector('[data-act="reset"]');
      if (reset) reset.onclick = function () { delete state.overrides[a.id]; render(); };
      var remove = div.querySelector('[data-act="remove"]');
      if (remove) remove.onclick = function () {
        state.custom = state.custom.filter(function (c) { return c.id !== a.id; });
        delete state.selection[a.id]; delete state.overrides[a.id];
        buildCards(); render();
      };
      appsBox.appendChild(div);
      cardEls[a.id] = div;
    });
  }
  buildCards();

  var modeBtns = document.querySelectorAll('#modes button');
  modeBtns.forEach(function (b) {
    b.onclick = function () {
      state.mode = b.dataset.mode;
      // Presets set quantities only. The user's own watts and hours stay.
      state.selection = Object.assign({}, S.MODES[state.mode]);
      render();
    };
  });

  $('resetFigures').onclick = function () {
    state.overrides = {};
    render();
  };

  $('addGadget').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('customName').value.trim();
    var watts = Math.round(+$('customWatts').value);
    var qty = S.clamp(Math.round(+$('customQty').value) || 1, 1, 20);
    var hours = S.clamp(Math.round((+$('customHours').value || 0) * 2) / 2, 0, 24);
    if (!name || !watts) {
      $('customMsg').textContent = 'Please give the gadget a name and its watts, for example Microwave and 1200.';
      return;
    }
    var id = 'custom-' + Date.now().toString(36);
    state.custom.push({ id: id, name: name, icon: 'plug', watts: S.clamp(watts, 1, 10000), hours: hours, motor: $('customMotor').checked });
    state.selection[id] = qty;
    state.mode = 'custom';
    $('customName').value = ''; $('customWatts').value = '';
    $('customQty').value = 1; $('customHours').value = 1; $('customMotor').checked = false;
    $('customMsg').textContent = name + ' added at ' + watts + 'W each. It is in your load now.';
    buildCards(); render();
    var card = cardEls[id];
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      selection: state.selection, overrides: state.overrides, custom: state.custom,
      sunHours: region.sunHours,
      backupHours: state.backup, nepaHours: state.nepa
    });
    var hours = S.runtimeHours(r.loadW, state.batteryTest, state.charge);
    var save = S.savings({
      genHoursPerDay: state.genHours, fuelPricePerLitre: state.fuelPrice, costMid: r.costMid
    });

    // Picker state. Never rewrite an input the user is typing in.
    S.allDefinitions(state.custom).forEach(function (a) {
      var div = cardEls[a.id];
      if (!div) return;
      var qty = state.selection[a.id] || 0;
      var fig = figures(a);
      var edited = fig.watts !== a.watts || fig.hours !== a.hours;
      div.classList.toggle('off', !qty);
      div.classList.toggle('edited', edited);
      div.querySelector('.n').textContent = qty;
      var wIn = div.querySelector('.watts-in'), hIn = div.querySelector('.hours-in');
      if (document.activeElement !== wIn) wIn.value = fig.watts;
      if (document.activeElement !== hIn) hIn.value = fig.hours;
      div.querySelector('.editedtag').hidden = !edited;
      var reset = div.querySelector('[data-act="reset"]');
      if (reset) reset.hidden = !edited;
      var totalW = qty * fig.watts;
      div.querySelector('.linetotal').textContent = qty
        ? qty + ' × ' + fig.watts + 'W = ' + totalW + 'W · ' +
          (totalW * fig.hours / 1000).toFixed(2) + ' kWh a day'
        : 'Not in your load. Tap + to add it.';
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
    $('loadLine').textContent = r.items.length
      ? r.items.map(function (it) {
          return it.name + ' ' + it.qty + ' × ' + it.unitWatts + 'W';
        }).join(', ') + ', at the watts you entered.'
      : 'Pick a gadget and enter its real watts to see your hours.';
    $('battLabel').textContent = state.batteryTest + ' kWh lithium';
    $('panelsLabel').textContent = r.panels ? r.panels + ' × 550W' : '—';
    $('inverterLabel').textContent = r.inverterKva ? r.inverterKva + ' kVA' : '—';
    $('dailyLabel').textContent = r.dailyKwh.toFixed(1) + ' kWh';
    $('costLabel').textContent = r.costMid
      ? S.formatNaira(r.costLow) + ' to ' + S.formatNaira(r.costHigh) : '—';

    var feasHtml = '<b>' + esc(r.verdict) + '</b>' +
      (r.loadW ? '<span>Panels make about ' + r.panelDailyKwh.toFixed(1) + ' kWh on a normal sunny day. The recommended battery gives about ' +
        r.batteryUsableKwh.toFixed(1) + ' kWh after losses.</span>' : '') +
      r.warnings.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('');
    $('feasible').innerHTML = feasHtml;
    $('planFeasible').innerHTML = feasHtml;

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
    $('railPanels').textContent = r.panels ? r.panels + (r.panels === 1 ? ' panel for your roof' : ' panels for your roof') : 'Sunlight in';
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
      return '<tr><td>' + esc(it.name) + (it.qty > 1 ? ' ×' + it.qty : '') + '</td>' +
        '<td class="r">' + it.unitWatts + 'W × ' + it.qty + ' = ' + it.watts + 'W</td><td class="r">' + it.hours + '</td>' +
        '<td class="r">' + (it.dailyWh / 1000).toFixed(2) + '</td>' +
        '<td><div class="bar"><i style="width:' + Math.round(it.dailyWh / maxDaily * 100) + '%"></i></div></td></tr>';
    }).join('') || '<tr><td colspan="5">Nothing picked yet. Tap plus on a gadget in the Size section.</td></tr>';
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
        return '- ' + it.name + ' x' + it.qty + ' at ' + it.unitWatts + 'W each = ' +
          it.watts + 'W, ' + it.hours + ' hours a day, about ' +
          (it.dailyWh / 1000).toFixed(2) + ' kWh a day';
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
