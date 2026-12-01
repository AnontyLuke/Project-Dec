/* Feeding: cartoon (or photo) avatar; drag the slice to its mouth. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$;
  const svg = $('#scene'), layerCake = $('#layer-cake'), layerFeed = $('#layer-feed'),
        avatarG = $('#avatar'), slice = $('#feedSlice'), heartsG = $('#hearts'),
        arrow = $('#feedArrow');

  const BASE = { x: 180, y: 360 };          // slice centre when resting on the plate
  const SLICE_CENTRE = { x: 0, y: 0 };      // the wedge is drawn centred on its own origin
  const R_OPEN = 58, R_DROP = 46;           // small enough that the rest of the face can be smeared

  let M = { x: 180, y: 178 };               // mouth centre
  let photo = false, smile = null, openEl = null, tongue = null, smudges = null, lastSmear = null;
  const FACE = { x: 180, y: 140, r: 88 };
  let sz = 1;                               // slice size left after smearing (1 = whole slice)
  let cx = BASE.x, cy = BASE.y, locked = true, wiggle = false, offX = 0, offY = 0, onDone = null;
  let built = false;

  function setSlice(x, y, s) {
    cx = x; cy = y;
    slice.setAttribute('transform',
      'translate(' + x + ' ' + y + ') scale(' + ((s || 1) * sz) + ') translate(' + -SLICE_CENTRE.x + ' ' + -SLICE_CENTRE.y + ')');
  }

  function mouth(state) {
    if (!openEl) return;
    const closed = state === 'closed';
    if (smile) u.show(smile, closed);
    u.show(openEl, !closed);
    u.show(tongue, !closed);
    const dims = { open: [20, 25], chew1: [14, 9], chew2: [18, 19] }[state];
    if (dims) {
      openEl.setAttribute('rx', dims[0]);
      openEl.setAttribute('ry', dims[1]);
      tongue.setAttribute('rx', dims[0] * 0.6);
      tongue.setAttribute('ry', dims[1] * 0.35);
      tongue.setAttribute('cy', M.y + dims[1] * 0.45);
    }
  }

  function buildAvatar(forceCartoon) {
    const av = C.avatar || {};
    avatarG.textContent = '';
    photo = !forceCartoon && av.type === 'photo' && !!av.photo;
    const skin = av.skin || '#f3c9a5', hair = av.hair || '#3b2a28', shirt = av.shirt || '#b8d8f0';
    const S = u.svg;

    S('path', { d: 'M52 310 Q52 238 128 226 L232 226 Q308 238 308 310 Z', fill: shirt }, avatarG);
    S('rect', { x: 158, y: 205, width: 44, height: 34, rx: 10, fill: skin }, avatarG);

    if (photo) {
      M = { x: 90 + (av.mouthX == null ? 0.5 : av.mouthX) * 180, y: 50 + (av.mouthY == null ? 0.72 : av.mouthY) * 180 };
      S('circle', { cx: 180, cy: 140, r: 94, fill: '#fff' }, avatarG);
      const img = S('image', {
        x: 90, y: 50, width: 180, height: 180,
        preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#clipAvatar)'
      }, avatarG);
      img.setAttribute('href', av.photo);
      img.addEventListener('error', () => { buildAvatar(true); mouth('closed'); });
      S('circle', { cx: 180, cy: 140, r: 90, fill: 'none', stroke: '#fff', 'stroke-width': 6 }, avatarG);
      // cake smears land on the face (under the mouth)
      smudges = S('g', { 'clip-path': 'url(#clipAvatar)', 'pointer-events': 'none' }, avatarG);
      // default big open grin ("D" smile) while the mouth is closed
      smile = S('g', {}, avatarG);
      const gx = M.x, gy = M.y - 6, gw = 30;
      S('path', {
        d: 'M' + (gx - gw) + ' ' + gy + ' H' + (gx + gw) + ' Q' + (gx + gw) + ' ' + (gy + 36) + ' ' + gx + ' ' + (gy + 36) +
           ' Q' + (gx - gw) + ' ' + (gy + 36) + ' ' + (gx - gw) + ' ' + gy + ' Z',
        fill: '#7a2e3a', stroke: '#4a1520', 'stroke-width': 3, 'stroke-linejoin': 'round'
      }, smile);
      S('path', {
        d: 'M' + (gx - gw + 3) + ' ' + (gy + 2) + ' H' + (gx + gw - 3) + ' V' + (gy + 11) + ' H' + (gx - gw + 3) + ' Z', fill: '#fff'
      }, smile);
      S('ellipse', { cx: gx, cy: gy + 29, rx: 15, ry: 6, fill: '#f48ba0' }, smile);
    } else {
      M = { x: 180, y: 180 };
      S('circle', { cx: 180, cy: 132, r: 94, fill: hair }, avatarG);
      S('circle', { cx: 100, cy: 148, r: 12, fill: skin }, avatarG);
      S('circle', { cx: 260, cy: 148, r: 12, fill: skin }, avatarG);
      S('circle', { cx: 180, cy: 142, r: 82, fill: skin }, avatarG);
      S('path', { d: 'M96 130 Q104 64 180 58 Q256 64 264 130 Q226 92 180 100 Q134 92 96 130 Z', fill: hair }, avatarG);
      [148, 212].forEach((x) => {
        S('ellipse', { cx: x, cy: 140, rx: 7, ry: 9, fill: '#3a2a30' }, avatarG);
        S('circle', { cx: x + 2, cy: 136, r: 2.6, fill: '#fff' }, avatarG);
      });
      S('path', { d: 'M136 122 Q148 114 160 120', stroke: hair, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, avatarG);
      S('path', { d: 'M200 120 Q212 114 224 122', stroke: hair, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, avatarG);
      S('circle', { cx: 128, cy: 168, r: 13, fill: '#ff8fab', opacity: 0.35 }, avatarG);
      S('circle', { cx: 232, cy: 168, r: 13, fill: '#ff8fab', opacity: 0.35 }, avatarG);
      S('path', { d: 'M176 160 Q180 164 184 160', stroke: '#c98d6b', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, avatarG);
      if (av.glasses) {
        S('circle', { cx: 148, cy: 140, r: 22, fill: 'none', stroke: '#5a3b4a', 'stroke-width': 3 }, avatarG);
        S('circle', { cx: 212, cy: 140, r: 22, fill: 'none', stroke: '#5a3b4a', 'stroke-width': 3 }, avatarG);
        S('path', { d: 'M170 138 Q180 132 190 138', fill: 'none', stroke: '#5a3b4a', 'stroke-width': 3 }, avatarG);
      }
      smile = S('path', {
        d: 'M158 176 Q180 196 202 176', stroke: '#7a2e3a', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round'
      }, avatarG);
    }
    openEl = S('ellipse', { cx: M.x, cy: M.y, rx: 20, ry: 25, fill: '#7a2e3a' }, avatarG);
    tongue = S('ellipse', { cx: M.x, cy: M.y + 10, rx: 12, ry: 8, fill: '#f48ba0' }, avatarG);
    mouth('closed');
  }

  function dist() {
    return Math.hypot(cx - M.x, cy - M.y);
  }

  // Smear cake on the face wherever the slice is dragged over it
  function smear(force) {
    if (!smudges || Math.hypot(cx - FACE.x, cy - FACE.y) > FACE.r) { lastSmear = null; return; }
    if (!force && lastSmear && Math.hypot(cx - lastSmear.x, cy - lastSmear.y) < 9) return;
    lastSmear = { x: cx, y: cy };
    const n = force ? 7 : 3;
    sz = Math.max(0.4, sz - (force ? 0.08 : 0.025)); // the more cake on the face, the less on the slice
    setSlice(cx, cy);
    for (let i = 0; i < n; i++) {
      const r = 5 + Math.random() * 8;
      const red = Math.random() < 0.5;
      u.svg('ellipse', {
        cx: cx + (Math.random() - 0.5) * 26, cy: cy + (Math.random() - 0.5) * 26,
        rx: r, ry: r * (0.6 + Math.random() * 0.4),
        fill: red ? '#a51a29' : '#fffaf1', opacity: red ? 0.85 : 0.95,
        transform: 'rotate(' + ((Math.random() * 180) | 0) + ' ' + cx + ' ' + cy + ')'
      }, smudges);
    }
  }

  function wiggleLoop(t0) {
    if (!wiggle) return;
    const t = (performance.now() - t0) / 1000;
    setSlice(BASE.x, BASE.y + Math.sin(t * 4) * 5);
    requestAnimationFrame(() => wiggleLoop(t0));
  }
  function stopWiggle() {
    wiggle = false;
    u.show(arrow, false);
  }

  function heart() {
    const colors = ['#ff6f96', '#ff8fab', '#ffb3c7', '#f06292'];
    const h = u.svg('path', {
      d: 'M0 0 C-5 -7 -15 -3 -10 5 L0 15 L10 5 C15 -3 5 -7 0 0 Z',
      fill: colors[(Math.random() * colors.length) | 0]
    }, heartsG);
    const sx = M.x + (Math.random() - 0.5) * 50, sy = M.y - 20;
    const dx = (Math.random() - 0.5) * 120, dy = -(60 + Math.random() * 60);
    const sc = 0.8 + Math.random() * 0.7;
    if (u.reducedMotion()) {
      h.setAttribute('transform', 'translate(' + (sx + dx / 2) + ' ' + (sy + dy / 2) + ') scale(' + sc + ')');
      setTimeout(() => h.remove(), 1600);
      return;
    }
    u.tween(1300, (k) => {
      h.setAttribute('transform', 'translate(' + (sx + dx * k) + ' ' + (sy + dy * k) + ') scale(' + sc * (0.5 + 0.5 * k) + ')');
      h.setAttribute('opacity', 1 - k * k);
    }).then(() => h.remove());
  }
  function hearts(n) { for (let i = 0; i < n; i++) setTimeout(heart, i * 110); }

  async function eat() {
    locked = true;
    const x0 = cx, y0 = cy;
    await u.tween(260, (k) => setSlice(x0 + (M.x - x0) * k, y0 + (M.y - y0) * k, 1 - 0.85 * k));
    u.show(slice, false);
    for (let i = 0; i < 6; i++) {
      mouth(i % 2 ? 'chew1' : 'chew2');
      if (i === 1 || i === 4) hearts(6);
      await u.sleep(240);
    }
    mouth('closed');
    hearts(5);
    await u.sleep(700);
    if (onDone) onDone();
  }

  async function miss(splat) {
    locked = true;
    mouth('closed');
    if (!splat) App.cake.setHint('feedMiss');
    const x0 = cx, y0 = cy;
    await u.tween(380, (k) => setSlice(x0 + (BASE.x - x0) * k, y0 + (BASE.y - y0) * k), u.easeInOut);
    App.cake.setHint('feedHint');
    locked = false;
  }

  function initDrag() {
    u.makeDraggable(slice, svg, {
      canStart: () => !locked,
      start(p) {
        stopWiggle();
        offX = cx - p.x;
        offY = cy - p.y;
      },
      move(p) {
        setSlice(u.clamp(p.x + offX, 30, 330), u.clamp(p.y + offY, 40, 450));
        mouth(dist() < R_OPEN ? 'open' : 'closed');
        smear(false);
      },
      end(p, e, cancelled) {
        if (!cancelled && dist() < R_DROP) eat();
        else {
          const onFace = !cancelled && Math.hypot(cx - FACE.x, cy - FACE.y) <= FACE.r;
          if (onFace) smear(true); // dropped on the face: splat
          miss(onFace);
        }
      }
    });
  }

  App.feeding = {
    start(cb) {
      onDone = cb;
      const info = App.cutting && App.cutting.info;
      const w = u.clamp(info ? info.w : 80, 52, 110);
      const ch = App.sliceArt.H + App.sliceArt.D;
      slice.querySelectorAll('.slice-art').forEach((n) => n.remove());
      const art = App.sliceArt(slice, w);
      art.setAttribute('transform', 'translate(0 ' + ch / 2 + ')');
      const hit = $('.slice-hit');
      hit.setAttribute('x', -w / 2 - 16);
      hit.setAttribute('y', -ch / 2 - 16);
      hit.setAttribute('width', w + 32);
      hit.setAttribute('height', ch + 32);
      u.show(layerCake, false);
      u.show(layerFeed, true);
      layerFeed.classList.add('layer-in');
      if (!built) { buildAvatar(false); initDrag(); built = true; }
      sz = 1;
      setSlice(BASE.x, BASE.y);
      mouth('closed');
      locked = false;
      u.show(arrow, true);
      if (!u.reducedMotion()) { wiggle = true; wiggleLoop(performance.now()); }
    }
  };
})();
