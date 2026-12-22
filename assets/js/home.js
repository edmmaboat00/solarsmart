/* Home: featured product strip. */
SS.ready.then(function () {
  const strip = document.getElementById('featured');
  strip.innerHTML = SS.D.products.filter((p) => p.featured).map(SS.productCard).join('');
});
