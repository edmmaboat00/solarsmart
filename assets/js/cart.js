/* Cart: line items with quantity steppers and an order summary. */
SS.ready.then(function () {
  const root = document.getElementById('cart');
  const title = document.querySelector('.topbar__title');

  function thumb(p) {
    const cat = SS.category(p.category);
    return '<span class="cart-line__img" style="background:' + cat.tint + '">' + SS.productImg(p) + '</span>';
  }

  function render() {
    const lines = SS.cart.lines();
    const count = SS.cart.count();
    if (title) title.textContent = 'Your cart (' + count + ')';
    if (!lines.length) {
      root.innerHTML = '<div class="empty"><span class="avatar">' + SS.ic('shopping_bag') + '</span><h2>Your cart is empty</h2>' +
        '<p>Browse verified solar equipment and complete packages.</p>' +
        '<div class="row" style="margin-top:10px;flex-wrap:wrap;justify-content:center"><a class="btn" href="shop.html">Shop products</a><a class="btn btn--outline" href="calculator.html">Size a system first</a></div></div>';
      return;
    }
    const total = SS.cart.total();
    root.innerHTML = '<div class="two-col"><section class="card" aria-label="Items in your cart">' +
      lines.map((x) => {
        const p = x.product;
        const name = p.custom ? SS.esc(p.name) : '<a href="' + SS.productUrl(p) + '">' + SS.esc(p.name) + '</a>';
        return '<div class="cart-line">' + thumb(p) + '<div class="cart-line__body"><strong>' + name + '</strong>' +
          '<div class="cart-line__spec">' + SS.esc(p.spec) + '</div>' +
          '<div class="cart-line__unit num">' + SS.money(p.price) + '</div>' +
          '<div class="qty"><button type="button" data-qty="-1" data-id="' + p.id + '" aria-label="Remove one ' + SS.esc(p.name) + '">' + SS.ic('remove') + '</button>' +
          '<output aria-label="Quantity">' + x.qty + '</output>' +
          '<button type="button" data-qty="1" data-id="' + p.id + '" aria-label="Add one more ' + SS.esc(p.name) + '">' + SS.ic('add') + '</button>' +
          '<span class="line-total num">' + SS.money(p.price * x.qty) + '</span></div></div>' +
          '<button class="remove-btn" type="button" data-remove="' + p.id + '" aria-label="Remove ' + SS.esc(p.name) + ' from cart">' + SS.ic('delete') + '</button></div>';
      }).join('') +
      '</section><aside class="stack"><div class="card card--pad summary">' +
      '<div class="sum-row"><span>Subtotal</span><span class="num">' + SS.money(total) + '</span></div>' +
      '<div class="sum-row"><span>Delivery</span><span>Calculated at checkout</span></div>' +
      '<div class="sum-row"><span>Installation</span><span>Optional</span></div>' +
      '<div class="sum-row sum-row--total"><span>Total</span><span class="num">' + SS.money(total) + '</span></div></div>' +
      '<a class="btn btn--block" href="checkout.html">Proceed to checkout</a>' +
      '<a class="btn btn--outline btn--block" href="shop.html">Continue shopping</a></aside></div>';
  }

  root.addEventListener('click', (e) => {
    const q = e.target.closest('[data-qty]');
    if (q) { SS.cart.change(q.dataset.id, Number(q.dataset.qty)); return; }
    const r = e.target.closest('[data-remove]');
    if (r) {
      const line = SS.cart.lines().find((x) => x.product.id === r.dataset.remove);
      SS.cart.remove(r.dataset.remove);
      if (line) SS.toast(line.product.name + ' removed');
    }
  });
  SS.on((what) => { if (what === 'cart') render(); });
  render();
});
