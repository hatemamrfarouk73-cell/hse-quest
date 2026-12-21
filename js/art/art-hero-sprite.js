// HSE Quest — approved HSE HERO sprite (assets/hero). Replaces the code-drawn player with the real PNG frames.
// Only the idle set exists so far: idle_01..04 (543×724 each, identical to the cells of HSE_Idle_Sprite_Sheet.png).
// The character is not at the same spot in each cell, so every frame is registered on its own feet (anchor
// below, measured from the opaque boot pixels) — the PNGs themselves are used unmodified.
// Until the images have loaded (or if one fails) the previous code-drawn engineer is used as a fallback.
(function (H) {
  'use strict';
  const A = H.art;
  const SRC = (window.HSE_ASSETS || {});
  const IDLE = {
    files: ['assets/hero/idle_01.png', 'assets/hero/idle_02.png', 'assets/hero/idle_03.png', 'assets/hero/idle_04.png'],
    // [feet centre x, ground line y] in source pixels, per frame
    anchors: [[347.9, 711], [280.7, 710], [219.5, 711], [152.9, 711]],
    fps: 6,
    bodyH: 696            // source height of the character (helmet top to sole)
  };
  const DRAW_H = 92;      // on-screen height in world units (the old drawing was ~92 tall, hitbox is 70)
  const K = DRAW_H / IDLE.bodyH;

  const frames = IDLE.files.map((f) => {
    const img = new Image();
    const fr = { img, ok: false, failed: false, levels: null, file: f };
    img.onload = () => { fr.ok = img.naturalWidth > 0; };
    img.onerror = () => { fr.failed = true; console.warn('HSE hero sprite missing: ' + f); };
    img.src = SRC[f] || f;
    return fr;
  });
  A.heroSprite = {
    frames, IDLE, DRAW_H,
    ready() { return frames.every((f) => f.ok); },
    status() { return frames.map((f) => ({ file: f.file, loaded: f.ok, failed: f.failed, w: f.img.naturalWidth, h: f.img.naturalHeight })); },
    frameAt(t) { const n = frames.length, i = Math.floor((+t || 0) * IDLE.fps) % n; return i < 0 ? i + n : i; }
  };

  // Downscaled copies (halving steps) so a 724px frame drawn at ~90px stays smooth instead of aliased.
  function level(fr, needH) {
    if (!fr.levels) {
      fr.levels = [{ c: fr.img, s: 1 }];
      let src = fr.img, w = fr.img.naturalWidth, h = fr.img.naturalHeight, s = 1;
      while (h > 120) {
        w = Math.round(w / 2); h = Math.round(h / 2); s /= 2;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(src, 0, 0, w, h);
        fr.levels.push({ c, s }); src = c;
      }
    }
    let best = fr.levels[0];
    for (const l of fr.levels) if (l.c.height >= needH) best = l;
    return best;
  }

  const drawCode = A.drawPlayer;
  A.drawPlayerCode = drawCode;
  // Same signature as before: (x, y) = feet centre on the ground; pose.facing < 0 flips to face left.
  A.drawPlayer = function (ctx, x, y, pose) {
    if (!A.heroSprite.ready()) return drawCode(ctx, x, y, pose);
    const fi = A.heroSprite.frameAt(pose.time || 0), fr = frames[fi], an = IDLE.anchors[fi];
    const run = Math.min(1, (pose.speed || 0) / 390);
    const moving = pose.speed > 20 && !pose.air;
    // no walk/run/jump frames supplied yet: a small step bob + lean keeps movement readable
    const bob = moving ? Math.abs(Math.sin(pose.walk)) * (1.5 + run) : 0;
    ctx.save();
    ctx.translate(x, y);
    if (!pose.air) A.shadow(ctx, 0, 1, 20, 4);
    if (pose.facing < 0) ctx.scale(-1, 1);
    if (pose.hurt) ctx.globalAlpha *= 0.55;
    if (moving) ctx.rotate(run * 0.06);
    ctx.translate(0, -bob);
    const m = ctx.getTransform(), px = Math.hypot(m.a, m.b) * K * fr.img.naturalHeight;
    const lv = level(fr, px);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.scale(K, K);
    ctx.drawImage(lv.c, -an[0], -an[1], fr.img.naturalWidth, fr.img.naturalHeight);
    ctx.restore();
  };
})(window.HSE);
