// HSE Quest — shared helpers and tuning constants.
window.HSE = window.HSE || {};
document.documentElement.classList.add('js-on'); // hides the 'preview can't run the game' notice
(function (H) {
  'use strict';

  H.CFG = {
    VIEW_W: 1280,
    VIEW_H: 560,
    GROUND: 470,          // y of the walkway surface in world units
    GRAVITY: 2300,
    JUMP_V: 840,          // apex ~153px, so 170px+ walls cannot be jumped
    MOVE: 270,
    SPRINT: 390,          // max horizontal jump ~285px, so 300px+ gaps cannot be jumped
    ACCEL_GROUND: 2600,
    ACCEL_AIR: 1600,
    COYOTE: 0.1,
    JUMP_BUFFER: 0.12,
    LIVES: 3,
    PLAYER_W: 34,
    PLAYER_H: 70,
    FALL_LIMIT: 720
  };

  const mq = (q) => window.matchMedia && window.matchMedia(q).matches;
  H.isTouch = mq('(pointer: coarse)') || 'ontouchstart' in window;
  // Phone held upright: the game asks the player to rotate and pauses meanwhile.
  H.isPortraitPhone = () => H.isTouch && mq('(orientation: portrait)') && Math.min(screen.width, screen.height) < 820;
  // iPhone/iPad Safari cannot go fullscreen from a web page; added to the Home Screen it opens without browser bars.
  H.isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  H.isStandalone = () => !!navigator.standalone || mq('(display-mode: fullscreen)') || mq('(display-mode: standalone)');
  const U = H.util = {};
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // Deterministic PRNG so the procedural scenery is identical on every load.
  U.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return (s % 1000003) / 1000003;
    };
  };
  U.hash = function (n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  U.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  };
  U.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
})(window.HSE);
