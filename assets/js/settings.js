/* Settings: notification switches are remembered in this browser. */
(function () {
  const KEY = 'ss.settings.v1';
  const prefs = Object.assign({ orders: true, tips: true }, SS.load(KEY, {}));
  document.querySelectorAll('[data-setting]').forEach((sw) => {
    sw.checked = !!prefs[sw.dataset.setting];
    sw.addEventListener('change', () => {
      prefs[sw.dataset.setting] = sw.checked;
      SS.save(KEY, prefs);
      SS.toast(sw.closest('.set-row').querySelector('strong').textContent + (sw.checked ? ' on' : ' off'));
    });
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-soon]');
    if (b) SS.toast(b.querySelector('strong').textContent + ' is coming soon.');
  });
}());
