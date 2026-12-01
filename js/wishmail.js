/* Email to me via EmailJS: the birthday wish popup, plus a shared App.mail.send() that the
   physical-gift form (extras/giftbox.js) also uses. Everything is skipped (no popup, no network)
   unless CONFIG.wishMail is fully filled in. These are the only places that talk to the network,
   and only when she presses Send. */
(function () {
  'use strict';
  const App = window.App, C = window.CONFIG, u = App.util, T = u.T, $ = u.$;
  const w = C.wishMail || {};
  const enabled = !!(w.enabled && w.serviceId && w.templateId && w.publicKey);

  /* ---- Shared sender -------------------------------------------------------
     The EmailJS template subject should be {{subject}} and the body {{message}}. */
  App.mail = {
    enabled,
    async send(subject, text) {
      const now = new Date().toLocaleString();
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: w.serviceId,
          template_id: w.templateId,
          user_id: w.publicKey,
          template_params: {
            subject,
            message: text,
            name: C.herName,
            time: now,
            // older names, kept so an earlier template version still works
            wish: text, her_name: C.herName, my_name: C.myName, sent_at: now
          }
        })
      });
      if (!res.ok) throw new Error('bad status');
    }
  };

  /* ---- Wish popup ------------------------------------------------------------ */
  const box = $('#wishmail'), form = $('#wishmail-form'), ta = $('#wishmail-text'),
        send = $('#wishmail-send'), skip = $('#wishmail-skip'), msg = $('#wishmail-msg');
  let done = null;

  function close() {
    u.show(box, false);
    const cb = done; done = null;
    if (cb) cb();
  }

  async function submit(e) {
    e.preventDefault();
    const text = ta.value.trim();
    if (!text) return;
    send.disabled = true;
    msg.textContent = '';
    try {
      await App.mail.send(u.fmt(C.wishMailSubject || '{her} made a birthday wish 💌'), text);
      send.hidden = true;
      skip.hidden = true;
      ta.disabled = true;
      msg.textContent = T('wishMailThanks');
      App.confetti.burst();
      await u.sleep(2200);
      close();
    } catch (err) {
      msg.textContent = T('wishMailError');
      send.disabled = false;
    }
  }

  form.addEventListener('submit', submit);
  skip.addEventListener('click', close);

  App.wishmail = {
    // Opens the popup; calls cb once she has sent, skipped or closed it (right away if mail is off).
    // again: true when opened from the Extras button, so the skip button just says "Close".
    ask(cb, again) {
      if (!enabled) { if (cb) cb(); return; }
      done = cb || null;
      ta.value = '';
      ta.disabled = false;
      send.hidden = false;
      send.disabled = false;
      skip.hidden = false;
      skip.textContent = T(again ? 'wishMailClose' : 'wishMailSkip');
      msg.textContent = '';
      u.show(box, true);
      ta.focus();
    }
  };
})();
