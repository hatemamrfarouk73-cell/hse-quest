// HSE Quest — the approved HSE HERO character, drawn from the supplied PNG art (assets/hero).
//
// Body: the no-PPE frames (idle ×4, walk ×8, jump ×8). Helmet: in the walk set the supplied Helmet stage is used as the body
// (base_hat); in the idle set it is a layer. Goggles, ear defenders, vest and gloves: separate layers per frame, cut
// from the supplied PPE stages and registered onto the body by tools/hero-rig (see assets/hero/README.md). Only the items in pose.ppe are drawn, so the engineer visibly puts on each
// item as it is collected, in every animation state.
//
// States: idle (full outfit: the approved idle frames as supplied; otherwise the two standing frames of the jump sheet) · walk / run (frames advance with distance travelled, so feet keep pace with
// speed) · jump / fall (frame chosen by vertical speed) · landing crouch · interact · celebrate. Art for run, fall,
// interact and celebrate has not been supplied yet; those states re-use the closest supplied frames
// (listed in assets/hero/README.md). Boots show only in the jump set (the walk and idle bodies already wear boots).
// The title screen (large, all PPE) uses the full-resolution idle frames assets/hero/idle_01..04.png.
// Until the images have loaded the previous code-drawn engineer is used.
(function (H) {
  'use strict';
  const A = H.art;
  const SRC = window.HSE_ASSETS || {};
  const RIG = H.HERO_RIG;
  const DIR = 'assets/hero/rig/';
  const DRAW_H = 92;                       // world units from helmet top to sole (hitbox is 70)
  const RIG_H = 703 * RIG.scale;           // that height in rig pixels
  const K = DRAW_H / RIG_H;
  const STAND_FPS = 1.25;                 // slow swap between the two standing frames
  const WALK_CYCLE = 6.6;                  // player.walk units per 8-frame cycle (≈120 px travelled = two strides)
  // ppe id in the game → layer name in the rig
  const PPE_LAYER = { boots: 'boots', vest: 'vest', gloves: 'gloves', hearing: 'earmuffs', hardhat: 'helmet', goggles: 'goggles' };
  const ORDER = ['boots', 'vest', 'gloves', 'earmuffs', 'helmet', 'goggles'];

  let pending = 0, failed = [];
  const cache = {};
  function img(path) {
    if (cache[path]) return cache[path];
    const im = new Image(); pending++;
    im.onload = () => { pending--; };
    im.onerror = () => { pending--; failed.push(path); console.warn('HSE hero art missing: ' + path); };
    im.src = SRC[path] || path;
    return (cache[path] = im);
  }
  const states = {};
  for (const st in RIG.states) {
    states[st] = RIG.states[st].map((fr) => {
      const L = {};
      for (const k in fr.layers) L[k] = img(DIR + fr.layers[k]);
      return { anchor: fr.anchor, L };
    });
  }
  // full-resolution full-PPE idle frames for the title screen
  const BIG = {
    imgs: ['idle_01', 'idle_02', 'idle_03', 'idle_04'].map((n) => img('assets/hero/' + n + '.png')),
    anchors: [[347.9, 711], [280.7, 710], [219.5, 711], [152.9, 711]], bodyH: 696
  };
  // in-game size copies of the approved idle frames (scaled once, so each frame is not resampled from 724 px)
  const SMALL = 0.4, smallC = [];
  function smallIdle(i) {
    if (smallC[i]) return smallC[i];
    const im = BIG.imgs[i], c = document.createElement('canvas');
    c.width = Math.ceil(im.naturalWidth * SMALL); c.height = Math.ceil(im.naturalHeight * SMALL);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    return (smallC[i] = c);
  }
  const STAND_FIT = () => RIG.states.jump[0].anchor[1] / RIG.states.jump[7].anchor[1];
  const ready = () => pending === 0 && !failed.length;

  // Which frame to show. Exposed for tests.
  function pick(pose) {
    const moving = pose.speed > 20 && !pose.air;
    const t = +pose.time || 0;
    if (pose.air) {
      // supplied jump frames: 3 push-off · 4 rising · 5 top of the arc · 6 coming down
      const vy = +pose.vy || 0;
      const i = vy < -620 ? 2 : vy < -220 ? 3 : vy < 220 ? 4 : 5;
      return { state: i < 5 ? 'jump' : 'fall', set: 'jump', i };
    }
    if (pose.land > 0 && !moving) return { state: 'land', set: 'jump', i: 6 };   // landing crouch
    if (moving) {
      const ph = ((pose.walk % WALK_CYCLE) + WALK_CYCLE) % WALK_CYCLE;
      const n = states.walk.length;
      return { state: pose.speed > 300 ? 'run' : 'walk', set: 'walk', i: Math.floor(ph / WALK_CYCLE * n) % n };
    }
    // standing: the two standing frames of the supplied jump sheet (1 and 8), same style as the walk and jump
    const i = (Math.floor(t * STAND_FPS) % 2) ? 7 : 0;
    if (pose.work) return { state: 'interact', set: 'jump', i };
    if (pose.mood === 'happy') return { state: 'celebrate', set: 'jump', i };
    return { state: 'idle', set: 'jump', i };
  }

  A.heroSprite = {
    ready, pick, RIG, DRAW_H,
    status() {
      return Object.keys(cache).map((p) => ({ file: p, loaded: cache[p].complete && cache[p].naturalWidth > 0, w: cache[p].naturalWidth, h: cache[p].naturalHeight }));
    },
    failed: () => failed.slice()
  };

  const drawCode = A.drawPlayer;
  A.drawPlayerCode = drawCode;
  // Same signature as before: (x, y) = feet centre on the ground; pose.facing < 0 mirrors to face left.
  A.drawPlayer = function (ctx, x, y, pose) {
    if (!ready()) return drawCode(ctx, x, y, pose);
    const ppe = pose.ppe || new Set();
    ctx.save();
    ctx.translate(x, y);
    if (!pose.air) A.shadow(ctx, 0, 1, 20, 4);
    if (pose.facing < 0) ctx.scale(-1, 1);
    if (pose.hurt) ctx.globalAlpha *= 0.55;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const m = ctx.getTransform(), devPx = Math.hypot(m.a, m.b) * DRAW_H;
    const allPPE = H.PPE_ORDER.every((p) => ppe.has(p));
    const p = pick(pose);
    if (allPPE && p.set === 'jump' && (p.i === 0 || p.i === 7)) {
      // standing with the full outfit: the approved idle art itself (4 frames at 6 fps), as supplied
      const bi = ((Math.floor((+pose.time || 0) * 6) % 4) + 4) % 4;
      const big = devPx > 300, im = big ? BIG.imgs[bi] : smallIdle(bi), s = big ? 1 : SMALL;
      const k = DRAW_H / BIG.bodyH / s, an = BIG.anchors[bi];
      ctx.scale(k, k); ctx.drawImage(im, -an[0] * s, -an[1] * s);
    } else {
      const fr = states[p.set][p.i];
      ctx.scale(K, K);
      // jump frame 8 is drawn slightly larger in the sheet than frame 1; match their heights while standing
      if (p.set === 'jump' && p.i === 7) { const f = STAND_FIT(); ctx.scale(f, f); }
      const ox = -fr.anchor[0], oy = -fr.anchor[1];
      ctx.drawImage(ppe.has('hardhat') ? fr.L.base_hat : fr.L.base, ox, oy);   // base_hat = body wearing the helmet (or the body with the hair tucked under a helmet layer)
      for (const layer of ORDER) {
        const id = Object.keys(PPE_LAYER).find((k) => PPE_LAYER[k] === layer);
        if (ppe.has(id) && fr.L[layer]) ctx.drawImage(fr.L[layer], ox, oy);
      }
    }
    ctx.restore();
  };
})(window.HSE);
