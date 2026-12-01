/* Dancer: my character (photo head, hoodie, hands up) cheering behind the cake while it is cut. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, $ = u.$;
  const S = u.svg;
  const layer = $('#layer-cake'), defs = $('#scene defs');

  const HOOD = '#d9a03a', SKIN = '#e0b08c';
  const PIVOT = { x: 180, y: 270 };
  let root = null, body = null, armL = null, armR = null, raf = 0, built = false;

  function arm(shoulder, dir) {
    // local origin = shoulder; dir -1 = left arm, 1 = right arm
    const g = S('g', {}, body);
    g.dataset.sx = shoulder.x; g.dataset.sy = shoulder.y;
    const hx = dir * 54, hy = -74;
    S('line', { x1: 0, y1: 0, x2: hx, y2: hy, stroke: HOOD, 'stroke-width': 22, 'stroke-linecap': 'round' }, g);
    // open hand with the fingers raised
    const hand = S('g', { transform: 'translate(' + hx + ' ' + hy + ')' }, g);
    [-30, -15, 0, 15, 30].forEach((a, i) => {
      const len = i === 2 ? 17 : (i === 0 || i === 4 ? 12 : 15);
      S('line', {
        x1: 0, y1: 0, x2: 0, y2: -len, stroke: SKIN, 'stroke-width': 4.5, 'stroke-linecap': 'round',
        transform: 'rotate(' + (a + dir * 8) + ')'
      }, hand);
    });
    S('circle', { r: 10, fill: SKIN }, hand);
    return g;
  }

  function build() {
    const av = C.avatar || {};
    root = S('g', { id: 'dancer', 'pointer-events': 'none', hidden: '' });
    layer.insertBefore(root, layer.firstChild); // behind the plate and cake
    body = S('g', {}, root);

    S('path', { d: 'M104 280 Q104 178 158 166 L202 166 Q256 178 256 280 Z', fill: HOOD }, body);
    S('path', { d: 'M164 168 Q180 188 196 168', stroke: '#c58a2c', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, body);
    S('path', { d: 'M168 184 V224 M192 184 V224', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, body);
    armL = arm({ x: 132, y: 190 }, -1);
    armR = arm({ x: 228, y: 190 }, 1);

    // head: my photo in a round frame (falls back to a plain face), with a big happy smile
    S('circle', { cx: 180, cy: 112, r: 52, fill: SKIN }, body);
    if (av.photo) {
      const cp = S('clipPath', { id: 'clipDancer' }, defs);
      S('circle', { cx: 180, cy: 112, r: 49 }, cp);
      const img = S('image', {
        x: 132, y: 64, width: 96, height: 96, preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#clipDancer)'
      }, body);
      img.setAttribute('href', av.photo);
    }
    S('circle', { cx: 180, cy: 112, r: 50, fill: 'none', stroke: '#fff', 'stroke-width': 4 }, body);
    const mx = 132 + (av.mouthX == null ? 0.5 : av.mouthX) * 96, my = 64 + (av.mouthY == null ? 0.72 : av.mouthY) * 96;
    const gy = my - 5, gw = 17; // big open "D" grin
    S('path', {
      d: 'M' + (mx - gw) + ' ' + gy + ' H' + (mx + gw) + ' Q' + (mx + gw) + ' ' + (gy + 22) + ' ' + mx + ' ' + (gy + 22) +
         ' Q' + (mx - gw) + ' ' + (gy + 22) + ' ' + (mx - gw) + ' ' + gy + ' Z',
      fill: '#7a2e3a', stroke: '#4a1520', 'stroke-width': 2, 'stroke-linejoin': 'round'
    }, body);
    S('path', { d: 'M' + (mx - gw + 2) + ' ' + (gy + 1) + ' H' + (mx + gw - 2) + ' V' + (gy + 7) + ' H' + (mx - gw + 2) + ' Z', fill: '#fff' }, body);
    S('ellipse', { cx: mx, cy: gy + 17, rx: 9, ry: 3.5, fill: '#f48ba0' }, body);
    built = true;
  }

  function pose(t) {
    const s = Math.sin(t * 6), bob = Math.abs(Math.sin(t * 6)) * -7;
    body.setAttribute('transform',
      'translate(0 ' + bob.toFixed(1) + ') rotate(' + (Math.sin(t * 3) * 5).toFixed(1) + ' ' + PIVOT.x + ' ' + PIVOT.y + ')');
    armL.setAttribute('transform', 'translate(' + armL.dataset.sx + ' ' + armL.dataset.sy + ') rotate(' + (s * 14).toFixed(1) + ')');
    armR.setAttribute('transform', 'translate(' + armR.dataset.sx + ' ' + armR.dataset.sy + ') rotate(' + (-Math.sin(t * 6 + 1.6) * 14).toFixed(1) + ')');
  }

  function loop(t0) {
    pose((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(() => loop(t0));
  }

  App.dancer = {
    start() {
      if (!built) build();
      u.show(root, true);
      cancelAnimationFrame(raf);
      if (u.reducedMotion()) pose(0.26); else loop(performance.now());
    },
    stop() {
      cancelAnimationFrame(raf);
      u.show(root, false);
    }
  };
})();
