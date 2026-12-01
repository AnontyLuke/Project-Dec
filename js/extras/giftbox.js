/* Extra (c): "what physical gift would you like?" form, emailed to me via EmailJS.
   Hidden unless CONFIG.wishMail is set up. Remove this file + #extra-gift to drop it. */
(function () {
  'use strict';
  const root = document.getElementById('extra-gift');
  if (!root) return;
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T;
  if (!App.mail || !App.mail.enabled) { root.remove(); return; }

  root.className = 'extra card giftask';
  root.innerHTML =
    '<div class="star" aria-hidden="true">🎁</div>' +
    '<h3 class="extra-title"></h3><p class="extra-sub"></p>' +
    '<form><textarea rows="3" maxlength="600" required></textarea>' +
    '<button type="submit" class="btn"></button></form><p class="form-msg" aria-live="polite"></p>';
  root.querySelector('.extra-title').textContent = T('giftAskTitle');
  root.querySelector('.extra-sub').textContent = T('giftAskBody');
  const ta = root.querySelector('textarea'), btn = root.querySelector('button'),
        form = root.querySelector('form'), msg = root.querySelector('.form-msg');
  ta.placeholder = T('giftPlaceholder');
  ta.setAttribute('aria-label', T('giftAskTitle'));
  btn.textContent = T('giftSend');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    btn.disabled = true;
    msg.textContent = '';
    try {
      await App.mail.send(u.fmt(C.giftMailSubject || "{her}'s gift request 🎁"), text);
      ta.value = '';
      msg.textContent = T('giftThanks');
      App.confetti.burst();
    } catch (err) {
      msg.textContent = T('giftError');
    }
    btn.disabled = false;
  });
})();
