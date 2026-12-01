/* Letter: animated envelope, then the letter on template pages you can turn (or a handwritten image).
   The text comes from assets/letter/letter.txt (falls back to CONFIG.letter.text).
   In the text file: a blank line starts a new paragraph, and a line with just --- forces a new page. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$;
  const L = C.letter || {};
  const env = $('#envelope'), paper = $('#letter-paper'), body = $('#letter-body'),
        title = $('#letter-title'), sign = $('#letter-sign'), fold = $('#letter-fold'),
        textEl = $('.paper-text'), pageEl = $('.paper-scroll'), nav = $('#letter-nav'),
        prevBtn = $('#letter-prev'), nextBtn = $('#letter-nextpage'), count = $('#letter-count');

  let raw = L.text || '';
  let pages = [{ items: [], sign: true }], cur = 0, ready = false;

  function addLines(parent, text) {
    String(text).split('\n').forEach((line, i) => {
      if (i) parent.appendChild(document.createElement('br'));
      parent.appendChild(document.createTextNode(line));
    });
  }

  /* ---- Pages ---- */
  function parse(text) {
    const out = [];
    let buf = [];
    const flush = () => { if (buf.length) { out.push({ t: buf.join('\n').trim() }); buf = []; } };
    u.fmt(text).replace(/\r\n?/g, '\n').split('\n').forEach((line) => {
      if (/^\s*-{3,}\s*$/.test(line)) { flush(); out.push({ brk: true }); }
      else if (!line.trim()) flush();
      else buf.push(line);
    });
    flush();
    return out;
  }

  function fill(items, withTitle, withSign) {
    body.textContent = '';
    items.forEach((t) => {
      const p = document.createElement('p');
      addLines(p, t);
      body.appendChild(p);
    });
    title.hidden = !withTitle;
    sign.hidden = !withSign;
  }
  const fits = () => textEl.scrollHeight <= textEl.clientHeight + 1;

  /* Pages are filled word by word until the next word would not fit inside the template border, so nothing is ever
     cut off. The text size is CONFIG.letter.fontPx (default 17). A line with just --- still forces a page break. */
  const BASE_PX = L.fontPx || 17;
  const probe = (items, withTitle, withSign) => {
    body.style.fontSize = BASE_PX + 'px';
    fill(items, withTitle, withSign);
    return fits();
  };

  function paginate() {
    const out = [];
    let page = [], cur = [];
    const endPage = () => {
      if (cur.length) { page.push(cur.join(' ')); cur = []; }
      if (page.length) { out.push({ items: page, sign: false }); page = []; }
    };
    parse(raw).forEach((part) => {
      if (part.brk) { endPage(); return; }
      part.t.split(/\s+/).forEach((w) => {
        if (probe(page.concat([cur.concat(w).join(' ')]), out.length === 0, false) || (!cur.length && !page.length)) {
          cur.push(w);
        } else {
          endPage();
          cur = [w];
        }
      });
      if (cur.length) { page.push(cur.join(' ')); cur = []; }
    });
    endPage();
    if (!out.length) out.push({ items: [], sign: true });
    const last = out[out.length - 1];
    if (probe(last.items, out.length === 1, true)) last.sign = true;
    else out.push({ items: [], sign: true });
    pages = out;
  }

  // shrink the font only if a page still doesn't fit (e.g. the signature page)
  function fitFont() {
    let px = BASE_PX;
    body.style.fontSize = px + 'px';
    while (!fits() && px > 9) { px -= 0.5; body.style.fontSize = px + 'px'; }
  }

  function show(i, dir) {
    cur = u.clamp(i, 0, pages.length - 1);
    const pg = pages[cur];
    fill(pg.items, cur === 0, pg.sign);
    fitFont();
    textEl.scrollTop = 0;
    count.textContent = (cur + 1) + ' / ' + pages.length;
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === pages.length - 1;
    u.show(nav, pages.length > 1);
    if (dir && !u.reducedMotion() && textEl.animate) {
      textEl.animate(
        [{ opacity: 0, transform: 'translateX(' + (dir * 36) + 'px)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, easing: 'ease-out' }
      );
    }
  }
  const turn = (d) => { const n = cur + d; if (ready && n >= 0 && n < pages.length) show(n, d); };

  async function layout(keepRatio) {
    if (L.mode === 'image' && L.image && body.querySelector('.letter-img')) return;
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* ignore */ } }
    const ratio = pages.length > 1 ? cur / (pages.length - 1) : 0;
    paginate();                                   // first pass also makes the browser load the letter font
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* ignore */ } }
    paginate();                                   // second pass measures with the real font
    ready = true;
    show(keepRatio ? Math.round(ratio * (pages.length - 1)) : 0);
  }

  /* ---- Setup ---- */
  function renderImage() {
    const img = new Image();
    img.alt = u.fmt(L.imageAlt || 'A handwritten letter');
    img.className = 'letter-img';
    img.addEventListener('error', () => { img.remove(); title.hidden = false; sign.hidden = false; layout(false); });
    img.src = L.image;
    body.textContent = '';
    body.appendChild(img);
    title.hidden = true;
    sign.hidden = true;
    u.show(nav, false);
  }

  title.textContent = u.fmt(L.title);
  addLines(sign, u.fmt(L.signature));
  if (L.mode === 'image' && L.image) renderImage();

  // letter.txt: bundled copy in js/texts-data.js (run update-texts.py after edits), then the live file over http(s)
  const bundledLetter = (window.TEXTS || {})[L.file];
  if (bundledLetter && bundledLetter.trim()) raw = bundledLetter;
  if (L.file && window.fetch) {
    fetch(L.file, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => { if (t && t.trim()) raw = t; })
      .catch(() => { /* keep the text from config.js */ });
  }

  async function openLetter() {
    if (env.classList.contains('open')) return;
    env.classList.add('open');
    env.setAttribute('aria-expanded', 'true');
    await u.sleep(u.reducedMotion() ? 0 : 900);
    paper.classList.add('show');
    paper.removeAttribute('aria-hidden');
    document.body.classList.add('modal-open');
    paper.focus({ preventScroll: true });
    layout(false);
  }
  function closeLetter() {
    paper.classList.remove('show');
    paper.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    env.classList.remove('open');
    env.setAttribute('aria-expanded', 'false');
    env.focus({ preventScroll: true });
  }

  env.addEventListener('click', openLetter);
  fold.addEventListener('click', closeLetter);
  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));
  document.addEventListener('keydown', (e) => {
    if (!paper.classList.contains('show')) return;
    if (e.key === 'Escape') closeLetter();
    else if (e.key === 'ArrowRight' || e.key === 'PageDown') turn(1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1);
  });

  // swipe to turn the page
  let sx = null, sy = null;
  pageEl.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  pageEl.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  });
  pageEl.addEventListener('pointercancel', () => { sx = sy = null; });

  let rt = 0;
  window.addEventListener('resize', () => {
    if (!paper.classList.contains('show')) return;
    clearTimeout(rt);
    rt = setTimeout(() => layout(true), 200);
  });

  $('#btn-letter-next').addEventListener('click', () => App.screens.show('extras'));
})();
