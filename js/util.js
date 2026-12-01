/* Shared helpers: text, tweening, SVG pointer math, pointer-event dragging. */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  const C = window.CONFIG || {};
  const u = (App.util = {});

  u.$ = (s, r) => (r || document).querySelector(s);
  u.$$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  u.reducedMotion = () =>
    !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  u.fmt = (s) =>
    String(s == null ? '' : s)
      .replace(/\{her\}/g, C.herName || '')
      .replace(/\{me\}/g, C.myName || '');
  u.T = (key) => u.fmt((C.text || {})[key]);

  // `hidden` as an attribute works on HTML and SVG elements alike.
  u.show = (el, on) => {
    if (!el) return;
    if (on === false) el.setAttribute('hidden', '');
    else el.removeAttribute('hidden');
  };

  u.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  u.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  u.easeOut = (t) => 1 - Math.pow(1 - t, 3);
  u.easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  const NS = 'http://www.w3.org/2000/svg';
  u.svg = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(el);
    return el;
  };

  // Runs fn(k) with k eased 0→1 over ms. Jumps straight to the end if reduced motion.
  u.tween = (ms, fn, ease) => {
    ease = ease || u.easeOut;
    return new Promise((resolve) => {
      if (u.reducedMotion() || ms <= 0) {
        fn(1);
        resolve();
        return;
      }
      const t0 = performance.now();
      (function step(now) {
        const k = Math.min(1, (now - t0) / ms);
        fn(ease(k));
        if (k < 1) requestAnimationFrame(step);
        else resolve();
      })(t0);
    });
  };

  // Client (screen) coords -> SVG user coords
  u.svgPoint = (svg, e) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  };

  // Pointer-event dragging that also blocks page scroll while active.
  u.dragging = false;
  u.makeDraggable = (el, svg, h) => {
    el.style.touchAction = 'none';
    let id = null;
    el.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      if (h.canStart && !h.canStart()) return;
      id = e.pointerId;
      try { el.setPointerCapture(id); } catch (err) { /* ignore */ }
      u.dragging = true;
      e.preventDefault();
      h.start(u.svgPoint(svg, e), e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      e.preventDefault();
      h.move(u.svgPoint(svg, e), e);
    });
    const end = (e, cancelled) => {
      if (e.pointerId !== id) return;
      id = null;
      u.dragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      h.end(u.svgPoint(svg, e), e, cancelled);
    };
    el.addEventListener('pointerup', (e) => end(e, false));
    el.addEventListener('pointercancel', (e) => end(e, true));
  };
  document.addEventListener(
    'touchmove',
    (e) => { if (u.dragging && e.cancelable) e.preventDefault(); },
    { passive: false }
  );
})();
