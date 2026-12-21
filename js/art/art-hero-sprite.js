// HSE Quest — the approved HSE HERO character, drawn from the supplied PNG art (assets/hero).
//
// Body: the no-PPE frames (idle ×4, walk ×6). PPE: separate layers per frame (helmet, goggles, ear defenders,
// vest, gloves) cut from the matching full-PPE frames and registered onto the body by tools/hero-rig
// (see assets/hero/README.md). Only the items in pose.ppe are drawn, so the engineer visibly puts on each
// item as it is collected, in every animation state.
//
// States: idle (breathing loop) · walk / run (frames advance with distance travelled, so feet keep pace with
// speed) · jump · fall · interact · celebrate. Art for run, jump, fall, interact and celebrate has not been
// supplied yet; those states re-use the closest supplied frames (listed in assets/hero/README.md).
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
  const IDLE_FPS = 6;
  const WALK_CYCLE = 3.9;                  // player.walk units per 6-frame cycle (≈70 px travelled = two steps)
  // ppe id in the game → layer name in the rig
  const PPE_LAYER = { vest: 'vest', gloves: 'gloves', hearing: 'earmuffs', hardhat: 'helmet', goggles: 'goggles' };
  const ORDER = ['vest', 'gloves', 'earmuffs', 'helmet', 'goggles'];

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
  const ready = () => pending === 0 && !failed.length;

  // Which frame to show. Exposed for tests.
  function pick(pose) {
    const moving = pose.speed > 20 && !pose.air;
    const t = +pose.time || 0;
    if (pose.air) return pose.vy < 0 ? { state: 'jump', set: 'walk', i: 2 } : { state: 'fall', set: 'walk', i: 1 };
    if (moving) {
      const ph = ((pose.walk % WALK_CYCLE) + WALK_CYCLE) % WALK_CYCLE;
      return { state: pose.speed > 300 ? 'run' : 'walk', set: 'walk', i: Math.floor(ph / WALK_CYCLE * 6) % 6 };
    }
    const i = ((Math.floor(t * IDLE_FPS) % 4) + 4) % 4;
    if (pose.work) return { state: 'interact', set: 'idle', i };
    if (pose.mood === 'happy') return { state: 'celebrate', set: 'idle', i };
    return { state: 'idle', set: 'idle', i };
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
    if (devPx > RIG_H * 1.4 && allPPE && p.set === 'idle') {
      // large and fully equipped (title screen): use the full-resolution approved frames
      const k = DRAW_H / BIG.bodyH, im = BIG.imgs[p.i], an = BIG.anchors[p.i];
      ctx.scale(k, k); ctx.drawImage(im, -an[0], -an[1]);
    } else {
      const fr = states[p.set][p.i];
      ctx.scale(K, K);
      const ox = -fr.anchor[0], oy = -fr.anchor[1];
      ctx.drawImage(ppe.has('hardhat') ? fr.L.base_hat : fr.L.base, ox, oy);
      for (const layer of ORDER) {
        const id = Object.keys(PPE_LAYER).find((k) => PPE_LAYER[k] === layer);
        if (ppe.has(id) && fr.L[layer]) ctx.drawImage(fr.L[layer], ox, oy);
      }
    }
    ctx.restore();
  };
})(window.HSE);
