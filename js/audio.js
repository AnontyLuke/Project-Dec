/* Background music + party-popper sound + a small mute button.
   - If CONFIG.song.file is set, that MP3/M4A is played.
   - Otherwise a "Happy Birthday" music box is synthesized with WebAudio (no files needed).
   Set CONFIG.synthSong = false to turn the synthesized song off. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util;
  const a = (App.audio = {});
  let el = null, wanted = false, resumeAfter = false, btn = null, broken = false;

  const useSynth = () => !(C.song && C.song.file) && C.synthSong !== false;
  const volume = () => (typeof C.musicVolume === 'number' ? C.musicVolume : 0.5);

  /* ---------------- Synthesized engine ---------------- */
  const BEAT = 0.52; // seconds per beat (music-box tempo)
  const f = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Happy Birthday in F major, 3/4. [midi, beats]; two silent beats close the loop.
  const MELODY = [
    [60, .75], [60, .25], [62, 1], [60, 1], [65, 1], [64, 2],
    [60, .75], [60, .25], [62, 1], [60, 1], [67, 1], [65, 2],
    [60, .75], [60, .25], [72, 1], [69, 1], [65, 1], [64, 1], [62, 2],
    [70, .75], [70, .25], [69, 1], [65, 1], [67, 1], [65, 2]
  ];
  const BASS = [53, 48, 48, 53, 53, 53, 58, 53]; // one root per bar (8 bars)
  const LOOP_BEATS = 26;
  const SCORE = (() => {
    const ev = []; let t = 0;
    MELODY.forEach(([m, d]) => { ev.push({ t, m, d }); t += d; });
    BASS.forEach((b, i) => ev.push({ t: i * 3, b }));
    return ev.sort((x, y) => x.t - y.t);
  })();

  let ctx = null, master = null, musicBus = null, sfxBus = null, reverb = null, noise = null;
  let playing = false, timer = null, idx = 0, base = 0, muted = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = Math.min(1, volume() * 1.3);
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);

    // Small generated reverb tail
    const len = Math.floor(ctx.sampleRate * 2);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let last = 0;
      for (let i = 0; i < len; i++) {
        last = 0.7 * last + (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5) * 0.3;
        d[i] = last;
      }
    }
    reverb = ctx.createConvolver(); reverb.buffer = ir;
    const rg = ctx.createGain(); rg.gain.value = 0.3;
    reverb.connect(rg); rg.connect(master);

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function dest(pan, bus) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(bus); return p;
    }
    return bus;
  }

  // Music-box note: sine + a bright triangle partial at ~3x that dies quickly.
  function note(midi, when, dur, vel, pan) {
    const fr = f(midi), out = ctx.createGain();
    out.connect(dest(pan, musicBus));
    const send = ctx.createGain(); send.gain.value = 0.4;
    out.connect(send); send.connect(reverb);
    const tail = Math.max(dur + 0.55, 0.9);

    const o1 = ctx.createOscillator(), g1 = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = fr;
    g1.gain.setValueAtTime(0.0001, when);
    g1.gain.linearRampToValueAtTime(vel, when + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, when + tail);
    o1.connect(g1); g1.connect(out);
    o1.start(when); o1.stop(when + tail + 0.05);

    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = 'triangle'; o2.frequency.value = fr * 2.998;
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.linearRampToValueAtTime(vel * 0.22, when + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    o2.connect(g2); g2.connect(out);
    o2.start(when); o2.stop(when + 0.26);
  }

  function tick() {
    if (!playing || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    for (;;) {
      const e = SCORE[idx], at = base + e.t * BEAT;
      if (at > now + 0.25) break;
      if (at >= now - 0.05) {
        const when = Math.max(now + 0.01, at);
        if (e.b !== undefined) note(e.b + 12, when, BEAT * 2, 0.34, -0.18);
        else note(e.m + 12, when, e.d * BEAT, 0.5, 0.06);
      }
      if (++idx >= SCORE.length) { idx = 0; base += LOOP_BEATS * BEAT; }
    }
  }

  function synthPlay() {
    const c = ensureCtx();
    if (!c || playing) return;
    const go = () => {
      if (playing) return;
      playing = true; muted = false;
      base = ctx.currentTime + 0.15 - (SCORE[idx].t * BEAT);
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.1);
      timer = setInterval(tick, 80);
      tick(); syncBtn();
    };
    if (c.state === 'suspended') { const p = c.resume(); if (p && p.then) p.then(go).catch(() => {}); else go(); }
    else go();
  }

  function synthPause() {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
    if (ctx && musicBus) { musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); }
    syncBtn();
  }

  // The party popper: a low "thump" plus a burst of air that falls in pitch.
  a.pop = (pan) => {
    if (muted || (!playing && !wanted && !useSynth())) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const go = (t, p) => {
      const out = dest(p, sfxBus);
      const o = c.createOscillator(), og = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      og.gain.setValueAtTime(0.75, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.13);

      const n = c.createBufferSource(); n.buffer = noise;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
      bp.frequency.setValueAtTime(2600, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.28);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.65, t + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      n.connect(bp); bp.connect(ng); ng.connect(out);
      n.start(t, Math.random()); n.stop(t + 0.38);
    };
    const t0 = c.currentTime + 0.02;
    if (typeof pan === 'number') { go(t0, pan); return; }
    go(t0, -0.6); go(t0 + 0.14, 0.6); go(t0 + 0.3, 0); // left, right, centre
    // little sparkle fall as the confetti flies
    [84, 88, 91, 96, 93, 89].forEach((m, i) => {
      const t = t0 + 0.12 + i * 0.05, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f(m);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(dest(i / 5 * 1.2 - 0.6, sfxBus));
      o.start(t); o.stop(t + 0.65);
    });
  };

  /* ---------------- Public API (same as before) ---------------- */
  a.hasSong = () => !!(C.song && C.song.file) && !broken; // an MP3 is configured
  a.hasMusic = () => a.hasSong() || useSynth();

  a.element = () => {
    if (el || !a.hasSong()) return el;
    el = new Audio();
    el.src = C.song.file;
    el.loop = true;
    el.preload = 'metadata';
    el.volume = volume();
    el.addEventListener('error', () => {
      broken = true;
      if (btn) btn.remove();
      btn = null;
    });
    el.addEventListener('play', syncBtn);
    el.addEventListener('pause', syncBtn);
    return el;
  };

  const isOn = () => (a.hasSong() ? !!el && !el.paused : playing);

  function syncBtn() {
    if (!btn) return;
    const on = isOn();
    btn.textContent = on ? '🎵' : '🔇';
    btn.setAttribute('aria-label', u.T(on ? 'musicOn' : 'musicOff'));
    btn.setAttribute('aria-pressed', String(on));
  }

  function makeBtn() {
    if (btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-toggle';
    btn.addEventListener('click', () => a.toggle());
    document.body.appendChild(btn);
    syncBtn();
  }

  // Must be called from a user gesture (iOS requires it).
  a.start = () => {
    if (a.hasSong()) {
      const e = a.element();
      if (!e) return;
      wanted = true;
      const p = e.play();
      if (p && p.catch) p.catch(() => {});
      makeBtn();
    } else if (useSynth()) {
      wanted = true;
      synthPlay();
      makeBtn();
    }
  };

  a.toggle = () => {
    if (a.hasSong()) {
      const e = a.element();
      if (!e) return;
      if (e.paused) { wanted = true; const p = e.play(); if (p && p.catch) p.catch(() => {}); }
      else { wanted = false; e.pause(); }
    } else if (useSynth()) {
      if (playing) { wanted = false; muted = true; synthPause(); }
      else { wanted = true; muted = false; synthPlay(); }
    }
  };

  // Stop for good (e.g. once the cake is cut): fades out, hides the button, never auto-resumes.
  a.stop = () => {
    wanted = false; resumeAfter = false; muted = true;
    if (el) el.pause();
    if (playing) synthPause();
    if (btn) { btn.remove(); btn = null; }
  };

  // Temporarily silence (mic listening, video playing) and restore afterwards.
  a.suspend = () => {
    if (a.hasSong()) {
      if (!el) return;
      resumeAfter = !el.paused;
      el.pause();
    } else if (useSynth()) {
      resumeAfter = playing;
      if (playing) synthPause();
    }
  };
  a.resume = () => {
    if (a.hasSong()) {
      if (el && resumeAfter && wanted) {
        const p = el.play();
        if (p && p.catch) p.catch(() => {});
      }
    } else if (useSynth() && resumeAfter && wanted) {
      synthPlay();
    }
    resumeAfter = false;
  };
})();
