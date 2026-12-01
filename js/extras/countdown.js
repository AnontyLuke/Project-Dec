/* Extra (a): live "time since our long distance began" counter. Remove this file + #extra-countdown to drop it. */
(function () {
  'use strict';
  const root = document.getElementById('extra-countdown');
  if (!root) return;
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T;
  const start = new Date(C.distanceSince);
  if (isNaN(start.getTime())) { root.remove(); return; }

  const dateText = u.fmt(T('sinceLabel')) + ' ' + start.toLocaleDateString(undefined, {
    month: 'long', day: 'numeric', year: 'numeric'
  });
  root.className = 'extra card';
  root.innerHTML =
    '<h3 class="extra-title"></h3><p class="extra-sub"></p>' +
    '<div class="count" role="timer">' +
    '<div><b data-k="d">0</b><span data-k="dl"></span></div>' +
    '<div><b data-k="h">0</b><span data-k="hl"></span></div>' +
    '<div><b data-k="m">0</b><span data-k="ml"></span></div></div>';
  root.querySelector('.extra-title').textContent = T('countdownTitle');
  root.querySelector('.extra-sub').textContent = dateText;
  const q = (k) => root.querySelector('[data-k="' + k + '"]');
  q('dl').textContent = T('countdownDays');
  q('hl').textContent = T('countdownHours');
  q('ml').textContent = T('countdownMins');

  function tick() {
    const mins = Math.max(0, Math.floor((Date.now() - start.getTime()) / 60000));
    q('d').textContent = Math.floor(mins / 1440);
    q('h').textContent = Math.floor((mins % 1440) / 60);
    q('m').textContent = mins % 60;
  }
  setInterval(tick, 1000);
  tick();
})();
