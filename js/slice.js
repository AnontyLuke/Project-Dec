/* Draws a proper wedge-shaped slice of the chosen cake (colours come from App.flavor).
   Origin (0,0) = bottom centre of the slice. It is H tall at the front and D deep
   (the pointed top, going back). Used on the plate and in the feeding step. */
(function () {
  'use strict';
  const App = window.App, u = App.util, S = u.svg;
  const H = 84, D = 30, CURVE = 6;
  let n = 0;

  App.sliceArt = function (parent, w) {
    const id = 'sl' + ++n, hw = w / 2, c2 = CURVE * 2, F = App.flavor.cur();
    const g = S('g', { class: 'slice-art' }, parent);
    const defs = S('defs', {}, g);

    // shading across the front, matching the whole cake
    const sh = S('linearGradient', { id: id + 'sh', gradientUnits: 'userSpaceOnUse', x1: -hw, y1: 0, x2: hw, y2: 0 }, defs);
    [[0, .36], [.2, 0], [.35, -.16], [.55, 0], [.85, 0], [1, .4]].forEach((s) => {
      S('stop', {
        offset: s[0],
        'stop-color': s[1] < 0 ? '#fff' : '#2a0508',
        'stop-opacity': Math.abs(s[1])
      }, sh);
    });

    // curved crust face (top and bottom edges bow towards the viewer)
    const face = 'M' + -hw + ' ' + -H + ' Q0 ' + (-H + c2) + ' ' + hw + ' ' + -H +
      ' L' + hw + ' 0 Q0 ' + c2 + ' ' + -hw + ' 0 Z';
    const clip = S('clipPath', { id: id + 'c' }, defs);
    S('path', { d: face }, clip);

    // a band that follows the same curve
    const band = (y1, y2, fill, parentEl) => S('path', {
      d: 'M' + -hw + ' ' + y1 + ' Q0 ' + (y1 + c2) + ' ' + hw + ' ' + y1 +
         ' L' + hw + ' ' + y2 + ' Q0 ' + (y2 + c2) + ' ' + -hw + ' ' + y2 + ' Z',
      fill
    }, parentEl);

    // top face: pointed wedge with frosting
    S('path', {
      d: 'M' + -hw + ' ' + -H + ' Q0 ' + (-H + c2) + ' ' + hw + ' ' + -H + ' L0 ' + (-H - D) + ' Z',
      fill: 'url(#gCream)', stroke: '#dcc8a8', 'stroke-width': 1.2, 'stroke-linejoin': 'round'
    }, g);
    S('path', {
      d: 'M' + -hw * 0.45 + ' ' + (-H - 4) + ' Q0 ' + (-H - 14) + ' ' + hw * 0.45 + ' ' + (-H - 4),
      fill: 'none', stroke: '#d6bf9b', 'stroke-width': 1.2, 'stroke-linecap': 'round'
    }, g);
    // raspberry + crumbs on top
    const bx = 0, by = -H - 9;
    S('circle', { cx: bx, cy: by, r: 6.5, fill: 'url(#gBerry)' }, g);
    S('circle', { cx: bx - 2, cy: by - 2, r: 1.5, fill: '#fff', opacity: .6 }, g);
    S('path', { d: 'M0 ' + (by - 6) + ' l-3 -3 M0 ' + (by - 6) + ' l3 -3', stroke: F.stem, 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }, g);
    [[-hw * 0.5, -H - 3, 2], [hw * 0.45, -H - 5, 1.8], [-hw * 0.2, -H - 16, 1.4], [hw * 0.2, -H - 14, 1.5]].forEach((p) => {
      S('circle', { cx: p[0], cy: p[1], r: p[2], fill: F.crumbTop }, g);
    });

    // front face, clipped to the crust shape
    const f = S('g', { 'clip-path': 'url(#' + id + 'c)' }, g);
    S('rect', { x: -hw, y: -H, width: w, height: H + c2, fill: 'url(#gSponge)' }, f);
    S('rect', { x: -hw, y: -H + 12, width: w, height: H, fill: '#000', filter: 'url(#fGrain)' }, f);
    // crumbs
    for (let i = 0; i < Math.max(6, Math.round(w / 7)); i++) {
      const cx = -hw + 4 + ((i * 37) % Math.max(1, w - 8)), cy = -66 + ((i * 53) % 62);
      S('circle', { cx, cy, r: i % 3 ? 1 : 1.3, fill: i % 2 ? F.crumbDark : F.crumbLight, opacity: .5 }, f);
    }
    if (F.crust) band(-12, 8, 'url(#gCrust)', f); // graham-cracker base (cheesecake)
    band(-50, -44, 'url(#gCream)', f);
    band(-22, -16, 'url(#gCream)', f);
    S('path', {
      d: 'M' + -hw + ' -44 Q0 ' + (-44 + c2) + ' ' + hw + ' -44 M' + -hw + ' -16 Q0 ' + (-16 + c2) + ' ' + hw + ' -16',
      stroke: '#a89377', 'stroke-width': 1, fill: 'none', opacity: .6
    }, f);
    // frosting cap + soft shadow under it
    S('rect', { x: -hw, y: -H + 11, width: w, height: 8, fill: F.shadow, opacity: .4 }, f);
    band(-H, -H + 12, 'url(#gCream)', f);
    const drips = Math.max(3, Math.round(w / 15));
    for (let i = 0; i < drips; i++) {
      const x = -hw + (w * (i + 0.5)) / drips;
      S('circle', { cx: x, cy: -H + 12 + (i % 2 ? 2 : 0), r: Math.min(9, w / drips / 2 + 1), fill: 'url(#gCream)' }, f);
    }
    S('rect', { x: -hw, y: -H, width: w, height: H + c2, fill: 'url(#' + id + 'sh)' }, f);
    S('path', { d: face, fill: 'none', stroke: F.edge, 'stroke-width': 1.2, opacity: .45 }, g);

    g.dataset.h = H;
    g.dataset.d = D;
    return g;
  };
  App.sliceArt.H = H;
  App.sliceArt.D = D;
})();
