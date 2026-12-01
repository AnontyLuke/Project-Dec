/* Screen manager: open → cake → message → videos → letter → extras. */
(function () {
  'use strict';
  const App = window.App, u = App.util, T = u.T;
  const ORDER = ['open', 'cake', 'message', 'videos', 'letter', 'extras'];
  const NAV = [
    ['message', '💌', 'navMessage'],
    ['videos', '🎁', 'navVideos'],
    ['letter', '💗', 'navLetter'],
    ['extras', '✨', 'navExtras']
  ];
  const hooks = {};
  let current = null;
  const nav = u.$('#nav');

  const el = (id) => document.getElementById('screen-' + id);

  NAV.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.go = n[0];
    b.innerHTML = '<span class="ni" aria-hidden="true">' + n[1] + '</span><span class="nl"></span>';
    b.querySelector('.nl').textContent = T(n[2]);
    b.addEventListener('click', () => show(n[0]));
    nav.appendChild(b);
  });

  function show(id) {
    if (ORDER.indexOf(id) < 0) return;
    const prev = current;
    current = id;
    ORDER.forEach((s) => {
      const e = el(s);
      if (!e) return;
      const on = s === id;
      u.show(e, on);
      e.classList.toggle('active', on);
    });
    const showNav = ORDER.indexOf(id) >= 2;
    u.show(nav, showNav);
    document.body.classList.toggle('has-nav', showNav);
    u.$$('button', nav).forEach((b) => {
      if (b.dataset.go === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
    const h = el(id).querySelector('h1, h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    (hooks[id] || []).forEach((f) => f(prev));
  }

  App.screens = {
    show,
    current: () => current,
    next() {
      const i = ORDER.indexOf(current);
      if (i >= 0 && i < ORDER.length - 1) show(ORDER[i + 1]);
    },
    on(id, fn) { (hooks[id] = hooks[id] || []).push(fn); }
  };
})();
