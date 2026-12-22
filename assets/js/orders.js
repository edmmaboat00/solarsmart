/* Orders list: orders placed in this browser first, then the demo account's history. */
(function () {
  document.getElementById('orders').innerHTML = SS.orders.all().map((o) =>
    '<article class="card order"><div class="order__top"><strong class="num">' + SS.esc(o.ref) + '</strong>' +
    '<span class="status" style="--c:' + o.color + '">' + SS.esc(o.status) + '</span></div>' +
    '<div class="order__items">' + SS.esc(o.items) + '</div>' +
    '<div class="order__foot"><strong class="num">' + SS.money(o.total) + '</strong>' +
    '<a class="btn btn--text" href="track.html?ref=' + encodeURIComponent(o.ref) + '">View details</a></div></article>').join('');
}());
