/* Top-down view of the cake (toggle button), with the birthday lettering piped on top.
   Redrawn from the current flavour each time, and the candles follow the real ones.
   Only available before the cutting starts. Remove this file + #topview + #btn-topview to drop it. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$, S = u.svg;
  const scene = $('#scene'), svg = $('#topview'), btn = $('#btn-topview');
  const CX = 180, CY = 240, FONT = "'Segoe Script','Brush Script MT','Snell Roundhand','Comic Sans MS',cursive";
  const HEART = 'M0 0 C-5 -7 -15 -3 -10 5 L0 15 L10 5 C15 -3 5 -7 0 0 Z';
  let on = false, locked = false, cutMode = false, flames = [], cpos = [];

  const polar = (r, deg) => [CX + r * Math.cos(deg * Math.PI / 180), CY + r * Math.sin(deg * Math.PI / 180)];

  function render() {
    const F = App.flavor.cur();
    svg.textContent = '';
    flames = [];
    cpos = [];

    const defs = S('defs', {}, svg);
    const rg = S('radialGradient', { id: 'tvFrost', cx: '.5', cy: '.45', r: '.65' }, defs);
    S('stop', { offset: 0, 'stop-color': F.cream[0] }, rg);
    S('stop', { offset: 1, 'stop-color': F.cream[1] }, rg);

    // plate, shadow, sponge rim, frosting
    S('circle', { cx: CX, cy: CY, r: 152, fill: 'url(#gPlate)', stroke: '#e3d8db', 'stroke-width': 2 }, svg);
    S('circle', { cx: CX, cy: CY, r: 130, fill: '#f4eced' }, svg);
    S('circle', { cx: CX, cy: CY + 4, r: 116, fill: '#3a0a10', opacity: .2 }, svg);
    S('circle', { cx: CX, cy: CY, r: 114, fill: F.sponge[0] }, svg);
    S('circle', { cx: CX, cy: CY, r: 108, fill: 'url(#tvFrost)', stroke: '#dcc8a8', 'stroke-width': 1.2 }, svg);

    // piped rosettes round the rim
    for (let i = 0; i < 28; i++) {
      const p = polar(101, i * (360 / 28));
      S('circle', { cx: p[0], cy: p[1], r: 7.5, fill: 'url(#tvFrost)', stroke: '#dcc8a8', 'stroke-width': .9 }, svg);
    }
    // berries along the front half (the candles take the back)
    for (let a = 20; a <= 160; a += 14) {
      const p = polar(100, a);
      S('circle', { cx: p[0], cy: p[1], r: 6.8, fill: 'url(#gBerry)' }, svg);
      S('circle', { cx: p[0] - 2, cy: p[1] - 2, r: 1.5, fill: '#fff', opacity: .6 }, svg);
    }

    // lettering
    const base = { 'text-anchor': 'middle', 'font-family': FONT, fill: F.ink, 'font-weight': 700 };
    const t1 = S('text', Object.assign({ x: CX, y: 244, 'font-size': 30, textLength: 172, lengthAdjust: 'spacingAndGlyphs' }, base), svg);
    t1.textContent = 'Happy Birthday';
    const t2 = S('text', Object.assign({ x: CX, y: 282, 'font-size': 32, textLength: 164, lengthAdjust: 'spacingAndGlyphs' }, base), svg);
    const strike = S('tspan', { 'text-decoration': 'line-through' }, t2);
    strike.textContent = 'fuc';
    t2.appendChild(document.createTextNode(' babyyy'));
    [-27, 0, 27].forEach((dx) => {
      S('path', { d: HEART, transform: 'translate(' + (CX + dx) + ' 292) scale(.95)', fill: '#e0163f' }, svg);
    });

    // candles seen from above (a small ring + flame glow), on the back arc
    const n = Math.max(1, C.candleCount || 6);
    for (let i = 0; i < n; i++) {
      const p = polar(82, n === 1 ? -90 : -150 + (120 * i) / (n - 1));
      const g = S('g', { transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')' }, svg);
      S('circle', { r: 8, fill: ['#fff6e8', '#ffeef0', '#f8efd9'][i % 3], stroke: '#c8283d', 'stroke-width': 2 }, g);
      const flame = S('g', { class: 'tv-flame' }, g);
      S('circle', { r: 13, fill: '#ffc94d', opacity: .35 }, flame);
      S('circle', { r: 5, fill: '#ffc94d' }, flame);
      S('circle', { r: 2.6, fill: '#fff3b0' }, flame);
      flames.push(flame);
      cpos.push(p);
    }
    // number candles "2" "0" in the middle, then keep the flame list in the same order as cake.js
    [['2', -12, '#ff8fab'], ['0', 12, '#7ec8ff']].forEach((d) => {
      const g = S('g', { transform: 'translate(' + (CX + d[1]) + ' 196)' }, svg);
      const t = S('text', { x: 0, y: 11, 'text-anchor': 'middle', 'font-size': 32, 'font-weight': 900,
        'font-family': "Impact,'Arial Black',sans-serif", fill: d[2], stroke: '#fff', 'stroke-width': 2, 'paint-order': 'stroke' }, g);
      t.textContent = d[0];
      const flame = S('g', { class: 'tv-flame' }, g);
      S('circle', { r: 12, fill: '#ffc94d', opacity: .35 }, flame);
      S('circle', { r: 4.5, fill: '#ffc94d' }, flame);
      S('circle', { r: 2.3, fill: '#fff3b0' }, flame);
      flames.push(flame);
      cpos.push([CX + d[1], 196]);
    });
    S('line', { id: 'tvCut', x1: 0, y1: 0, x2: 0, y2: 0, stroke: '#c8283d', 'stroke-width': 4, 'stroke-dasharray': '2 9',
      'stroke-linecap': 'round', opacity: 0, 'pointer-events': 'none' }, svg);
    if (cutMode) buildKnife();
    sync();
  }

  function sync() {
    const out = App.cake && App.cake.states ? App.cake.states() : [];
    flames.forEach((f, i) => { f.style.opacity = out[i] ? 0 : 1; });
  }

  function show() {
    render();
    on = true;
    u.show(svg, true); // an attribute, not the .hidden property: SVG elements don't have that
    scene.style.visibility = 'hidden';
    if (App.cake && App.cake.hideCursor) App.cake.hideCursor();
    btn.textContent = T('sideViewBtn');
    if (cutMode) App.cake.setHint('topCutHint');
  }
  function hide() {
    on = false;
    u.show(svg, false);
    scene.style.visibility = '';
    btn.textContent = T('topViewBtn');
    if (cutMode && App.cake) App.cake.setHint('cutHint');
  }

  /* ---- Cutting from above: swipe straight across the cake ---- */
  const R_CAKE = 108;
  let drag = null;
  function chord(a, b) { // where the segment a→b crosses the cake circle (null if it doesn't)
    const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - CX, fy = a.y - CY;
    const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), Cc = fx * fx + fy * fy - R_CAKE * R_CAKE;
    const disc = B * B - 4 * A * Cc;
    if (A < 1 || disc <= 0) return null;
    const t1 = (-B - Math.sqrt(disc)) / (2 * A), t2 = (-B + Math.sqrt(disc)) / (2 * A);
    const lo = Math.max(0, t1), hi = Math.min(1, t2);
    if (hi - lo <= 0) return null;
    return [{ x: a.x + dx * lo, y: a.y + dy * lo }, { x: a.x + dx * hi, y: a.y + dy * hi }];
  }
  function cutLine(a, b, o) {
    const l = $('#tvCut');
    if (!l) return;
    if (!a) { l.setAttribute('opacity', 0); return; }
    l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
    l.setAttribute('opacity', o);
  }

  /* The knife lies on the table beside the cake. Grab it and drag it across the cake:
     the cut follows the blade and happens by itself as the tip comes out the far side. */
  const REST = { x: 100, y: 440 };
  let tip = { x: REST.x, y: REST.y }, ang = 0, knifeEl = null, grab = null, entry = null;

  function placeKnife() {
    if (knifeEl) knifeEl.setAttribute('transform', 'translate(' + tip.x.toFixed(1) + ' ' + tip.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
  }
  function buildKnife() {
    knifeEl = S('g', { id: 'tvKnife', style: 'cursor:grab;touch-action:none' }, svg);
    S('rect', { class: 'knife-hit', x: -14, y: -26, width: 150, height: 52 }, knifeEl);
    S('ellipse', { cx: 56, cy: 5, rx: 58, ry: 9, fill: '#3a0a10', opacity: .18 }, knifeEl);
    S('path', { class: 'knife-blade', d: 'M0 0 L10 -6 L62 -7 L62 6 L10 6 Z' }, knifeEl);
    S('rect', { class: 'knife-guard', x: 60, y: -9, width: 6, height: 18, rx: 3 }, knifeEl);
    S('rect', { class: 'knife-handle', x: 64, y: -7, width: 50, height: 14, rx: 7 }, knifeEl);
    S('circle', { class: 'knife-ring tv-ring', cx: 60, cy: 0, r: 34 }, knifeEl);
    placeKnife();
    u.makeDraggable(knifeEl, svg, {
      canStart: () => cutMode && on && !locked,
      start(p) {
        grab = { dx: tip.x - p.x, dy: tip.y - p.y };
        knifeEl.classList.add('touched');
        $('.tv-ring', knifeEl).style.display = 'none';
        entry = inCake(tip) ? { x: tip.x, y: tip.y } : null;
      },
      move(p) {
        if (!grab) return;
        const nx = p.x + grab.dx, ny = p.y + grab.dy;
        if (Math.hypot(nx - tip.x, ny - tip.y) > 5) { // blade trails behind the direction of travel
          const target = Math.atan2(ny - tip.y, nx - tip.x) * 180 / Math.PI + 180;
          const diff = ((target - ang + 540) % 360) - 180;
          ang += diff * 0.35;
        }
        tip = { x: u.clamp(nx, 10, 350), y: u.clamp(ny, 20, 470) };
        placeKnife();
        track();
      },
      end() {
        grab = null; entry = null;
        u.dragging = false;
        cutLine(null);
      }
    });
  }
  const inCake = (q) => Math.hypot(q.x - CX, q.y - CY) < R_CAKE;
  function track() {
    if (inCake(tip)) {
      if (!entry) entry = { x: tip.x, y: tip.y };
      cutLine(entry, tip, 0.9);
      return;
    }
    if (!entry) return;
    // tip has just come out of the cake: that was a cut if it went through it
    const c = chord(entry, tip);
    entry = null;
    cutLine(null);
    if (!c || Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y) < 70) { App.cake.setHint('cutEdge'); return; }
    const xm = (c[0].x + c[1].x) / 2;
    grab = null;
    u.dragging = false;
    if (!App.cutting.cutFromTop(180 + (xm - CX) * (100 / 114))) App.cake.setHint('cutEdge');
  }

  btn.addEventListener('click', () => { if (!locked) (on ? hide() : show()); });

  App.topview = {
    enable() { btn.textContent = T('topViewBtn'); u.show(btn, true); },
    render() { if (on) render(); },
    sync() { if (on) sync(); },
    isOn: () => on,
    // index of every un-blown candle within reach of a point (top-view coords)
    candleHit(p) { const r = []; cpos.forEach((c, i) => { if (Math.hypot(p.x - c[0], p.y - c[1]) < 28) r.push(i); }); return r; },
    // Cutting phase: the top view stays available and can be cut by swiping across the cake
    cutMode() { cutMode = true; if (on) { render(); App.cake.setHint('topCutHint'); } },
    // The cut has happened: back to the side view, button gone for good
    lock() { locked = true; cutMode = false; grab = null; entry = null; hide(); u.show(btn, false); }
  };
})();
