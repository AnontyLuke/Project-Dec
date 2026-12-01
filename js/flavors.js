/* Cake flavours: Red Velvet (the original art), Cheesecake and Blueberry.
   The cake is one SVG drawing, so a flavour is just a colour theme: apply() recolours the shared
   gradients and the few tagged parts, and slice.js reads cur() so the cut slice matches. */
(function () {
  'use strict';
  const App = window.App, u = App.util;

  const FLAVORS = {
    red: {
      sponge: ['#b8202e', '#8a1321'], cream: ['#fffaf1', '#eedfc8'], berry: ['#ff5a73', '#b3112d'],
      crumbDark: '#6e0e19', crumbLight: '#d2404f', crumbTop: '#a51a29', dot: '#7a1220',
      stem: '#4f8a45', shadow: '#3a060d', edge: '#5a0a14', ink: '#b3112d', grain: '.2 .01 .04', crust: null
    },
    cheese: {
      sponge: ['#f6dd98', '#e2bd62'], cream: ['#fffdf7', '#f3e8d0'], berry: ['#ff5a73', '#c0102a'],
      crumbDark: '#b88a3e', crumbLight: '#fff3d0', crumbTop: '#c9a05a', dot: '#9a6a30',
      stem: '#4f8a45', shadow: '#7a5a22', edge: '#8a6528', ink: '#9a5f1c', grain: '.55 .4 .15',
      crust: ['#c99b5a', '#9a6a30']
    },
    blue: {
      sponge: ['#8e80dc', '#5b4bb0'], cream: ['#fffbff', '#e8def4'], berry: ['#7a90ff', '#2a3396'],
      crumbDark: '#3c2f85', crumbLight: '#b9aef5', crumbTop: '#4a3aa0', dot: '#3c2f85',
      stem: '#1f2468', shadow: '#241a55', edge: '#2d2266', ink: '#4a3aa0', grain: '.15 .1 .4', crust: null
    }
  };

  let current = 'red';

  function stops(id, cols) {
    const s = document.querySelectorAll('#' + id + ' stop');
    s[0].setAttribute('stop-color', cols[0]);
    s[1].setAttribute('stop-color', cols[1]);
  }
  function paint(sel, prop, val) {
    u.$$(sel).forEach((el) => { el.style[prop] = val; });
  }

  App.flavor = {
    keys: Object.keys(FLAVORS),
    cur: () => FLAVORS[current],
    swatch: (key) => FLAVORS[key].sponge[0],
    apply(key) {
      const t = FLAVORS[key];
      if (!t) return;
      current = key;
      stops('gSponge', t.sponge);
      stops('gCream', t.cream);
      stops('gBerry', t.berry);
      if (t.crust) stops('gCrust', t.crust);
      u.$('#cakeBase').setAttribute('fill', t.crust ? 'url(#gCrust)' : 'url(#gSponge)');
      u.$('#fGrainM').setAttribute('values',
        '0 0 0 0 ' + t.grain.split(' ')[0] + '  0 0 0 0 ' + t.grain.split(' ')[1] +
        '  0 0 0 0 ' + t.grain.split(' ')[2] + '  0 0 0 2.4 -1.05');
      paint('.cr-dark', 'fill', t.crumbDark);
      paint('.cr-light', 'fill', t.crumbLight);
      paint('.cr-top', 'fill', t.crumbTop);
      paint('.cr-dot', 'fill', t.dot);
      paint('.berry-stem', 'stroke', t.stem);
      paint('.frost-shadow', 'fill', t.shadow);
    }
  };
})();
