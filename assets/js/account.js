/* Account: stats and activity links built from what this browser has saved. */
(function () {
  const calc = SS.load('ss.calc.v1', null);
  const r = calc && calc.result;
  const quotes = SS.load('ss.quotes.v1', []).length + 1;

  function render() {
    const saved = SS.wish.ids().length;
    const stat = (href, icon, value, label) => '<a class="stat" href="' + href + '">' + SS.ic(icon) + '<strong class="num">' + value + '</strong><span>' + label + '</span></a>';
    document.getElementById('stats').innerHTML =
      stat('orders.html', 'inventory_2', SS.orders.all().length, 'Orders') +
      stat('quote.html', 'request_quote', quotes, 'Quotes') +
      stat(saved ? 'shop.html?category=saved' : 'shop.html', 'favorite', saved, 'Saved');

    const item = (href, icon, title, sub) => '<a class="menu-item" href="' + href + '"><span class="avatar">' + SS.ic(icon) + '</span><div><strong>' + title + '</strong><span>' + SS.esc(sub) + '</span></div>' + SS.ic('chevron_right') + '</a>';
    const standard = r ? SS.money(r.basePrice) : '';
    document.getElementById('activity').innerHTML =
      item('orders.html', 'shopping_bag', 'My orders', 'Delivery, payment and installation updates') +
      item('track.html', 'local_shipping', 'Track an order', 'Use your SolarSmart order reference') +
      item('quote.html', 'request_quote', 'My quotations', 'Review or request a tailored quote') +
      item(r ? 'calculator.html#results' : 'calculator.html', 'calculate', 'Saved calculations',
        r ? r.dailyKwh.toFixed(1) + ' kWh/day - Standard package ' + standard : 'Your latest sizing recommendation') +
      item(saved ? 'shop.html?category=saved' : 'shop.html', 'favorite', 'Wishlist', saved + ' saved product' + (saved === 1 ? '' : 's'));
  }

  document.addEventListener('click', (e) => {
    const soon = e.target.closest('[data-soon]');
    if (soon) SS.toast(soon.dataset.soon);
  });
  SS.on((what) => { if (what === 'wish') render(); });
  render();
}());
