/* Checkout: delivery details, payment choice and order summary. The order opens in WhatsApp as a ready
   message to the shop, and a copy is kept in this browser (SS.orders) for My orders and the tracking page. */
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
    '<div class="sum-row"><span>Delivery</span><span>Confirmed on WhatsApp</span></div>' +
    '<div class="sum-row sum-row--total"><span>Amount due</span><span class="num">' + SS.money(total) + '</span></div>';
  document.getElementById('pay').textContent = 'Send order on WhatsApp';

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
    const message = SS.waText('New order ' + ref, [
      ['Name', data.get('name')],
      ['Phone', SS.localPhone(data.get('phone'))],
      ['Address', data.get('address')],
      ['Region', data.get('region')],
      ['Installation', data.get('install') ? 'Yes, please add it' : 'Not needed'],
      ['Payment', data.get('payment')],
      '',
      ...lines.map((x) => '- ' + x.product.name + (x.product.custom && x.product.spec ? ' (' + x.product.spec + ')' : '') + ' × ' + x.qty + ': ' + SS.money(x.product.price * x.qty)),
      '*Total: ' + SS.money(total) + '*'
    ]);
    SS.orders.add({
      ref, status: 'Waiting for reply', color: '#52708f', items, total, message,
      payment: data.get('payment'),
      steps: [
        { done: true, title: 'Order prepared', sub: data.get('payment') + ' selected - ' + when },
        { done: false, title: 'Confirmed on WhatsApp', sub: 'We reply with delivery and payment details' },
        { done: false, title: 'Packed and quality checked', sub: 'Tema warehouse' },
        { done: false, title: 'On the way', sub: 'We message you the driver’s name and time' },
        { done: false, title: 'Delivered', sub: data.get('region') + (data.get('install') ? ' - installation to follow' : '') }
      ]
    });
    SS.cart.clear();
    SS.sendWhatsApp(message, {
      html: 'Your order <span class="ref">' + ref + '</span> is typed out and ready. We receive it once you press send, then reply to confirm delivery and payment.'
    }).then(() => { location.href = 'index.html'; });
  });
});
