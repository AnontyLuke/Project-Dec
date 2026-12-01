/* ==========================================================================
   config.js — EVERYTHING you'll want to change lives in this file.
   Use {her} and {me} anywhere in text; they are replaced by the names below.
   File paths are relative to index.html (no leading slash).
   ========================================================================== */
window.CONFIG = {
  /* ---- Names ---------------------------------------------------------- */
  herName: "Yashaswi",
  myName: "Prithak",
  pageTitle: "A gift for {her} 💗",

  /* ---- Music ----------------------------------------------------------
     Put an MP3 or M4A in assets/audio/ and set file below, e.g.
     file: "assets/audio/our-song.mp3". Leave "" for no music at all.      */
  song: {
    file: "",
    title: "Our Song",
    artist: "{me}"
  },
  musicVolume: 0.5,

  /* ---- Cake -----------------------------------------------------------*/
  knifeRest: "side", // where the knife waits: "side" (beside the cake) or "center" (above it)
  candleCount: 4,
  blowSensitivity: 5,  // mic sensitivity 1–10: 5 = medium. Raise (6, 7…) if blowing isn't picked up, lower (4, 3…) if talking or noise puts the candles out
  blowSeconds: 0.6,    // total seconds of blowing needed to put every candle out

  /* ---- Blow cursor (tap-to-blow mode) -----------------------------------
     Leave image "" to use the drawn lips. Or put your own image (PNG with a
     transparent background works best) in assets/images/ and set e.g.
     image: "assets/images/blow.png". Only use images you have the rights to. */
  blowCursor: { image: "", size: 70 },

  /* ---- Avatar ("me") for the feeding step ------------------------------
     type: "cartoon" or "photo".
     For a photo: put it in assets/images/ (square-ish, face centred), set
     type: "photo" and photo: "assets/images/me.jpg". mouthX/mouthY say where
     the mouth is inside the photo (0–1 from the top-left); nudge until the
     "open mouth" lines up.                                                 */
  avatar: {
    type: "photo",
    photo: "assets/images/me.jpg",
    mouthX: 0.49,
    mouthY: 0.77,
    skin: "#f3c9a5",
    hair: "#3b2a28",
    shirt: "#b8d8f0",
    glasses: false
  },
  feedMessage: "Mmm… best cake ever. But you're still the sweetest thing here 😘",

  /* ---- Birthday message screen ----------------------------------------*/
  birthdayMessage: {
    title: "Happy Birthday, Babyy! 🎂",
    paragraphs: [
      "Another year of you being the best part of my days.",
      "I wish I could be there to celebrate in person, so I built you this little corner of the internet instead.",
      "Open everything. There's a lot of love hidden in here."
    ],
    signature: "— Your Babyy"
  },

  /* ---- Gift boxes (15) --------------------------------------------------
     Tap a box -> a pop-up opens with the text from its file in assets/text/
     (01.txt … 15.txt; a blank line = new paragraph). If a file is empty or can't
     be loaded, the "message" below is shown instead.                          */
  videos: [
    { title: "Open me first 💗", file: "assets/text/01.txt", message: "" },
    { title: "Why I love you", file: "assets/text/02.txt", message: "" },
    { title: "Our best memory", file: "assets/text/03.txt", message: "" },
    { title: "For when you're sad", file: "assets/text/04.txt", message: "" },
    { title: "A silly one", file: "assets/text/05.txt", message: "" },
    { title: "Things I admire", file: "assets/text/06.txt", message: "" },
    { title: "A little song", file: "assets/text/07.txt", message: "",
      // plays assets/audio/Peelo.mp3 from 0:30 for 60 seconds (audio only, no video). Put the MP3 there.
      clip: { file: "assets/audio/Peelo.mp3", start: 30, length: 60 } },
    { title: "Matching", file: "assets/text/08.txt", message: "" },
    { title: "Our future plans", file: "assets/text/09.txt", message: "" },
    { title: "Just because", file: "assets/text/10.txt", message: "" },
    { title: "Miss you", file: "assets/text/11.txt", message: "" },
    { title: "Thank you", file: "assets/text/12.txt", message: "" },
    { title: "My favourite things", file: "assets/text/13.txt", message: "" },
    { title: "Promise", file: "assets/text/14.txt", message: "" },
    { title: "The last one 💌", file: "assets/text/15.txt", message: "" }
  ],

  /* ---- Letter -----------------------------------------------------------
     mode: "text"  -> shows text below (blank line = new paragraph)
     mode: "image" -> shows image (a photo/scan of a handwritten letter);
                      falls back to the text if the image is missing.        */
  letter: {
    mode: "text",
    fontPx: 17,                          // letter text size in pixels: smaller = fewer pages
    file: "assets/letter/letter.txt",   // the letter text; if it's empty, the text below is used instead
    image: "assets/images/letter.jpg",
    imageAlt: "A handwritten letter",
    title: "Dear Babyyyy,",
    text:
`This is a placeholder letter. Replace it with your own words in js/config.js.

Write about how you met, the moments that made you smile, and what you're looking forward to.

Long text scrolls nicely inside the letter, so don't hold back.

Happy birthday, my love.`,
    signature: "Forever yours,\nYour Babyy"
  },

  /* ---- Extras -----------------------------------------------------------*/
  // When the long distance began: 13 September 2025. Add a time/offset if you want, e.g. "2025-09-13T18:30:00".
  distanceSince: "2025-09-13T00:00:00",

  // Email to you (EmailJS). Powers three things: the wish popup after the cake is cut, the
  // "make a wish again" button, and the "what physical gift would you like" form (both in Extras).
  // In the EmailJS template, set the Subject to {{subject}} and the body to use {{message}}.
  // Set enabled: false and all three are hidden.
  wishMail: {
    enabled: true,
    serviceId: "service_penbxrb",
    templateId: "template_50iny1t",
    publicKey: "jj5Fc9t8Y3qUP3PV2"
  },
  wishMailSubject: "{her} made a birthday wish 💌",
  giftMailSubject: "{her}'s gift request 🎁",

  /* ---- All other on-screen text -----------------------------------------*/
  text: {
    openTitle: "Tap to open your gift",
    openSub: "A little something for {her} 💗",
    openAria: "Tap to open your gift",

    cakeTitle: "It's your day, make a wish, babyy",
    blowHint: "Make a wish, then blow out the candles — use your mic or just tap.",
    blowBtn: "🎤 Blow into the mic",
    listening: "Listening… blow gently into the microphone!",
    micFallback: "Couldn't use the microphone — tap to blow instead.",
    micDenied: "Microphone access is blocked. Allow it in the address bar and try again, or tap to blow instead.",
    micInsecure: "The microphone only works on a secure (https) page — tap to blow instead.",
    micSilent: "I can't hear anything. Check your microphone isn't muted, or tap to blow instead.",
    tapBlowBtn: "👆 Tap to blow",
    tapBlowHint: "Move the lips over each flame to blow it out! (On a phone, swipe your finger over the candles.)",
    wishTitle: "Make a wish ✨",
    wishBody: "Close your eyes and wish for something wonderful.",
    wishBtn: "Wish made 💫",
    flavorHint: "Which cake would you like? Tap one to preview it, then choose it.",
    flavorRed: "Red Velvet",
    flavorCheese: "Cheesecake",
    flavorBlue: "Blueberry",
    flavorOk: "Choose this cake 🍰",
    topViewBtn: "👀 Top view",
    sideViewBtn: "↩ Side view",
    cutHint: "Drag the knife down through the cake wherever you want to cut it.",
    topCutHint: "Pick up the knife on the table and drag it right across the cake: it cuts by itself 🔪",
    cutEdge: "Cut a little further in from the edge, right through the cake.",
    cutDone: "Perfect slice! 🍰",
    feedHint: "Now feed me! Drag the slice to my mouth… or smear it on my face 😝",
    feedMiss: "Oops, missed me! Try again.",
    cakeNext: "Read my message 💌",
    alreadyCut: "Already cut",

    messageNext: "Open my gifts 🎁",

    videosTitle: "Little gifts for you",
    videosSub: "Tap a box to read what's inside.",
    videosProgress: "{n} of {total} opened",
    videoMissing: "This video isn't ready yet — check back soon 💗",
    videoOpenLabel: "Open gift {n}: {title}",
    closeLabel: "Close message",

    letterTitle: "A letter for you",
    letterHint: "Tap the envelope to open it.",
    letterOpenAria: "Open the letter",
    letterFold: "Fold the letter",
    letterNext: "More surprises 🎁",

    extrasTitle: "A few more surprises",
    extrasSub: "Just a few extra things for you.",
    countdownTitle: "Our long distance so far 💗",
    sinceLabel: "Since",
    countdownDays: "days",
    countdownHours: "hours",
    countdownMins: "minutes",
    wishMailTitle: "Your birthday wish 💌",
    wishMailBody: "Write down the wish you made. It goes straight to me.",
    wishMailPlaceholder: "I wish for…",
    wishMailSend: "Send my wish ✨",
    wishMailSkip: "Already wished",
    wishMailClose: "Close",
    wishMailThanks: "Your wish is on its way 💫",
    wishMailError: "Couldn't send it. Check your connection and try again.",

    wishAgainTitle: "Want to make another wish?",
    wishAgainBtn: "Make a wish 💌",

    giftAskTitle: "What gift would you like?",
    giftAskBody: "Tell me what physical gift you'd love and I'll make it happen.",
    giftPlaceholder: "I'd love…",
    giftSend: "Send it to me 🎁",
    giftThanks: "Got it! I'll see what I can do 💝",
    giftError: "Couldn't send it. Check your connection and try again.",

    navMessage: "Message",
    navVideos: "Gifts",
    navLetter: "Letter",
    navExtras: "Extras",
    musicOn: "Music on",
    musicOff: "Music off"
  }
};
