/* Installer booking. ?service=Site%20survey preselects the service. */
(function () {
  const form = document.getElementById('book');
  const wanted = SS.query().get('service');
  if (wanted) {
    const opt = Array.from(form.elements.service.options).find((o) => o.value.toLowerCase() === wanted.toLowerCase());
    if (opt) opt.selected = true;
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!SS.validate(form)) return;
    SS.dialog({
      title: 'Booking request received',
      html: '<p>We will confirm a technician and visit time for your <strong>' + SS.esc(form.elements.service.value.toLowerCase()) + '</strong> by phone.</p>'
    }).then(() => { form.reset(); });
  });
}());
