/* Solar calculator: Start -> Appliances -> Preferences -> Review -> Results, as in lib/calculator.dart.
   Each step has its own #hash so the browser Back button moves between steps; answers are kept in
   localStorage (ss.calc.v1) so the quote page and "Saved calculations" can reuse the latest result. */
(function () {
  const D = SS.D;
  const KEY = 'ss.calc.v1';
  const STEPS = ['', 'appliances', 'preferences', 'review', 'results'];
  const preset = (name) => D.appliances.find((a) => a.name === name);

  function freshState() {
    return {
      loads: D.defaultLoads.map((l) => Object.assign({}, preset(l.name), { quantity: l.quantity, hours: l.hours, nightShare: l.nightShare, essential: true })),
      region: 'Greater Accra',
      property: '3-bedroom house',
      systemType: 'Hybrid',
      chemistry: 'LiFePO4',
      sunHours: 5.2,
      backupHours: 8
    };
  }
  const state = Object.assign(freshState(), SS.load(KEY, {}));
  let filter = 'All';

  const intro = document.getElementById('step-intro');
  const body = document.getElementById('step-body');
  const steps = document.getElementById('steps');
  const title = document.querySelector('.topbar__title');

  function persist() {
    state.result = state.loads.length ? compute() : null;
    SS.save(KEY, state);
  }
  function compute() {
    return SolarEngine.calculate(state.loads, { sunHours: state.sunHours, backupHours: state.backupHours, chemistry: state.chemistry });
  }
  const dailyKwh = () => state.loads.reduce((s, x) => s + x.watts * x.quantity * x.hours, 0) / 1000;
  const fmt = (n, dp) => SS.trimNum(n, dp);

  function go(step) {
    if (location.hash.slice(1) === STEPS[step]) { render(); window.scrollTo(0, 0); }
    else location.hash = STEPS[step];
  }
  function currentStep() {
    const i = STEPS.indexOf(location.hash.slice(1));
    if (i < 0) return 0;
    if (i >= 3 && !state.loads.length) return 1;
    return i;
  }

  /* ---------- step views ---------- */
  function appliancesView() {
    const cats = ['All'].concat(Array.from(new Set(D.appliances.map((a) => a.category))));
    const shown = D.appliances.filter((a) => filter === 'All' || a.category === filter);
    const n = state.loads.length;
    return '<div class="step-head"><div><h2>Add your appliances</h2><p>Tap an item to add it to your energy profile.</p></div>' +
      '<div class="step-count"><strong class="num">' + n + '</strong><span>selected</span></div></div>' +
      '<div class="chips chips--bleed" role="toolbar" aria-label="Appliance type">' + cats.map((c) => '<button class="chip" type="button" data-filter="' + SS.esc(c) + '" aria-pressed="' + (filter === c) + '">' + SS.esc(c) + '</button>').join('') + '</div>' +
      '<div class="agrid">' + shown.map((a) => {
        const q = state.loads.filter((x) => x.name === a.name).reduce((s, x) => s + x.quantity, 0);
        return '<div class="appl-cell"><button class="appl' + (q ? ' is-on' : '') + '" type="button" data-add-load="' + SS.esc(a.name) + '" aria-label="Add ' + SS.esc(a.name) + ', ' + a.watts + ' watts' + (q ? ', ' + q + ' added' : '') + '">' +
          SS.ic(a.icon) + '<strong>' + SS.esc(a.name) + '</strong><span>' + a.watts + 'W</span>' + (q ? '<i>' + q + '</i>' : '') + '</button>' +
          (q ? '<button class="appl__less" type="button" data-less-load="' + SS.esc(a.name) + '" aria-label="Remove one ' + SS.esc(a.name) + '">' + SS.ic('remove') + '</button>' : '') +
          '</div>';
      }).join('') + '</div>' +
      '<div class="step-actions"><button class="btn btn--outline" type="button" data-custom>' + SS.ic('add') + 'Custom</button>' +
      '<button class="btn btn--wide" type="button" data-next="2"' + (n ? '' : ' disabled') + '>Next: preferences</button></div>';
  }

  function select(id, label, value, options) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><select class="input" id="' + id + '" data-pref="' + id.replace('pref-', '') + '">' +
      options.map((o) => '<option' + (o === value ? ' selected' : '') + '>' + SS.esc(o) + '</option>').join('') + '</select></div>';
  }

  function preferencesView() {
    return '<div class="step-head"><div><h2>Tune your system</h2><p>These details make the recommendation more realistic.</p></div></div>' +
      '<div class="prefs">' +
      select('pref-property', 'Property type', state.property, D.properties) +
      select('pref-region', 'Region', state.region, D.regions) +
      '<div class="field"><span class="label" id="systype-l">System type</span><div class="chips" role="radiogroup" aria-labelledby="systype-l">' +
        ['Hybrid', 'Off-grid', 'Grid-tied'].map((t) => '<button class="chip" type="button" role="radio" data-systype="' + t + '" aria-checked="' + (state.systemType === t) + '">' + t + '</button>').join('') + '</div></div>' +
      select('pref-chemistry', 'Battery preference', state.chemistry, ['LiFePO4', 'Gel', 'AGM']) +
      '<div class="field"><div class="range-head"><label for="pref-backup">Desired backup</label><output id="backup-out">' + fmt(state.backupHours, 0) + ' hours</output></div>' +
        '<input type="range" id="pref-backup" min="2" max="24" step="2" value="' + state.backupHours + '"><div class="range-scale"><span>2 h</span><span>24 h</span></div></div>' +
      '<div class="field"><div class="range-head"><label for="pref-sun">Effective sun hours</label><output id="sun-out">' + state.sunHours.toFixed(1) + '</output></div>' +
        '<input type="range" id="pref-sun" min="3.5" max="6" step="0.1" value="' + state.sunHours + '"><div class="range-scale"><span>3.5</span><span>6.0</span></div>' +
        '<span class="hint">Most of southern Ghana gets about 4.5 to 5.5 peak sun hours a day; the north gets more.</span></div>' +
      '<p class="note full">' + SS.ic('lightbulb') + '<span>We include system losses, inverter headroom and battery depth-of-discharge automatically.</span></p>' +
      '</div>' +
      '<div class="step-actions"><button class="btn btn--outline" type="button" data-next="1">' + SS.ic('arrow_back') + 'Back</button>' +
      '<button class="btn btn--wide" type="button" data-next="3">Next: check usage details</button></div>';
  }

  function reviewView() {
    return '<div class="step-head"><div><h2>Check your daily use</h2><p>Adjust quantity and hours before calculating.</p></div>' +
      '<div class="kwh-total"><strong class="num" id="kwh-total">' + dailyKwh().toFixed(2) + ' kWh</strong><span>per day</span></div></div>' +
      '<div class="loads">' + state.loads.map((x, i) => {
        const id = 'load-' + i;
        return '<div class="card load" data-load="' + i + '">' +
          '<div class="load__top"><span class="avatar">' + SS.ic(x.icon) + '</span><div><strong>' + SS.esc(x.name) + '</strong>' +
          '<span class="num" data-load-kwh>' + x.watts + ' W each - ' + (x.watts * x.quantity * x.hours / 1000).toFixed(2) + ' kWh/day</span></div>' +
          '<button class="remove-btn" type="button" data-remove-load="' + i + '" aria-label="Remove ' + SS.esc(x.name) + '">' + SS.ic('delete') + '</button></div>' +
          '<div class="load__ctrl"><div class="field" style="flex:none"><span class="label">Qty</span><div class="counter">' +
            '<button type="button" data-step-qty="-1" aria-label="Fewer ' + SS.esc(x.name) + '">' + SS.ic('remove') + '</button><output class="num" data-qty>' + x.quantity + '</output>' +
            '<button type="button" data-step-qty="1" aria-label="More ' + SS.esc(x.name) + '">' + SS.ic('add') + '</button></div></div>' +
          '<div class="field"><label class="label" for="' + id + '-h">Hours/day <span class="num" data-hours>' + fmt(x.hours, 1) + '</span></label>' +
            '<input type="range" id="' + id + '-h" min="0.5" max="24" step="0.5" value="' + x.hours + '" data-hours-input></div></div>' +
          '<label class="check"><input type="checkbox" data-essential' + (x.essential ? ' checked' : '') + '>Essential during outages</label>' +
          '</div>';
      }).join('') + '</div>' +
      '<div class="step-actions"><button class="btn btn--outline" type="button" data-next="2">' + SS.ic('arrow_back') + 'Back</button>' +
      '<button class="btn btn--wide" type="button" data-next="4"' + (state.loads.length ? '' : ' disabled') + '>Calculate my three options</button></div>';
  }

  function resultsView() {
    const r = compute();
    const line = (a, b) => '<div><span>' + a + '</span><b class="num">' + b + '</b></div>';
    return '<div class="results">' +
      '<section class="profile-card"><div class="eyebrow">' + SS.ic('verified:fill') + 'YOUR ENERGY PROFILE</div>' +
        '<h2 class="num">' + r.dailyKwh.toFixed(1) + ' kWh per day</h2>' +
        '<p class="num">' + r.monthlyKwh.toFixed(0) + ' kWh/month - ' + r.peakWatts.toFixed(0) + ' W peak load</p>' +
        '<div class="metrics"><div><strong class="num">' + fmt(r.inverterKva, 2) + ' kVA</strong><span>Inverter</span></div>' +
        '<div><strong class="num">' + r.panelCount + ' × 550W</strong><span>Panels</span></div>' +
        '<div><strong class="num">' + fmt(r.batteryKwh, 2) + ' kWh</strong><span>Storage</span></div></div></section>' +
      '<section><h2 style="font-size:18px">Choose your package</h2><p>Every option is compatible with your selected loads.</p></section>' +
      '<div class="pkgs">' + D.packages.map((p) => '<article class="card pkg' + (p.name === 'Standard' ? ' is-best' : '') + '">' +
          '<div class="pkg__top"><span class="pkg__tag" style="background:' + p.color + '">' + p.name.toUpperCase() + '</span><span class="pkg__tagline">' + p.tagline + '</span></div>' +
          '<div class="pkg__price num">' + SS.money(r.basePrice * p.factor) + '</div>' +
          '<ul>' + p.features.map((f) => '<li>' + SS.ic('check_circle:fill') + f + '</li>').join('') + '</ul>' +
          '<button class="btn ' + p.btn + '" type="button" data-package="' + p.name + '">Select ' + p.name + '</button></article>').join('') + '</div>' +
      '<section><h2 style="font-size:18px;margin-bottom:8px">Technical summary</h2><div class="card tech">' +
        line('Solar array', r.arrayKw.toFixed(2) + ' kW') +
        line('System voltage', r.systemVoltage + ' V') +
        line('MPPT controller', r.controllerAmps + ' A minimum') +
        line('Estimated roof area', r.roofArea.toFixed(1) + ' m²') +
        line('Desired backup', fmt(r.backupHours, 0) + ' hours') +
        line('Battery type', SS.esc(state.chemistry)) +
        line('Location', SS.esc(state.region)) + '</div></section>' +
      '<p class="note note--small">' + SS.ic('info') + '<span>Important: This is an estimate. Final cable sizes, protection, roof condition, earthing and installation must be verified by a qualified solar professional.</span></p>' +
      '<div class="result-actions"><a class="btn btn--outline" href="#preferences">' + SS.ic('tune') + 'Adjust my preferences</a>' +
        '<a class="btn btn--outline" href="quote.html">' + SS.ic('request_quote') + 'Get a quote for this system</a>' +
        '<a class="btn btn--outline" href="book.html">' + SS.ic('engineering') + 'Book a site survey</a></div>' +
      '</div>';
  }

  /* ---------- render ---------- */
  function render() {
    const step = currentStep();
    intro.hidden = step !== 0;
    body.hidden = step === 0;
    steps.hidden = step === 4;
    steps.querySelectorAll('.steps__bars i').forEach((b, i) => b.classList.toggle('is-done', i < step));
    steps.querySelectorAll('.steps__labels span').forEach((s, i) => {
      s.classList.toggle('is-current', i === step);
      if (i === step) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    });
    if (title) title.textContent = step === 4 ? 'Your solar solution' : 'Solar calculator';
    renderStartOver(step);
    if (step === 1) body.innerHTML = appliancesView();
    if (step === 2) body.innerHTML = preferencesView();
    if (step === 3) body.innerHTML = reviewView();
    if (step === 4) { persist(); body.innerHTML = resultsView(); }
  }

  function renderStartOver(step) {
    const bar = document.querySelector('.topbar__inner');
    let btn = document.getElementById('start-over');
    if (step > 0 && !btn) {
      btn = document.createElement('a');
      btn.id = 'start-over';
      btn.className = 'btn btn--text';
      btn.href = '#';
      btn.textContent = 'Start over';
      bar.insertBefore(btn, bar.querySelector('a[href="cart.html"]'));
    }
    if (btn) btn.hidden = step === 0;
  }

  /* ---------- interactions ---------- */
  body.addEventListener('click', (e) => {
    const t = e.target;
    const next = t.closest('[data-next]');
    if (next && !next.disabled) { go(Number(next.dataset.next)); return; }

    const f = t.closest('[data-filter]');
    if (f) { filter = f.dataset.filter; body.innerHTML = appliancesView(); return; }

    const add = t.closest('[data-add-load]');
    if (add) {
      const existing = state.loads.find((x) => x.name === add.dataset.addLoad);
      if (existing) existing.quantity++;
      else state.loads.push(Object.assign({}, preset(add.dataset.addLoad), { quantity: 1, hours: 4, nightShare: 0.5, essential: true }));
      refreshAppliances('[data-add-load="' + add.dataset.addLoad + '"]');
      return;
    }

    const less = t.closest('[data-less-load]');
    if (less) {
      const name = less.dataset.lessLoad;
      let i = -1;
      state.loads.forEach((x, k) => { if (x.name === name) i = k; });
      if (i < 0) return;
      state.loads[i].quantity--;
      if (state.loads[i].quantity < 1) state.loads.splice(i, 1);
      const gone = !state.loads.some((x) => x.name === name);
      refreshAppliances(gone ? '[data-add-load="' + name + '"]' : '[data-less-load="' + name + '"]');
      if (gone) SS.toast(name + ' removed');
      return;
    }

    if (t.closest('[data-custom]')) { customAppliance(); return; }

    const sys = t.closest('[data-systype]');
    if (sys) {
      state.systemType = sys.dataset.systype;
      persist();
      body.querySelectorAll('[data-systype]').forEach((b) => b.setAttribute('aria-checked', String(b === sys)));
      return;
    }

    const card = t.closest('[data-load]');
    if (card) {
      const i = Number(card.dataset.load);
      const rm = t.closest('[data-remove-load]');
      if (rm) {
        const name = state.loads[i].name;
        state.loads.splice(i, 1);
        persist();
        body.innerHTML = reviewView();
        SS.toast(name + ' removed');
        return;
      }
      const qty = t.closest('[data-step-qty]');
      if (qty) {
        state.loads[i].quantity = Math.max(1, state.loads[i].quantity + Number(qty.dataset.stepQty));
        persist();
        updateLoad(card, i);
      }
    }

    const pkg = t.closest('[data-package]');
    if (pkg) addPackage(pkg.dataset.package);
  });

  body.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'pref-backup') { state.backupHours = Number(t.value); document.getElementById('backup-out').textContent = fmt(state.backupHours, 0) + ' hours'; persist(); }
    if (t.id === 'pref-sun') { state.sunHours = Number(t.value); document.getElementById('sun-out').textContent = state.sunHours.toFixed(1); persist(); }
    if (t.matches('[data-hours-input]')) {
      const card = t.closest('[data-load]');
      const i = Number(card.dataset.load);
      state.loads[i].hours = Number(t.value);
      persist();
      updateLoad(card, i);
    }
  });

  body.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.pref) { state[t.dataset.pref] = t.value; persist(); }
    if (t.matches('[data-essential]')) {
      state.loads[Number(t.closest('[data-load]').dataset.load)].essential = t.checked;
      persist();
    }
  });

  /* Re-render the appliance grid in place, keeping the scroll position and focus on `focusSel`. */
  function refreshAppliances(focusSel) {
    persist();
    const y = window.scrollY;
    body.innerHTML = appliancesView();
    window.scrollTo(0, y);
    const el = body.querySelector(focusSel);
    if (el) el.focus();
  }

  function updateLoad(card, i) {
    const x = state.loads[i];
    card.querySelector('[data-qty]').textContent = x.quantity;
    card.querySelector('[data-hours]').textContent = fmt(x.hours, 1);
    card.querySelector('[data-load-kwh]').textContent = x.watts + ' W each - ' + (x.watts * x.quantity * x.hours / 1000).toFixed(2) + ' kWh/day';
    document.getElementById('kwh-total').textContent = dailyKwh().toFixed(2) + ' kWh';
  }

  function customAppliance() {
    SS.dialog({
      icon: 'devices_other',
      title: 'Add a custom appliance',
      left: true,
      focus: '#custom-name',
      html: '<div class="field"><label for="custom-name">Appliance name</label><input class="input" id="custom-name" name="appliance" required data-msg="Give the appliance a name."><span class="err" id="custom-name-err" hidden></span></div>' +
        '<div class="field"><label for="custom-watts">Rated power (watts)</label><input class="input" id="custom-watts" name="watts" type="number" inputmode="numeric" min="1" max="20000" required data-msg="Enter the power in watts from the appliance label."><span class="err" id="custom-watts-err" hidden></span>' +
        '<span class="hint">Look for a W figure on the label or charger, such as 65W.</span></div>',
      actions: [{ label: 'Cancel', value: 'cancel', cls: 'btn--text' }, { label: 'Add', value: 'add', submit: true }],
      onSubmit(form) {
        if (!SS.validate(form)) return false;
        const nameInput = form.elements.appliance;
        const wattsInput = form.elements.watts;
        const watts = Math.round(Number(wattsInput.value));
        if (!(watts > 0 && watts <= 20000)) {
          const err = form.querySelector('#custom-watts-err');
          err.textContent = 'Enter a power between 1 and 20,000 watts.';
          err.hidden = false;
          wattsInput.setAttribute('aria-invalid', 'true');
          wattsInput.focus();
          return false;
        }
        const name = nameInput.value.trim();
        state.loads.push({ name, category: 'Custom', watts, surge: 1, icon: 'devices_other', quantity: 1, hours: 4, nightShare: 0.5, essential: true });
        persist();
        render();
        SS.toast(name + ' added');
        return true;
      }
    });
  }

  function addPackage(name) {
    const p = D.packages.find((x) => x.name === name);
    const r = compute();
    SS.cart.add({
      id: 'pkg-' + name.toLowerCase(),
      custom: true,
      name: name + ' solar package',
      price: Math.round(r.basePrice * p.factor),
      spec: fmt(r.inverterKva, 2) + ' kVA inverter - ' + r.panelCount + ' × 550W panels - ' + fmt(r.batteryKwh, 2) + ' kWh ' + state.chemistry
    });
    SS.toast(name + ' package added to your cart');
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('#start-over')) { e.preventDefault(); go(0); }
  });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  render();
}());
