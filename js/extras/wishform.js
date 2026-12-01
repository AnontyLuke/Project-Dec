/* Extra (d): "make a wish again" button that reopens the wish popup (wishmail.js).
   Hidden unless CONFIG.wishMail is set up. Remove this file + #extra-wish to drop it. */
(function () {
  'use strict';
  const root = document.getElementById('extra-wish');
  if (!root) return;
  const App = window.App, T = App.util.T;
  if (!App.mail || !App.mail.enabled) { root.remove(); return; }

  root.className = 'extra card wishagain';
  root.innerHTML = '<h3 class="extra-title"></h3><button type="button" class="btn"></button>';
  root.querySelector('.extra-title').textContent = T('wishAgainTitle');
  const btn = root.querySelector('button');
  btn.textContent = T('wishAgainBtn');
  btn.addEventListener('click', () => App.wishmail.ask(null, true));
})();
