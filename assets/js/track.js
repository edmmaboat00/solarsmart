/* Order tracking: looks up orders placed in this browser plus the demo account's orders. ?ref= fills it in. */
(function () {
  const form = document.getElementById('track');
  const input = document.getElementById('t-ref');
  const err = document.getElementById('t-ref-err');
  const result = document.getElementById('result');

  function show(ref) {
    const order = SS.orders.find(ref);
    if (!order) {
      err.textContent = 'We couldn’t find ' + ref + '. Check the reference in your WhatsApp message, or try the demo order SSG-240718.';
      err.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    err.hidden = true;
    result.innerHTML = '<div class="card card--pad" style="margin-top:22px">' +
      '<div class="order__top"><strong class="num">' + SS.esc(order.ref) + '</strong><span class="status" style="--c:' + order.color + '">' + SS.esc(order.status.toUpperCase()) + '</span></div>' +
      '<p class="order__items" style="margin-top:6px">' + SS.esc(order.items) + ' - <span class="num">' + SS.money(order.total) + '</span></p>' +
      '<hr class="divider">' +
      '<ol class="timeline">' + order.steps.map((s) => '<li class="' + (s.done ? 'is-done' : '') + '"><i>' + (s.done ? SS.ic('check') : '') + '</i>' +
        '<div><strong>' + SS.esc(s.title) + '</strong><span>' + SS.esc(s.sub) + '</span></div></li>').join('') + '</ol>' +
      (order.message ? '<a class="btn btn--outline btn--block" target="_blank" rel="noopener" href="' + SS.esc(SS.waUrl(order.message)) + '">Send this order on WhatsApp again</a>' : '') + '</div>';
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!SS.validate(form)) return;
    show(input.value.trim().toUpperCase().replace(/\s+/g, ''));
  });

  const ref = SS.query().get('ref');
  if (ref) { input.value = ref; show(ref.toUpperCase()); }
}());
