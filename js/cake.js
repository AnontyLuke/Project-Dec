/* Cake screen: candles, mic blowing (with tap fallback), wish, and stage flow
   candles → wish → cutting.js → feeding.js → next screen. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$;
  const cake = (App.cake = {});

  const hint = $('#cake-hint'), btnBlow = $('#btn-blow'), btnTap = $('#btn-tapblow'),
        btnNext = $('#btn-cake-next'), candlesG = $('#candles'), wish = $('#wish'),
        wishOk = $('#wish-ok'), bubble = $('#bubble'),
        meter = $('#mic-meter'), meterBar = $('#mic-meter i'),
        flavorsEl = $('#flavors'), flavorBtns = u.$$('.flavor'), flavorOk = $('#btn-flavor-ok');

  let candles = [], started = false, finished = false, skipped = false;
  let stream = null, ctx = null, analyser = null, listening = false, tapTimer = 0;

  cake.setHint = (key) => { hint.textContent = T(key); };

  // Number candles "2" and "0" stand in the middle; the small candles split to either side
  const NUM_CANDLES = [{ digit: '2', x: 168, fill: '#ff8fab' }, { digit: '0', x: 192, fill: '#7ec8ff' }];

  function build() {
    const n = Math.max(1, C.candleCount || 6);
    const left = Math.ceil(n / 2);
    const xs = [];
    for (let i = 0; i < n; i++) xs.push(i < left ? 138 - 22 * (left - 1 - i) : 222 + 22 * (i - left));
    candlesG.textContent = '';
    candles = [];
    function flame(g, i) {
      const f = u.svg('g', { class: 'flame' }, g);
      f.style.animationDelay = (i * -0.23).toFixed(2) + 's';
      u.svg('path', { class: 'flame-outer', d: 'M0 -44 C-8 -53 -4 -60 0 -70 C4 -60 8 -53 0 -44 Z' }, f);
      u.svg('path', { class: 'flame-inner', d: 'M0 -46 C-4 -51 -2 -56 0 -61 C2 -56 4 -51 0 -46 Z' }, f);
      u.svg('circle', { class: 'smoke', cx: 0, cy: -50, r: 4 }, g);
    }
    xs.forEach((x, i) => {
      const g = u.svg('g', { class: 'candle', transform: 'translate(' + x.toFixed(1) + ' 251)' }, candlesG);
      g._x = x;
      u.svg('rect', { class: 'candle-body cb' + (i % 3), x: -4.5, y: -38, width: 9, height: 38, rx: 2 }, g);
      u.svg('rect', { class: 'candle-stripe', x: -4.5, y: -28, width: 9, height: 5 }, g);
      u.svg('line', { class: 'wick', x1: 0, y1: -38, x2: 0, y2: -43 }, g);
      flame(g, i);
      candles.push(g);
    });
    NUM_CANDLES.forEach((nc, k) => {
      const g = u.svg('g', { class: 'candle', transform: 'translate(' + nc.x + ' 251)' }, candlesG);
      g._x = nc.x;
      const t = u.svg('text', {
        class: 'num-candle', x: 0, y: 0, 'text-anchor': 'middle', 'font-size': 50, 'font-weight': 900,
        'font-family': "Impact,'Arial Black',sans-serif", fill: nc.fill, stroke: '#fff', 'stroke-width': 2.5, 'paint-order': 'stroke'
      }, g);
      t.textContent = nc.digit;
      u.svg('line', { class: 'wick', x1: 0, y1: -38, x2: 0, y2: -43 }, g);
      flame(g, n + k);
      candles.push(g);
    });
  }

  cake.enter = () => {
    if (started) return;
    started = true;
    build();
    // Pick the cake first; the blow buttons appear once it's chosen
    cake.setHint('flavorHint');
    u.show(flavorsEl, true);
    u.show(flavorOk, true);
    if (App.topview) App.topview.enable();
  };

  // for the top-down view
  cake.states = () => candles.map((c) => c.classList.contains('out'));
  cake.hideCursor = () => { if (cursorEl) cursorEl.hidden = true; };

  /* ---- Blowing ---------------------------------------------------------- */
  const isOut = (c) => c.classList.contains('out');
  const outCount = () => candles.filter(isOut).length;
  const syncTop = () => { if (App.topview) App.topview.sync(); };
  function snuffFirst() {
    const c = candles.find((x) => !isOut(x));
    if (c) { c.classList.add('out'); syncTop(); }
  }

  function stopMic() {
    listening = false;
    meter.hidden = true;
    clearTimeout(tapTimer);
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (ctx && ctx.close) { try { ctx.close(); } catch (e) { /* ignore */ } }
    ctx = null; analyser = null;
  }

  let micErr = ''; // text key explaining why the mic couldn't start

  async function startMic() {
    micErr = '';
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AC) {
      micErr = window.isSecureContext === false ? 'micInsecure' : 'micFallback';
      return false;
    }
    try {
      ctx = new AC(); // created inside the tap so iOS allows it
      const resumed = ctx.resume();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      if (resumed && resumed.catch) await resumed.catch(() => {});
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
    } catch (e) {
      micErr = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'micDenied' : 'micFallback';
      stopMic();
      return false;
    }
    App.audio.suspend(); // keep the music from being heard as "blowing"
    listening = true;
    monitor();
    return true;
  }

  /* Blow detection: loudness (RMS) must stay above a threshold. The threshold follows the room's
     noise level, which is tracked as a slowly-rising minimum, so it still works if she starts
     blowing the moment the mic opens. A level bar shows what the mic hears. */
  function monitor() {
    const buf = new Uint8Array(analyser.fftSize);
    const need = (C.blowSeconds || 0.6) * 1000;
    // Sensitivity 1 (needs a hard blow) .. 10 (reacts to a breath). 5 = medium.
    const sens = u.clamp(C.blowSensitivity || 5, 1, 10);
    const base = 0.08 - sens * 0.0065;   // minimum loudness: 5 -> 0.048
    const rise = 2.4 - sens * 0.1;       // how far above room noise a blow must be: 5 -> 2x
    const GAIN = 1.3;                    // 30% more sensitive: the loudness needed to count as a blow is divided by this
    const t0 = performance.now();
    let last = t0, noise = -1, acc = 0, heard = false, warned = false;
    meter.hidden = false;
    (function tick(now) {
      if (!listening || !analyser) { meter.hidden = true; return; }
      const dt = Math.min(now - last, 100);
      last = now;
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; sum += d * d; }
      const rms = Math.sqrt(sum / buf.length);
      if (rms > 0.004) heard = true;
      noise = noise < 0 || rms < noise ? rms : noise + (rms - noise) * 0.002;
      const thr = Math.min(0.3, Math.max(base, noise * rise)) / GAIN;
      meterBar.style.width = Math.min(100, (rms / thr) * 100).toFixed(0) + '%';
      acc = rms > thr ? acc + dt : Math.max(0, acc - dt * 0.5);
      const target = Math.floor(Math.min(1, acc / need) * candles.length);
      while (outCount() < target) snuffFirst();
      if (acc >= need) { meter.hidden = true; finishBlow(); return; }
      if (!heard && !warned && now - t0 > 3000) { warned = true; cake.setHint('micSilent'); }
      requestAnimationFrame(tick);
    })(t0);
  }

  async function finishBlow() {
    if (finished) return;
    finished = true;
    stopMic();
    App.audio.resume();
    u.show(btnBlow, false);
    u.show(btnTap, false);
    stopBlowMode();
    while (outCount() < candles.length) {
      snuffFirst();
      await u.sleep(130);
    }
    cake.setHint('wishTitle');
    await u.sleep(700);
    App.confetti.burst();
    u.show(wish, true);
    wishOk.focus();
  }

  btnBlow.addEventListener('click', async () => {
    u.show(btnBlow, false);
    cake.setHint('listening');
    const ok = await startMic();
    if (!ok) cake.setHint(micErr || 'micFallback');
  });

  /* ---- Pointer blow mode: the cursor/finger becomes a blowing face ---------- */
  const scene = $('#scene'), topSvg = $('#topview'), stage = $('.stage');
  let blowMode = false, cursorEl = null;
  // Pursed lips blowing air (drawn here, no external image needed)
  const BLOW_SVG =
    '<svg viewBox="0 0 96 64" width="1em" height="0.67em" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="blow-lips" stroke="#5a3b4a" stroke-width="3">' +
    '<ellipse cx="38" cy="32" rx="25" ry="18" fill="#ff9db5"/>' +
    '<path d="M18 24 Q38 14 58 24" stroke="#fff" stroke-width="2.6" opacity=".6"/></g>' +
    '<g class="blow-hole"><ellipse cx="38" cy="32" rx="9" ry="8" fill="#6b2233" stroke="#5a3b4a" stroke-width="2.6"/>' +
    '<ellipse cx="38" cy="36" rx="4.4" ry="2.6" fill="#ff8fab" stroke="none"/></g>' +
    '<g stroke="#5a3b4a" stroke-width="3.2">' +
    '<path class="blow-air a1" d="M68 21 Q78 18 89 21"/><path class="blow-air a2" d="M70 32 Q81 29 93 32"/>' +
    '<path class="blow-air a3" d="M68 43 Q78 46 89 43"/></g></svg>';

  function blowAt(e) {
    if (!cursorEl) return;
    cursorEl.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%,-50%)';
    cursorEl.hidden = false;
    let hit = false;
    if (App.topview && App.topview.isOn()) {
      App.topview.candleHit(u.svgPoint(topSvg, e)).forEach((i) => {
        if (candles[i] && !isOut(candles[i])) { candles[i].classList.add('out'); hit = true; }
      });
    } else {
      const p = u.svgPoint(scene, e);
      candles.forEach((c) => {
        if (isOut(c)) return;
        if (Math.hypot(p.x - c._x, p.y - 196) < 30) { c.classList.add('out'); hit = true; }
      });
    }
    if (hit) {
      syncTop();
      puff(e.clientX, e.clientY);
      if (outCount() === candles.length) finishBlow();
    }
  }

  function puff(x, y) {
    const s = document.createElement('span');
    s.className = 'puff';
    s.textContent = '💨';
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.addEventListener('animationend', () => s.remove());
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1200);
  }

  function startBlowMode() {
    if (blowMode || finished) return;
    blowMode = true;
    cursorEl = document.createElement('div');
    cursorEl.className = 'blow-cursor';
    const bc = C.blowCursor || {};
    cursorEl.style.fontSize = (bc.size || 70) + 'px';
    if (bc.image) {
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.style.width = img.style.height = (bc.size || 70) + 'px';
      img.style.objectFit = 'contain';
      img.addEventListener('error', () => { cursorEl.innerHTML = BLOW_SVG; });
      img.src = bc.image;
      cursorEl.appendChild(img);
    } else {
      cursorEl.innerHTML = BLOW_SVG;
    }
    cursorEl.hidden = true;
    cursorEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursorEl);
    stage.classList.add('blow-mode');
    scene.addEventListener('pointermove', blowAt);
    topSvg.addEventListener('pointermove', blowAt);
    scene.addEventListener('pointerdown', blowAt);
    topSvg.addEventListener('pointerdown', blowAt);
    scene.addEventListener('pointerleave', hideCursor);
    topSvg.addEventListener('pointerleave', hideCursor);
    u.show(btnTap, false);
    cake.setHint('tapBlowHint');
  }
  function hideCursor() { if (cursorEl) cursorEl.hidden = true; }
  function stopBlowMode() {
    if (!blowMode) return;
    blowMode = false;
    stage.classList.remove('blow-mode');
    scene.removeEventListener('pointermove', blowAt);
    topSvg.removeEventListener('pointermove', blowAt);
    scene.removeEventListener('pointerdown', blowAt);
    topSvg.removeEventListener('pointerdown', blowAt);
    scene.removeEventListener('pointerleave', hideCursor);
    topSvg.removeEventListener('pointerleave', hideCursor);
    if (cursorEl) cursorEl.remove();
    cursorEl = null;
  }

  btnTap.addEventListener('click', () => {
    if (listening) stopMic();
    u.show(btnBlow, false);
    startBlowMode();
  });

  /* ---- Flavour choice (first thing on this screen): tap to preview, then "Choose this cake" ---- */
  flavorBtns.forEach((b) => {
    b.firstElementChild.style.background = App.flavor.swatch(b.dataset.flavor);
    b.addEventListener('click', () => {
      App.flavor.apply(b.dataset.flavor);
      flavorBtns.forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      if (App.topview) App.topview.render();
    });
  });
  flavorOk.addEventListener('click', () => {
    u.show(flavorsEl, false);
    u.show(flavorOk, false);
    u.show($('#btn-already-cut'), false); // only offered until the cake is chosen
    cake.setHint('blowHint');
    u.show(btnBlow, true);
    u.show(btnTap, true); // always offered: mic OR tap
  });

  /* ---- After the wish --------------------------------------------------- */
  wishOk.addEventListener('click', async () => {
    u.show(wish, false);
    candlesG.classList.add('gone');
    cake.setHint('cutHint');
    await u.sleep(450);
    if (App.topview) App.topview.cutMode(); // cut from the side or from above
    App.cutting.start(async () => {
      App.audio.stop(); // cake is cut: end the music
      await u.sleep(900);
      if (skipped) return;
      // Wish popup (emailed to me), then on to feeding
      App.wishmail.ask(() => {
        cake.setHint('feedHint');
        App.feeding.start(() => {
          hint.textContent = '';
          bubble.textContent = u.fmt(C.feedMessage);
          u.show(bubble, true);
          u.show(btnNext, true);
          btnNext.focus();
        });
      });
    });
  });

  btnNext.addEventListener('click', () => App.screens.show('message'));

  // "Already cut": skip the whole cake ritual and go straight to the message
  $('#btn-already-cut').addEventListener('click', () => {
    skipped = true;
    stopMic();
    u.show(wish, false);
    if (App.dancer) App.dancer.stop();
    App.audio.stop();
    App.screens.show('message');
  });

  App.screens.on('cake', cake.enter);
})();
