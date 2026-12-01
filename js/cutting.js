/* Free-form cake cutting: drag the knife down through the cake anywhere.
   The cut line runs from where the knife entered the cake to where it came out
   (snapped straight); the smaller side becomes the slice that slides to a plate. */
(function () {
  'use strict';
  const App = window.App, u = App.util, $ = u.$;
  const svg = $('#scene'), knife = $('#knife'), guide = $('#cutGuide'), scar = $('#cutScar'),
        slice = $('#sliceMove'), plate2 = $('#plate2'), plate2El = $('#plate2 ellipse'),
        clipMain = $('#clipMainP'), clipSlice = $('#clipSliceP');

  const L = 80, R = 280, TOP = 250, BOTTOM = 336, MIN_Y = 130, MIN_W = 30;
  // Where the knife rests: beside the cake (default) or above the centre. Set CONFIG.knifeRest.
  const REST = (window.CONFIG.knifeRest === 'center') ? { x: 180, y: 172 } : { x: 288, y: 200 };
  const Y0 = 226, Y1 = 356; // clip region extents (cake art spans y 244–342)
  let kx = REST.x, ky = REST.y, xt = null;
  let active = false, cutting = false, locked = false;
  let offX = 0, offY = 0, onDone = null;

  function setKnife(x, y, angle) {
    kx = x; ky = y;
    knife.setAttribute('transform', 'translate(' + x + ' ' + y + ')' + (angle ? ' rotate(' + angle.toFixed(1) + ')' : ''));
  }
  // Knife orientation: far from the cake it tilts its tip toward the cake and shows its
  // flat side; as it enters the cake it straightens and turns edge-on (thin blade, edge down).
  const art = $('#knifeArt'), clipper = $('#knifeClip');
  function pose(x, y, vel) {
    const f = u.clamp((TOP - y) / 40, 0, 1); // 1 = away from the cake, 0 = cutting
    const toward = u.clamp((x - 180) * 0.15, -16, 16) * f;
    setKnife(x, y, u.reducedMotion() ? toward : toward + (vel || 0));
    art.setAttribute('transform', 'scale(' + (0.3 + 0.7 * f).toFixed(2) + ' 1)');
    // Over the cake the blade sinks into it: only the part above the cake top is drawn
    const inCake = y > TOP && x > L - 4 && x < R + 4;
    clipper.setAttribute('clip-path', inCake ? 'url(#clipAboveCake)' : '');
    if (!inCake) clipper.removeAttribute('clip-path');
  }
  function setScar() {
    if (xt === null || ky <= TOP + 2) { scar.style.opacity = '0'; return; }
    scar.setAttribute('x1', xt);
    scar.setAttribute('y1', TOP);
    scar.setAttribute('x2', kx);
    scar.setAttribute('y2', Math.min(ky, BOTTOM));
    scar.style.opacity = '1';
  }

  // x of the cut line at height y
  const lineX = (xb, y) => xt + (xb - xt) * (y - TOP) / (BOTTOM - TOP);

  async function reject() {
    locked = true; // ignore the rest of this drag; the knife just stays where it is
    App.cake.setHint('cutEdge');
  }

  async function complete() {
    let xb = xt + u.clamp(kx - xt, -50, 50); // rough swipes get straightened
    const xm = (xt + xb) / 2;
    const leftW = xm - L, rightW = R - xm;
    const sliceRight = rightW <= leftW;
    const w = Math.min(leftW, rightW);
    if (w < MIN_W || xm < L || xm > R) { reject(); return; }

    cutting = true;
    active = false;
    const x0 = lineX(xb, Y0), x1 = lineX(xb, Y1);
    const dx = sliceRight ? 30 : -30;
    const cx = sliceRight ? (xm + R) / 2 : (L + xm) / 2;

    // Split the cake art along the cut line
    if (sliceRight) {
      clipSlice.setAttribute('d', 'M' + x0 + ' ' + Y0 + ' H300 V' + Y1 + ' H' + x1 + ' Z');
      clipMain.setAttribute('d', 'M60 ' + Y0 + ' H' + x0 + ' L' + x1 + ' ' + Y1 + ' H60 Z');
    } else {
      clipSlice.setAttribute('d', 'M60 ' + Y0 + ' H' + x0 + ' L' + x1 + ' ' + Y1 + ' H60 Z');
      clipMain.setAttribute('d', 'M' + x0 + ' ' + Y0 + ' H300 V' + Y1 + ' H' + x1 + ' Z');
    }
    App.cutting.info = { cx, w, side: sliceRight ? 'right' : 'left' };

    // snap the knife and scar onto the straightened line
    setKnife(xb, BOTTOM);
    scar.setAttribute('x1', xt); scar.setAttribute('y1', TOP);
    scar.setAttribute('x2', xb); scar.setAttribute('y2', BOTTOM);
    scar.style.opacity = '1';
    App.cake.setHint('cutDone');

    plate2El.setAttribute('cx', cx + dx);
    plate2El.setAttribute('rx', Math.max(66, w / 2 + 28));
    await u.tween(300, (k) => { plate2.style.opacity = k; });
    const wedge = $('#sliceWedge');
    wedge.textContent = '';
    App.sliceArt(wedge, u.clamp(w, 52, 110));
    await u.tween(900, (k) => {
      slice.setAttribute('transform', 'translate(' + dx * k + ' ' + 72 * k + ')');
      const f = u.clamp((k - 0.35) / 0.4, 0, 1); // slab turns into the wedge as it slides
      slice.style.opacity = 1 - f;
      wedge.setAttribute('transform', 'translate(' + (cx + dx * k) + ' ' + (341 + 72 * k) + ')');
      wedge.style.opacity = f;
    }, u.easeInOut);
    const y0 = ky;
    await u.tween(350, (k) => {
      setKnife(xb, y0 - 120 * k);
      knife.style.opacity = 1 - k;
    });
    u.show(knife, false);
    scar.style.opacity = '0';
    if (App.dancer) App.dancer.stop();
    if (onDone) onDone();
  }

  /* Smooth following: the knife eases toward the pointer every frame and tilts a
     little as it swings, instead of jumping to each pointer event. */
  let tx = REST.x, ty = REST.y, dragging = false, looping = false, lastT = 0;

  function follow(now) {
    if (cutting) { looping = false; return; }
    const dt = Math.min(now - lastT || 16, 50);
    lastT = now;
    const k = u.reducedMotion() ? 1 : 1 - Math.exp(-dt / 55); // ~55 ms glide
    const nx = kx + (tx - kx) * k, ny = ky + (ty - ky) * k;
    const angle = u.reducedMotion() ? 0 : u.clamp((tx - nx) * 0.5, -10, 10);
    pose(nx, ny, angle);

    if (dragging && !locked) {
      if (ny < TOP) xt = null;
      else if (xt === null) xt = nx;
      setScar();
      if (ny >= BOTTOM - 2) {
        if (xt === null) xt = nx;
        looping = false;
        complete();
        return;
      }
    }
    if (dragging || Math.abs(tx - nx) > 0.2 || Math.abs(ty - ny) > 0.2) {
      requestAnimationFrame(follow);
    } else {
      pose(tx, ty, 0);
      looping = false;
    }
  }
  function kick() {
    if (looping) return;
    looping = true;
    lastT = performance.now();
    requestAnimationFrame(follow);
  }

  u.makeDraggable(knife, svg, {
    canStart: () => active && !cutting,
    start(p) {
      locked = false;
      dragging = true;
      knife.classList.add('touched'); // stop the "grab me" ring for good
      xt = ky >= TOP ? kx : null;
      setScar();
      offX = kx - p.x;
      offY = ky - p.y;
      tx = kx; ty = ky;
      kick();
    },
    move(p) {
      if (cutting || locked) return;
      tx = u.clamp(p.x + offX, 30, 330);
      ty = u.clamp(p.y + offY, MIN_Y, BOTTOM);
      kick();
    },
    end() {
      dragging = false;
      locked = false;
      if (!cutting) { xt = null; setScar(); } // knife stays wherever you dropped it
      kick();
    }
  });

  App.cutting = {
    info: null,
    // Cut straight down at side-view x (used by the top-down view). false if it's too near the edge.
    cutFromTop(x) {
      if (!active || cutting) return false;
      if (Math.min(x - L, R - x) < MIN_W) return false;
      if (App.topview) App.topview.lock(); // back to the side view to watch the slice come away
      cutting = true;
      xt = x;
      u.tween(280, (k) => { pose(x, 190 + (BOTTOM - 190) * k, 0); kx = x; setScar(); }).then(() => {
        cutting = false;
        kx = x; ky = BOTTOM; setKnife(x, BOTTOM);
        complete();
      });
      return true;
    },
    start(cb) {
      onDone = cb;
      active = true;
      cutting = false;
      knife.style.opacity = 1;
      knife.classList.remove('touched');
      u.show(guide, false); // no fixed cut line any more: cut wherever you like
      u.show(knife, true);
      if (App.dancer) App.dancer.start();
      pose(REST.x, REST.y, 0);
      tx = REST.x; ty = REST.y;
      xt = null;
      setScar();
    }
  };
})();
