/* Boot: fill static text from config, wire the opening gift, decorate. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util;

  document.title = u.fmt(C.pageTitle);
  u.$$('[data-text]').forEach((el) => { el.textContent = u.T(el.dataset.text); });
  u.$$('[data-aria]').forEach((el) => { el.setAttribute('aria-label', u.T(el.dataset.aria)); });
  u.$$('[data-placeholder]').forEach((el) => { el.placeholder = u.T(el.dataset.placeholder); });

  // Floating hearts in the background (CSS hides them for reduced motion)
  const bg = u.$('.bg-hearts');
  for (let i = 0; i < 9; i++) {
    const s = document.createElement('span');
    s.textContent = i % 3 ? '💗' : '✨';
    s.style.left = (i * 11 + 4) % 96 + '%';
    s.style.fontSize = 14 + ((i * 7) % 14) + 'px';
    s.style.animationDuration = 14 + ((i * 3) % 9) + 's';
    s.style.animationDelay = -((i * 5) % 14) + 's';
    bg.appendChild(s);
  }

  u.$('#gift-btn').addEventListener('click', () => {
    App.audio.start(); // inside the tap so iOS allows playback
    App.screens.show('cake');
  });

  App.screens.show('open');
})();
