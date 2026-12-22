/* Solar sizing engine, ported line for line from SolarEngine.calculate in lib/core.dart
   so the website and the Android app recommend the same system for the same inputs.
   Each load: { watts, quantity, hours, nightShare, surge }. */
(function (root) {
  var PANEL_WATTS = 550;

  function roundUp(n, step) {
    return Math.ceil(n / step) * step;
  }

  function sum(loads, fn) {
    return loads.reduce(function (s, x) { return s + fn(x); }, 0);
  }

  function wh(x) { return x.watts * x.quantity * x.hours; }

  function calculate(loads, opts) {
    opts = opts || {};
    var sunHours = opts.sunHours == null ? 5.2 : opts.sunHours;
    var backupHours = opts.backupHours == null ? 8 : opts.backupHours;
    var chemistry = opts.chemistry || 'LiFePO4';

    var dailyWh = sum(loads, wh);
    var connected = sum(loads, function (x) { return x.watts * x.quantity; });
    var surgePeak = sum(loads, function (x) { return x.watts * x.quantity * x.surge; });
    var simultaneous = Math.max(connected * 0.72, surgePeak * 0.55);
    var inverterKva = roundUp(Math.max(1, simultaneous * 1.3 / 800), 0.5);
    var nightWh = sum(loads, function (x) { return wh(x) * x.nightShare; });
    var requiredBackupWh = Math.max(nightWh, dailyWh * backupHours / 24);
    var dod = chemistry === 'LiFePO4' ? 0.9 : chemistry === 'Gel' ? 0.5 : 0.55;
    var batteryKwh = roundUp(Math.max(1.28, requiredBackupWh / dod / 0.9 / 1000), 0.64);
    var arrayWatts = dailyWh / Math.max(3.5, sunHours) / 0.78 * 1.15;
    var panelCount = Math.max(1, Math.ceil(arrayWatts / PANEL_WATTS));
    var arrayKw = panelCount * PANEL_WATTS / 1000;
    var voltage = inverterKva <= 1.5 ? 12 : inverterKva <= 3 ? 24 : 48;
    var controller = roundUp(arrayKw * 1000 / voltage * 1.25, 10);
    var price = panelCount * 2350 + inverterKva * 2600 + batteryKwh * 4100 + 4800;

    return {
      dailyKwh: dailyWh / 1000,
      monthlyKwh: dailyWh * 30 / 1000,
      connectedWatts: connected,
      peakWatts: simultaneous,
      inverterKva: inverterKva,
      panelCount: panelCount,
      panelWatts: PANEL_WATTS,
      arrayKw: arrayKw,
      batteryKwh: batteryKwh,
      controllerAmps: controller,
      systemVoltage: voltage,
      roofArea: panelCount * 2.6,
      backupHours: backupHours,
      basePrice: price
    };
  }

  var api = { calculate: calculate, roundUp: roundUp };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SolarEngine = api;
}(this));
