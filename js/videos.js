/* Gift boxes generated from config.videos; each opens a text pop-up. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$;
  const grid = $('#video-grid'), progress = $('#video-progress'), modal = $('#video-modal'),
        titleEl = $('#video-title'), wrap = $('#video-wrap'), missing = $('#video-missing'),
        closeBtn = $('#video-close');
  const list = C.videos || [];
  const opened = new Set(); // session memory only
  let lastCard = null, clipAudio = null, clipTimer = 0;

  const BOX =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<rect class="b" x="10" y="28" width="44" height="28" rx="5"/>' +
    '<rect class="r" x="29" y="28" width="6" height="28"/>' +
    '<path class="heart" d="M32 50 C26 44 22 41 25 37 C27 35 30 36 32 39 C34 36 37 35 39 37 C42 41 38 44 32 50 Z"/>' +
    '<g class="lid"><rect class="b2" x="6" y="19" width="52" height="13" rx="5"/>' +
    '<rect class="r" x="29" y="19" width="6" height="13"/>' +
    '<path class="r" d="M32 19 C22 3 10 11 22 18 Z"/><path class="r" d="M32 19 C42 3 54 11 42 18 Z"/></g>' +
    '</svg>';

  function updateProgress() {
    progress.textContent = T('videosProgress')
      .replace('{n}', opened.size)
      .replace('{total}', list.length);
  }

  function markOpened(i, card) {
    opened.add(i);
    card.classList.add('opened');
    updateProgress();
  }

  list.forEach((v, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'vcard g' + (i % 5);
    card.setAttribute('aria-label', T('videoOpenLabel').replace('{n}', i + 1).replace('{title}', u.fmt(v.title)));
    card.innerHTML = '<span class="vart">' + BOX + '</span><span class="vnum">' + (i + 1) + '</span><span class="vtitle"></span>';
    card.querySelector('.vtitle').textContent = u.fmt(v.title);
    card.addEventListener('click', () => open(i, card));
    grid.appendChild(card);
  });
  updateProgress();

  // Audio-only clip (e.g. gift 7): plays clip.length seconds starting at clip.start, then stops.
  function startClip(c) {
    stopClip();
    const a = new Audio(c.file);
    clipAudio = a;
    App.audio.suspend();
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = c.start || 0; } catch (e) { /* ignore */ } }, { once: true });
    a.addEventListener('error', () => {
      if (clipAudio !== a) return;
      const p = document.createElement('p');
      p.className = 'gift-msg';
      p.textContent = '(The song file ' + c.file + ' is missing.)';
      wrap.appendChild(p);
    });
    const pr = a.play();
    if (pr && pr.catch) pr.catch(() => {});
    clipTimer = setTimeout(stopClip, (c.length || 60) * 1000 + 500);
    a.addEventListener('timeupdate', () => {
      if (a.currentTime >= (c.start || 0) + (c.length || 60)) stopClip();
    });
  }
  function stopClip() {
    clearTimeout(clipTimer);
    if (!clipAudio) return;
    const a = clipAudio;
    clipAudio = null;
    a.pause();
    a.removeAttribute('src');
    a.load();
    App.audio.resume();
  }

  function open(i, card) {
    const v = list[i];
    lastCard = card;
    titleEl.textContent = u.fmt(v.title);
    u.show(missing, false);
    wrap.textContent = '';
    const render = (text) => {
      wrap.textContent = '';
      String(u.fmt(text || '')).split(/\n\s*\n/).forEach((t) => {
        const p = document.createElement('p');
        p.className = 'gift-msg';
        p.textContent = t;
        wrap.appendChild(p);
      });
    };
    const bundled = (window.TEXTS || {})[v.file];
    render(bundled && bundled.trim() ? bundled : v.message);
    // Text comes from assets/text/NN.txt via js/texts-data.js (run update-texts.py after edits); over http(s) the live .txt is used too
    if (v.file && window.fetch) {
      fetch(v.file, { cache: 'no-store' })
        .then((r) => (r.ok ? r.text() : ''))
        .then((t) => { if (t && t.trim() && lastCard === card && !modal.hasAttribute('hidden')) render(t); })
        .catch(() => {});
    }
    if (v.clip && v.clip.file) startClip(v.clip);
    markOpened(i, card);
    u.show(modal, true);
    document.body.classList.add('modal-open');
    closeBtn.focus();
  }

  function close() {
    if (modal.hasAttribute('hidden')) return;
    stopClip();
    wrap.textContent = '';
    u.show(modal, false);
    document.body.classList.remove('modal-open');
    if (lastCard) lastCard.focus();
  }

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  $('#btn-videos-next').addEventListener('click', () => App.screens.show('letter'));
})();
