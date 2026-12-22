/* Shop: search, category chips (plus a Saved chip for the wishlist), sort and product grid.
   The category and search terms live in the address (?category=batteries&q=5kva) so filtered views can be shared. */
SS.ready.then(function () {
  const D = SS.D;
  const q = SS.query();
  const state = {
    category: q.get('category') || q.hash || 'all',
    query: q.get('q'),
    sort: 'recommended'
  };
  const input = document.getElementById('shop-q');
  const chips = document.getElementById('cats');
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const sort = document.getElementById('sort');
  const empty = document.getElementById('empty');
  input.value = state.query;

  const usedCats = D.categories.filter((c) => D.products.some((p) => p.category === c.name));
  if (state.category !== 'all' && state.category !== 'saved' && !usedCats.some((c) => c.slug === state.category)) state.category = 'all';

  function renderChips() {
    const saved = SS.wish.ids().length;
    const cats = usedCats.map((c) => ({ slug: c.slug, name: c.name }));
    const list = [{ slug: 'all', name: 'All' }].concat(saved ? [{ slug: 'saved', name: 'Saved (' + saved + ')', icon: 'favorite:fill' }] : [], cats);
    if (state.category === 'saved' && !saved) state.category = 'all';
    chips.innerHTML = list.map((c) => '<button class="chip" type="button" data-cat="' + c.slug + '" aria-pressed="' + (state.category === c.slug) + '">' +
      (c.icon ? SS.ic(c.icon) : '') + SS.esc(c.name) + '</button>').join('');
  }

  function matches(p) {
    if (state.category === 'saved') { if (!SS.wish.has(p.id)) return false; }
    else if (state.category !== 'all' && SS.category(p.category).slug !== state.category) return false;
    const term = state.query.trim().toLowerCase();
    return !term || (p.name + ' ' + p.category + ' ' + p.spec).toLowerCase().includes(term);
  }

  function render() {
    let items = D.products.filter(matches);
    if (state.sort === 'price-low') items = items.slice().sort((a, b) => a.price - b.price);
    if (state.sort === 'price-high') items = items.slice().sort((a, b) => b.price - a.price);
    if (state.sort === 'rating') items = items.slice().sort((a, b) => b.rating - a.rating);
    grid.innerHTML = items.map(SS.productCard).join('');
    count.textContent = items.length + (items.length === 1 ? ' product' : ' products');
    empty.hidden = items.length > 0;
    grid.hidden = items.length === 0;
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.category !== 'all') params.set('category', state.category);
    if (state.query.trim()) params.set('q', state.query.trim());
    const qs = params.toString();
    try { history.replaceState(null, '', 'shop.html' + (qs ? '?' + qs : '')); } catch (e) { /* sandboxed frames may refuse */ }
  }

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    state.category = b.dataset.cat;
    renderChips();
    render();
    syncUrl();
  });
  input.addEventListener('input', () => { state.query = input.value; render(); syncUrl(); });
  sort.addEventListener('change', () => { state.sort = sort.value; render(); });
  document.getElementById('reset').addEventListener('click', () => {
    state.category = 'all';
    state.query = '';
    input.value = '';
    renderChips();
    render();
    syncUrl();
  });
  SS.on((what) => {
    if (what !== 'wish') return;
    renderChips();
    if (state.category === 'saved') render();
  });

  renderChips();
  render();
  const active = chips.querySelector('[aria-pressed="true"]');
  if (active && active.dataset.cat !== 'all') active.scrollIntoView({ block: 'nearest', inline: 'center' });
});
