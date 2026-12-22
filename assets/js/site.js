/* SolarSmart site shell: sidebar, top bar and tab bar, plus the cart, wishlist,
   saved orders, toasts, dialogs and product search that every page shares.
   Pages describe themselves on <div class="app" data-page data-title data-back data-tabs>. */
(function () {
  'use strict';
  const D = window.SS_DATA;
  const ICONS = window.SS_ICONS || {};

  /* ---------- storage: localStorage, falling back to memory when the browser blocks it ---------- */
  const memory = {};
  function load(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) return JSON.parse(v);
    } catch (e) { /* blocked or corrupt: use memory */ }
    return key in memory ? memory[key] : fallback;
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* memory only */ }
  }

  /* ---------- small helpers ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  const money = (v) => 'GH₵ ' + Math.round(v).toLocaleString('en-US');
  const trimNum = (n, dp) => String(Number(n.toFixed(dp)));

  function ic(key, cls) {
    const d = ICONS[key] || ICONS[String(key).replace(':fill', '')];
    if (!d) return '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 -960 960 960" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-ic]').forEach((el) => {
      el.outerHTML = ic(el.dataset.ic, el.getAttribute('class'));
    });
  }
  function emit(what) {
    document.dispatchEvent(new CustomEvent('ss:change', { detail: { what } }));
  }
  function on(fn) { document.addEventListener('ss:change', (e) => fn(e.detail.what)); }

  /* ---------- catalogue: Firestore when firebase-config.js is filled in, else the bundled list in data.js ----------
     Products are read with one REST call (no SDK) and cached for five minutes. If Firestore can't be
     reached, the last cached copy is used, then the bundled list. Page scripts wait on SS.ready. */
  const FB = window.SS_FIREBASE || {};
  const CATALOG = 'ss.catalog.v1';
  const FRESH_MS = 5 * 60 * 1000;

  function normalise(list) {
    return list
      .map((p, i) => Object.assign({ slug: p.id, oldPrice: null, rating: 4.8, warranty: '2 years', stock: 0, featured: false, active: true, order: i + 1, spec: '', description: '', image: '', thumb: '' }, p))
      .filter((p) => p.active !== false && p.name && p.category && typeof p.price === 'number')
      .sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name));
  }

  function firestoreUrl(path) {
    const emu = FB.emulators;
    const host = emu ? 'http://' + (emu.host || '127.0.0.1') + ':' + emu.firestore : 'https://firestore.googleapis.com';
    return host + '/v1/projects/' + FB.projectId + '/databases/(default)/documents/' + path;
  }
  function fromValue(v) {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
    if ('mapValue' in v) return fromFields(v.mapValue.fields || {});
    return null;
  }
  function fromFields(f) {
    const o = {};
    Object.keys(f).forEach((k) => { o[k] = fromValue(f[k]); });
    return o;
  }
  async function fetchProducts() {
    const list = [];
    let page = '';
    do {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const url = firestoreUrl('products?pageSize=300') + (FB.apiKey && !FB.emulators ? '&key=' + encodeURIComponent(FB.apiKey) : '') + (page ? '&pageToken=' + encodeURIComponent(page) : '');
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('Firestore returned ' + res.status);
      const body = await res.json();
      (body.documents || []).forEach((d) => list.push(Object.assign(fromFields(d.fields || {}), { id: d.name.split('/').pop() })));
      page = body.nextPageToken || '';
    } while (page);
    return list;
  }

  const starter = normalise(D.products);
  D.products = starter.slice();
  let catalogSource = 'bundled';
  const ready = (async () => {
    if (!FB.projectId) return;
    const cached = load(CATALOG, null);
    if (cached && cached.products && cached.products.length && Date.now() - cached.at < FRESH_MS) {
      D.products = normalise(cached.products);
      catalogSource = 'cache';
      return;
    }
    try {
      const list = await fetchProducts();
      if (!list.length) return; // nothing imported yet: keep the bundled list
      save(CATALOG, { at: Date.now(), products: list });
      D.products = normalise(list);
      catalogSource = 'firestore';
    } catch (e) {
      if (cached && cached.products && cached.products.length) {
        D.products = normalise(cached.products);
        catalogSource = 'cache';
      }
    }
  })();
  /* The admin page calls this after a change so this browser shows it straight away. */
  function forgetCatalog() {
    delete memory[CATALOG];
    try { localStorage.removeItem(CATALOG); } catch (e) { /* nothing cached */ }
  }

  const byId = (id) => D.products.find((p) => p.id === id);
  const bySlug = (slug) => D.products.find((p) => p.slug === slug || p.id === slug);
  const FALLBACK_CAT = { name: '', slug: '', tint: '#f0f2f1', image: 'solar-package', icon: 'solar_power:fill' };
  const category = (name) => D.categories.find((c) => c.name === name || c.slug === name) || FALLBACK_CAT;
  const productUrl = (p) => 'product.html?id=' + encodeURIComponent(p.slug);
  const shopUrl = (cat) => 'shop.html' + (cat ? '?category=' + encodeURIComponent(cat.slug || cat) : '');
  function productImg(p, big) {
    if (p.image) {
      const src = big ? p.image : (p.thumb || p.image);
      return '<img src="' + esc(src) + '" alt=""' + (big ? '' : ' loading="lazy"') + ' decoding="async">';
    }
    const c = category(p.category);
    const sizes = c.image === 'solar-package' ? [800, 1600] : [480, 900];
    const base = 'assets/img/' + c.image + '-';
    if (!big) return '<img src="' + base + sizes[0] + '.webp" alt="" loading="lazy" decoding="async">';
    return '<img src="' + base + sizes[1] + '.webp" srcset="' + base + sizes[0] + '.webp ' + sizes[0] + 'w, ' + base + sizes[1] + '.webp ' + sizes[1] + 'w" sizes="(min-width: 980px) 45vw, 100vw" alt="" decoding="async">';
  }
  function query() {
    const q = new URLSearchParams(location.search);
    const hash = decodeURIComponent(location.hash.slice(1));
    return { get: (k) => q.get(k) || '', hash };
  }

  /* ---------- cart ---------- */
  const CART = 'ss.cart.v1';
  function resolve(line) {
    const product = line.custom ? Object.assign({ id: line.id, category: 'Solar Packages', custom: true }, line.custom) : byId(line.id);
    return product ? { product, qty: line.qty } : null;
  }
  const cart = {
    raw: () => load(CART, []),
    lines: () => cart.raw().map(resolve).filter(Boolean),
    count: () => cart.lines().reduce((s, x) => s + x.qty, 0),
    total: () => cart.lines().reduce((s, x) => s + x.product.price * x.qty, 0),
    add(p, qty) {
      const lines = cart.raw();
      const i = lines.findIndex((x) => x.id === p.id);
      if (i < 0) lines.push(p.custom ? { id: p.id, qty: qty || 1, custom: { name: p.name, price: p.price, spec: p.spec } } : { id: p.id, qty: qty || 1 });
      else lines[i].qty += qty || 1;
      save(CART, lines);
      emit('cart');
    },
    change(id, delta) {
      const lines = cart.raw();
      const line = lines.find((x) => x.id === id);
      if (!line) return;
      line.qty = Math.max(0, line.qty + delta);
      save(CART, lines.filter((x) => x.qty > 0));
      emit('cart');
    },
    remove(id) { save(CART, cart.raw().filter((x) => x.id !== id)); emit('cart'); },
    clear() { save(CART, []); emit('cart'); }
  };

  /* ---------- wishlist and orders ---------- */
  const WISH = 'ss.wish.v1';
  const wish = {
    ids: () => load(WISH, []),
    has: (id) => wish.ids().includes(id),
    toggle(id) {
      const ids = wish.ids();
      const i = ids.indexOf(id);
      if (i < 0) ids.push(id); else ids.splice(i, 1);
      save(WISH, ids);
      emit('wish');
      return i < 0;
    }
  };
  const ORDERS = 'ss.orders.v1';
  const orders = {
    mine: () => load(ORDERS, []),
    all: () => orders.mine().concat(D.demoOrders),
    find: (ref) => orders.all().find((o) => o.ref === ref),
    add(order) { save(ORDERS, [order].concat(orders.mine())); emit('orders'); }
  };
  function newRef(prefix) {
    return prefix + String(Date.now()).slice(-6);
  }

  /* ---------- form validation ---------- */
  function phoneDigits(v) {
    let d = String(v || '').replace(/\D/g, '');
    if (d.startsWith('233')) d = d.slice(3);
    if (d.length === 10 && d.startsWith('0')) d = d.slice(1);
    return /^[2-5]\d{8}$/.test(d) ? d : null;
  }
  /* Checks [required] and [data-check="phone"] fields; shows the message in #<id>-err. */
  function validate(form) {
    let first = null;
    form.querySelectorAll('[required], [data-check]').forEach((el) => {
      const err = document.getElementById(el.id + '-err');
      let msg = '';
      const v = el.value.trim();
      if (el.required && !v) msg = el.dataset.msg || 'This field is required.';
      else if (el.dataset.check === 'phone' && v && !phoneDigits(v)) msg = 'Enter a Ghana mobile number, like 24 123 4567.';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) { err.textContent = msg; err.hidden = !msg; }
      if (msg && !first) first = el;
    });
    if (first) first.focus();
    return !first;
  }
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.getAttribute && el.getAttribute('aria-invalid') === 'true') {
      el.setAttribute('aria-invalid', 'false');
      const err = document.getElementById(el.id + '-err');
      if (err) err.hidden = true;
    }
  });

  /* ---------- WhatsApp: forms open a chat with the shop, with the details already typed ----------
     Nothing reaches the shop until the visitor presses send in WhatsApp, so messages on the page must say so. */
  const waUrl = (text) => 'https://wa.me/' + D.contact.whatsapp + '?text=' + encodeURIComponent(text);
  /* rows: strings, or [label, value] pairs; pairs with an empty value are left out. */
  function waText(title, rows) {
    return ['*' + title + '*'].concat(rows
      .filter((r) => !Array.isArray(r) || String(r[1] || '').trim())
      .map((r) => (Array.isArray(r) ? r[0] + ': ' + String(r[1]).trim() : r))).join('\n');
  }
  const localPhone = (v) => '0' + phoneDigits(v);
  /* Call straight from the submit handler: browsers block windows opened later. The dialog's link covers a blocked window. */
  function sendWhatsApp(text, opts) {
    const url = waUrl(text);
    window.open(url, '_blank', 'noopener');
    return dialog({
      icon: 'chat_bubble',
      title: 'Press send in WhatsApp',
      html: '<p>' + opts.html + '</p><p>If WhatsApp didn’t open, use the button below.</p>',
      actions: [{ label: 'Open WhatsApp', href: url, external: true, cls: 'btn--outline' }].concat(opts.actions || [{ label: 'Done', value: 'done' }])
    });
  }

  /* ---------- toasts and dialogs ---------- */
  function toast(msg) {
    let region = document.querySelector('.toasts');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toasts';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    while (region.children.length > 1) region.firstChild.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    region.appendChild(t);
    setTimeout(() => {
      t.classList.add('is-leaving');
      setTimeout(() => t.remove(), 250);
    }, 2800);
  }

  /* actions: [{ label, value, href, external, cls, submit }]. `external` opens the link in a new tab. A `submit` action runs opts.onSubmit(form)
     (return false to keep the dialog open) and is the button Enter presses.
     Resolves with the chosen action's value, or '' when dismissed with Escape. */
  function dialog(opts) {
    return new Promise((done) => {
      const list = opts.actions || [{ label: 'Done', value: 'done' }];
      const d = document.createElement('dialog');
      d.className = 'modal' + (opts.left ? ' modal--left' : '');
      const actions = list.map((a, i) => a.href
        ? '<a class="btn ' + (a.cls || '') + '" href="' + esc(a.href) + '"' + (a.external ? ' target="_blank" rel="noopener"' : '') + '>' + esc(a.label) + '</a>'
        : '<button class="btn ' + (a.cls || '') + '" type="' + (a.submit ? 'submit' : 'button') + '" data-i="' + i + '">' + esc(a.label) + '</button>').join('');
      d.innerHTML = (opts.icon === null ? '' : '<div class="modal__icon">' + ic(opts.icon || 'check_circle:fill') + '</div>') +
        '<h2>' + esc(opts.title) + '</h2>' +
        '<form class="modal__form" novalidate><div class="modal__body">' + (opts.html || '') + '</div>' +
        '<div class="modal__actions">' + actions + '</div></form>';
      document.body.appendChild(d);
      const form = d.querySelector('form');
      const valueOf = (i) => list[i].value || list[i].label;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (opts.onSubmit && opts.onSubmit(form) === false) return;
        const btn = e.submitter || form.querySelector('[type="submit"]');
        d.close(btn ? valueOf(btn.dataset.i) : 'submit');
      });
      d.querySelectorAll('button[type="button"][data-i]').forEach((b) => {
        b.addEventListener('click', () => d.close(valueOf(b.dataset.i)));
      });
      d.addEventListener('close', () => { done(d.returnValue); d.remove(); });
      d.showModal();
      if (opts.focus) { const f = d.querySelector(opts.focus); if (f) f.focus(); }
    });
  }

  function openSearch() {
    const d = document.createElement('dialog');
    d.className = 'search';
    d.setAttribute('aria-label', 'Search products');
    d.innerHTML = '<div class="search__bar"><button class="icon-btn" type="button" data-close aria-label="Close search">' + ic('arrow_back') + '</button>' +
      '<input id="site-search" type="search" placeholder="Search products or categories" autocomplete="off" aria-label="Search products or categories">' +
      '<button class="icon-btn" type="button" data-clear aria-label="Clear search">' + ic('close') + '</button></div><ul class="search__list"></ul>';
    document.body.appendChild(d);
    const input = d.querySelector('input');
    const list = d.querySelector('.search__list');
    function render() {
      const q = input.value.trim().toLowerCase();
      const found = D.products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
      list.innerHTML = found.length ? found.map((p) =>
        '<li><a href="' + productUrl(p) + '"><span class="thumb" style="background:' + category(p.category).tint + '">' + productImg(p) + '</span>' +
        '<span><strong>' + esc(p.name) + '</strong><span>' + esc(p.category) + ' - ' + money(p.price) + '</span></span></a></li>').join('')
        : '<li class="search__empty">No products match “' + esc(input.value.trim()) + '”. Try a capacity such as 5kVA or a category such as batteries.</li>';
    }
    input.addEventListener('input', render);
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.querySelector('[data-clear]').addEventListener('click', () => { input.value = ''; render(); input.focus(); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    render();
    d.showModal();
    input.focus();
  }

  /* ---------- shell ---------- */
  const app = document.querySelector('.app');
  const page = app.dataset.page;
  const NAV = [
    { id: 'home', href: 'index.html', label: 'Home', short: 'Home', icon: 'home' },
    { id: 'shop', href: 'shop.html', label: 'Solar shop', short: 'Shop', icon: 'storefront' },
    { id: 'calculator', href: 'calculator.html', label: 'Solar calculator', short: 'Calculator', icon: 'calculate' },
    { id: 'account', href: 'account.html', label: 'My account', short: 'Account', icon: 'person' }
  ];
  const SECTION = { product: 'shop', cart: 'shop', checkout: 'shop', orders: 'account', settings: 'account', learn: 'home' };
  const SERVICES = [
    { id: 'quote', href: 'quote.html', label: 'Request a quote', icon: 'request_quote' },
    { id: 'book', href: 'book.html', label: 'Book an installer', icon: 'engineering' },
    { id: 'track', href: 'track.html', label: 'Track an order', icon: 'local_shipping' }
  ];
  const current = (id) => page === id || SECTION[page] === id;
  const logo = '<span class="logo__mark">' + ic('wb_sunny:fill') + '</span><span>Solar<b>Smart</b></span>';

  function greeting() {
    const h = new Date().getHours();
    return (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', ' + D.user.first;
  }

  function renderShell() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.setAttribute('aria-label', 'Main');
      sidebar.innerHTML = '<a class="logo" href="index.html" aria-label="SolarSmart Ghana home">' + logo + '</a>' +
        NAV.map((n) => '<a class="side-link" href="' + n.href + '"' + (current(n.id) ? ' aria-current="page"' : '') + '>' +
          ic(current(n.id) ? n.icon + ':fill' : n.icon) + '<span>' + n.label + '</span>' +
          (n.id === 'account' ? '<b class="side-badge" data-cart-count hidden></b>' : '') + '</a>').join('') +
        '<div class="side-label">SERVICES</div>' +
        SERVICES.map((s) => '<a class="side-svc" href="' + s.href + '"' + (page === s.id ? ' aria-current="page"' : '') + '>' + ic(s.icon) + s.label + '</a>').join('') +
        '<div class="side-foot"><div class="side-loc"><div class="row">' + ic('location_on') + 'Greater Accra</div>' +
        '<p>Ghana-wide delivery and installation support.</p></div><div class="side-copy">© 2026 SolarSmart Ghana</div></div>';
    }

    const top = document.getElementById('topbar');
    if (top) {
      const back = app.dataset.back;
      const title = app.dataset.title || '';
      let lead = '';
      if (back) {
        lead = '<a class="icon-btn topbar__back" href="' + back + '" data-back aria-label="Back">' + ic('arrow_back') + '</a>' +
          '<div class="topbar__title">' + esc(title) + '</div>';
      } else if (page === 'home') {
        lead = '<a class="logo" href="index.html" aria-label="SolarSmart Ghana home">' + logo + '</a>' +
          '<div class="topbar__greet"><strong>' + esc(greeting()) + '</strong><span>Plan, buy and manage your clean energy.</span></div>';
      } else {
        lead = '<div class="topbar__title">' + esc(title) + '</div>';
      }
      const actions = (page === 'home' ? '<button class="icon-btn" type="button" data-search aria-label="Search products">' + ic('search') + '</button>' : '') +
        (page === 'cart' || page === 'checkout' || page === 'admin' ? '' : '<a class="icon-btn" href="cart.html" aria-label="Cart">' + ic('shopping_bag') + '<span class="count-badge" data-cart-count hidden></span></a>');
      top.innerHTML = '<div class="topbar__inner">' + lead + actions + '</div>';
      const backLink = top.querySelector('[data-back]');
      if (backLink) {
        backLink.addEventListener('click', (e) => {
          let sameSite = false;
          try { sameSite = document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { sameSite = false; }
          if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
        });
      }
      const s = top.querySelector('[data-search]');
      if (s) s.addEventListener('click', openSearch);
      const onScroll = () => top.classList.toggle('is-scrolled', window.scrollY > 4);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    if (app.hasAttribute('data-tabs')) {
      const tabs = document.createElement('nav');
      tabs.className = 'tabbar';
      tabs.setAttribute('aria-label', 'Main');
      tabs.innerHTML = NAV.map((n) => '<a href="' + n.href + '"' + (current(n.id) ? ' aria-current="page"' : '') + '><span class="tabbar__pill">' +
        ic(current(n.id) ? n.icon + ':fill' : n.icon) + (n.id === 'account' ? '<span class="count-badge" data-cart-count hidden></span>' : '') +
        '</span>' + n.short + '</a>').join('');
      app.appendChild(tabs);
    }

    const main = document.getElementById('main');
    if (main && !document.querySelector('.site-foot')) {
      const foot = document.createElement('footer');
      foot.className = 'site-foot';
      foot.innerHTML = '<div class="site-foot__inner"><span>© 2026 SolarSmart Ghana</span><nav aria-label="Footer">' +
        '<a href="learn.html">Learning centre</a><a href="quote.html">Request a quote</a><a href="book.html">Book an installer</a><a href="track.html">Track an order</a>' +
        '</nav></div>';
      main.after(foot);
    }
    updateBadges();
  }

  function updateBadges() {
    const n = cart.count();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
    });
  }

  /* Delegated buttons used inside product cards: data-add="<id>" and data-wish="<id>". */
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const p = byId(add.dataset.add);
      if (p) { cart.add(p); toast(p.name + ' added to cart'); }
      return;
    }
    const w = e.target.closest('[data-wish]');
    if (w) {
      const p = byId(w.dataset.wish);
      if (!p) return;
      const saved = wish.toggle(p.id);
      toast(saved ? 'Saved to your wishlist' : 'Removed from your wishlist');
    }
  });

  function productCard(p) {
    const saved = wish.has(p.id);
    const soldOut = p.stock <= 0;
    const off = p.oldPrice ? '<span class="pcard__off">-' + Math.round((1 - p.price / p.oldPrice) * 100) + '%</span>' : '';
    return '<article class="pcard">' +
      '<div class="pcard__media" style="background:' + category(p.category).tint + '">' + productImg(p) + off + '</div>' +
      '<button class="wish-btn" type="button" data-wish="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove from' : 'Save to') + ' wishlist: ' + esc(p.name) + '">' + ic(saved ? 'favorite:fill' : 'favorite') + '</button>' +
      '<div class="pcard__cat">' + esc(p.category) + '</div>' +
      '<h3 class="pcard__name"><a href="' + productUrl(p) + '">' + esc(p.name) + '</a></h3>' +
      '<div class="pcard__meta">' + ic('star:fill') + p.rating + (soldOut ? '<em class="is-out">Sold out</em>' : '<em>' + p.stock + ' left</em>') + '</div>' +
      '<div class="pcard__price num">' + money(p.price) + (p.oldPrice ? '<s>' + money(p.oldPrice) + '</s>' : '') + '</div>' +
      (soldOut ? '<button class="btn btn--sm btn--block" type="button" disabled>Sold out</button>'
        : '<button class="btn btn--sm btn--block" type="button" data-add="' + p.id + '">Add to cart</button>') +
      '</article>';
  }
  /* Keep heart buttons in step when the wishlist changes anywhere on the page. */
  on((what) => {
    if (what === 'cart') updateBadges();
    if (what === 'wish') {
      document.querySelectorAll('[data-wish]').forEach((b) => {
        const p = byId(b.dataset.wish);
        const saved = wish.has(b.dataset.wish);
        b.setAttribute('aria-pressed', String(saved));
        b.setAttribute('aria-label', (saved ? 'Remove from' : 'Save to') + ' wishlist: ' + (p ? p.name : ''));
        b.innerHTML = ic(saved ? 'favorite:fill' : 'favorite');
      });
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key === CART) emit('cart');
    if (e.key === WISH) emit('wish');
  });

  /* Roboto loads without blocking the page; the system font stack covers a slow or failed load. */
  (function fonts() {
    const pre = document.createElement('link');
    pre.rel = 'preconnect';
    pre.href = 'https://fonts.gstatic.com';
    pre.crossOrigin = 'anonymous';
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap';
    document.head.append(pre, css);
  }());

  window.SS = {
    D, load, save, esc, money, trimNum, ic, hydrateIcons, on, emit,
    byId, bySlug, category, productUrl, shopUrl, productImg, productCard, query,
    cart, wish, orders, newRef, phoneDigits, localPhone, validate, toast, dialog, openSearch, waUrl, waText, sendWhatsApp,
    ready, forgetCatalog, firebase: FB, catalogSource: () => catalogSource, starterProducts: () => starter.slice()
  };

  renderShell();
  document.querySelectorAll('[data-wa]').forEach((a) => { a.href = waUrl(a.dataset.wa); });
  hydrateIcons();
  ready.then(updateBadges);
}());
