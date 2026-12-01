/* Extra (b): mini player for the one song in config.song. Remove this file + #extra-player to drop it. */
(function () {
  'use strict';
  const root = document.getElementById('extra-player');
  if (!root) return;
  const App = window.App, C = window.CONFIG, u = App.util;
  if (!App.audio.hasSong()) { root.remove(); return; }

  root.className = 'extra card player';
  root.innerHTML =
    '<button type="button" class="play" aria-label="Play"></button>' +
    '<div class="meta"><b class="song-title"></b><span class="song-artist"></span>' +
    '<input type="range" min="0" max="1000" value="0" aria-label="Song position"></div>';
  root.querySelector('.song-title').textContent = u.fmt(C.song.title);
  root.querySelector('.song-artist').textContent = u.fmt(C.song.artist);
  const btn = root.querySelector('.play'), range = root.querySelector('input');
  let seeking = false;

  function el() { return App.audio.element(); }
  function paint() {
    const e = el();
    const playing = e && !e.paused;
    btn.textContent = playing ? '⏸' : '▶';
    btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  btn.addEventListener('click', () => App.audio.toggle());
  range.addEventListener('pointerdown', () => { seeking = true; });
  range.addEventListener('change', () => {
    const e = el();
    if (e && isFinite(e.duration)) e.currentTime = (range.value / 1000) * e.duration;
    seeking = false;
  });

  const e = el();
  if (e) {
    e.addEventListener('play', paint);
    e.addEventListener('pause', paint);
    e.addEventListener('timeupdate', () => {
      if (!seeking && isFinite(e.duration) && e.duration > 0) range.value = (e.currentTime / e.duration) * 1000;
    });
    e.addEventListener('error', () => root.remove());
  }
  paint();
})();
