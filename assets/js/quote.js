/* Quote request, sent to the shop as a WhatsApp message: offers to attach the latest calculator result saved by calculator.js. */
(function () {
  const form = document.getElementById('quote');
  const calc = SS.load('ss.calc.v1', null);
  const r = calc && calc.result;
  if (r) {
    document.getElementById('q-include-wrap').hidden = false;
    document.getElementById('q-result').textContent = r.dailyKwh.toFixed(1) + ' kWh/day - ' + SS.trimNum(r.inverterKva, 2) + ' kVA inverter, ' +
      r.panelCount + ' × 550W panels, ' + SS.trimNum(r.batteryKwh, 2) + ' kWh ' + calc.chemistry + ' - ' + calc.region;
    document.getElementById('q-message').placeholder = 'My calculator estimate is ' + r.dailyKwh.toFixed(1) + ' kWh/day.';
  } else {
    document.getElementById('q-no-result').hidden = false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!SS.validate(form)) return;
    const ref = 'SSG-Q-' + String(Date.now()).slice(-4);
    const quotes = SS.load('ss.quotes.v1', []);
    quotes.unshift({ ref, project: form.elements.project.value, at: Date.now() });
    SS.save('ss.quotes.v1', quotes);
    const f = form.elements;
    SS.sendWhatsApp(SS.waText('Quote request ' + ref, [
      ['Project', f.project.value],
      ['Name', f.name.value],
      ['Phone', SS.localPhone(f.phone.value)],
      ['Email', f.email.value],
      ['What to power', f.message.value],
      ['Calculator result', r && f.include.checked ? document.getElementById('q-result').textContent : '']
    ]), {
      html: 'Your request <span class="ref">' + ref + '</span> is typed out and ready. An advisor receives it once you press send, then replies on WhatsApp.'
    }).then(() => { form.reset(); });
  });
}());
