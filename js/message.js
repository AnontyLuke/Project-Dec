/* Birthday message screen. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, $ = u.$;
  const m = C.birthdayMessage || {};
  const title = $('#msg-title'), body = $('#msg-body'), sign = $('#msg-sign');

  title.textContent = u.fmt(m.title);
  (m.paragraphs || []).forEach((t, i) => {
    const p = document.createElement('p');
    p.textContent = u.fmt(t);
    p.style.animationDelay = 0.5 + i * 0.7 + 's';
    body.appendChild(p);
  });
  sign.textContent = u.fmt(m.signature);
  sign.style.animationDelay = 0.5 + (m.paragraphs || []).length * 0.7 + 's';

  $('#btn-msg-next').addEventListener('click', () => App.screens.show('videos'));
})();
