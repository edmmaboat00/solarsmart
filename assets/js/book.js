/* Installer booking, sent to the shop as a WhatsApp message. ?service=Site%20survey preselects the service. */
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
    const f = form.elements;
    SS.sendWhatsApp(SS.waText('Booking request', [
      ['Service', f.service.value],
      ['Preferred visit', f.when.value],
      ['Phone', SS.localPhone(f.phone.value)],
      ['Location', f.location.value],
      ['Notes', f.notes.value]
    ]), {
      html: 'Your <strong>' + SS.esc(f.service.value.toLowerCase()) + '</strong> request is typed out and ready. We receive it once you press send, then reply to confirm a technician and visit time.'
    }).then(() => { form.reset(); });
  });
}());
