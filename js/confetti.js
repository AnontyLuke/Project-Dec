/* Tiny canvas confetti. Skipped entirely under prefers-reduced-motion. */
(function () {
  'use strict';
  const App = window.App, u = App.util;
  const COLORS = ['#ff8fab', '#ffb3c7', '#ffd6b8', '#fff1b8', '#c9ecd9', '#d9ccf5', '#cfe6fb'];
  let canvas = null, ctx = null, parts = [], running = false;

  function ensure() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    parts.forEach((p) => {
      p.vy += 0.18;
      p.vx *= 0.995;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.max(0, Math.min(1, (window.innerHeight + 40 - p.y) / 120));
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    parts = parts.filter((p) => p.y < window.innerHeight + 40);
    if (parts.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }

  App.confetti = {
    burst(n) {
      if (App.audio && App.audio.pop) App.audio.pop(); // party-popper sound
      if (u.reducedMotion()) return;
      ensure();
      resize();
      const w = window.innerWidth, h = window.innerHeight;
      for (let i = 0; i < (n || 140); i++) {
        const fromLeft = i % 2 === 0;
        parts.push({
          x: fromLeft ? 0 : w,
          y: h * 0.55,
          vx: (fromLeft ? 1 : -1) * (3 + Math.random() * 7),
          vy: -(8 + Math.random() * 10),
          w: 6 + Math.random() * 6,
          h: 8 + Math.random() * 8,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.4,
          c: COLORS[(Math.random() * COLORS.length) | 0]
        });
      }
      if (!running) { running = true; requestAnimationFrame(frame); }
    }
  };
})();
