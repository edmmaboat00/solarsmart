/* Checkout: delivery details, payment choice and order summary. Orders are kept in this browser
   (SS.orders) so they show up under My orders and on the tracking page. */
SS.ready.then(function () {
  const form = document.getElementById('checkout');
  const lines = SS.cart.lines();
  if (!lines.length) {
    form.hidden = true;
    document.getElementById('empty').hidden = false;
    return;
  }

  const region = document.getElementById('co-region');
  region.innerHTML = SS.D.regions.map((r) => '<option>' + SS.esc(r) + '</option>').join('');
  const total = SS.cart.total();

  document.getElementById('summary').innerHTML = '<h2 style="font-size:16px;margin-bottom:8px">Order summary</h2>' +
    lines.map((x) => '<div class="sum-row"><span>' + SS.esc(x.product.name) + ' × ' + x.qty + '</span><span class="num">' + SS.money(x.product.price * x.qty) + '</span></div>').join('') +
    '<div class="sum-row"><span>Delivery</span><span>Confirmed by phone</span></div>' +
    '<div class="sum-row sum-row--total"><span>Amount due</span><span class="num">' + SS.money(total) + '</span></div>';
  document.getElementById('pay').textContent = 'Pay ' + SS.money(total) + ' securely';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!SS.validate(form)) return;
    const data = new FormData(form);
    const first = lines[0];
    const others = lines.length - 1;
    const items = first.product.name + (first.qty > 1 ? ' × ' + first.qty : '') +
      (others > 0 ? ' + ' + others + ' more item' + (others > 1 ? 's' : '') : '');
    const when = new Date().toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '');
    const ref = SS.newRef('SSG-');
    SS.orders.add({
      ref, status: 'Order received', color: '#168a45', items, total,
      payment: data.get('payment'),
      steps: [
        { done: true, title: 'Order confirmed', sub: data.get('payment') + ' selected - ' + when },
        { done: false, title: 'Packed and quality checked', sub: 'Tema warehouse' },
        { done: false, title: 'On the way', sub: 'We text you the driver’s name and time' },
        { done: false, title: 'Delivered', sub: data.get('region') + (data.get('install') ? ' - installation to follow' : '') }
      ]
    });
    SS.cart.clear();
    SS.dialog({
      title: 'Order received',
      html: '<p>Your order reference is <span class="ref">' + ref + '</span>. We will send payment and delivery updates to your phone.</p>',
      actions: [
        { label: 'Track order', href: 'track.html?ref=' + ref, cls: 'btn--outline' },
        { label: 'Done', href: 'index.html' }
      ]
    }).then(() => { location.href = 'index.html'; });
  });
});
