/* Product details: product.html?id=<slug> (a #<slug> hash also works). */
SS.ready.then(function () {
  const q = SS.query();
  const p = SS.bySlug(q.get('id') || q.hash);
  const root = document.getElementById('product');
  const title = document.querySelector('.topbar__title');

  if (!p) {
    document.getElementById('related-wrap').hidden = true;
    root.innerHTML = '<div class="empty"><span class="avatar">' + SS.ic('inventory_2') + '</span><h1 class="h2">We couldn’t find that product</h1>' +
      '<p>It may have been renamed or sold out. Browse the shop for current stock.</p><a class="btn" href="shop.html">Go to the shop</a></div>';
    return;
  }

  const cat = SS.category(p.category);
  document.title = p.name + ' | SolarSmart Ghana';
  if (title) title.textContent = p.category;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = p.name + ' (' + p.spec + '), ' + SS.money(p.price) + ' with a ' + p.warranty + ' warranty. Delivery across Ghana from SolarSmart.';

  const fact = (icon, label, value) => '<div class="fact"><span class="avatar">' + SS.ic(icon) + '</span><div><strong>' + label + '</strong>' + SS.esc(value) + '</div></div>';
  const saved = SS.wish.has(p.id);
  const soldOut = p.stock <= 0;
  const actions = soldOut
    ? '<button class="btn btn--outline" type="button" disabled>Sold out</button><a class="btn" href="quote.html">Ask when it’s back</a>'
    : '<button class="btn btn--outline" type="button" data-buy="cart">Add to cart</button><button class="btn" type="button" data-buy="now">Buy now</button>';
  const about = p.description
    ? '<h3>About this product</h3>' + p.description.split(/\n\s*\n/).map((para) => '<p style="margin-top:8px">' + SS.esc(para.trim()).replace(/\n/g, '<br>') + '</p>').join('')
    : '<h3>Built for dependable everyday energy</h3><p style="margin-top:8px">Verified equipment selected for Ghanaian conditions. Every order includes compatibility guidance and access to our local support team.</p>';

  root.innerHTML = '<div class="pd">' +
    '<div class="pd__media" style="background:' + cat.tint + '">' + SS.productImg(p, true) +
      '<button class="wish-btn" type="button" data-wish="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove from' : 'Save to') + ' wishlist: ' + SS.esc(p.name) + '">' + SS.ic(saved ? 'favorite:fill' : 'favorite') + '</button></div>' +
    '<div>' +
      '<div class="pd__head"><a class="pill-tag" href="' + SS.shopUrl(cat) + '">' + SS.esc(p.category) + '</a><span class="spacer"></span>' + SS.ic('star:fill') + '<span>' + p.rating + ' (86 reviews)</span></div>' +
      '<h1>' + SS.esc(p.name) + '</h1>' +
      '<div class="pd__price num">' + SS.money(p.price) + '</div>' +
      (p.oldPrice ? '<div class="pd__old num">' + SS.money(p.oldPrice) + '</div>' : '') +
      '<p class="pd__spec">' + SS.esc(p.spec) + '</p>' +
      '<div class="pd__actions">' + actions + '</div>' +
      '<hr class="divider">' +
      about +
      '<div class="facts" style="margin-top:12px">' +
        fact('verified', 'Warranty', p.warranty) +
        fact('inventory_2', 'Availability', soldOut ? 'Sold out' : p.stock + ' units in stock') +
        fact('local_shipping', 'Delivery', 'Accra 1-2 days - Nationwide available') +
        fact('replay', 'Returns', '7-day eligible returns') +
      '</div>' +
      '<div style="margin-top:16px">' +
        '<details class="acc"><summary>Technical specifications' + SS.ic('expand_more') + '</summary>' +
          '<div class="acc__row">Primary specification<b>' + SS.esc(p.spec) + '</b></div>' +
          '<div class="acc__row">Warranty<b>' + SS.esc(p.warranty) + '</b></div>' +
          '<div class="acc__row">Quality check<b>Verified</b></div></details>' +
        '<details class="acc"><summary>Compatible accessories' + SS.ic('expand_more') + '</summary>' +
          '<div class="acc__row">' + SS.ic('check_circle') + 'Solar cable and protection kit</div>' +
          '<div class="acc__row">' + SS.ic('check_circle') + 'Professional installation <a href="book.html" style="margin-left:auto">Book</a></div></details>' +
      '</div>' +
    '</div>' +
  '</div>' +
  '<div class="mobile-actions">' + actions + '</div>';

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b) return;
    SS.cart.add(p);
    if (b.dataset.buy === 'now') location.href = 'cart.html';
    else SS.toast('Added to cart');
  });

  const related = SS.D.products.filter((x) => x.id !== p.id && x.category === p.category)
    .concat(SS.D.products.filter((x) => x.id !== p.id && x.category !== p.category && x.featured))
    .slice(0, 4);
  document.getElementById('related').innerHTML = related.map(SS.productCard).join('');
});
