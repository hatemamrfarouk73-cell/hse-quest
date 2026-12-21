// HSE Quest — art for moving hazards, safety tokens and sky birds.
// PLACEHOLDER ART — each function draws one named asset and can be swapped for approved artwork.
(function (H) {
  'use strict';
  const A = H.art, C = A.C;
  const G = H.CFG.GROUND;

  // ---------- safety token (gold coin with a hard hat, spins) ----------
  A.drawToken = function (ctx, tk, t) {
    const bob = Math.sin(t * 3 + tk.x * 0.05) * 3;
    const spin = Math.cos(t * 3.2 + tk.x * 0.013);
    const sx = Math.max(0.12, Math.abs(spin));
    ctx.save();
    ctx.translate(tk.x, tk.y + bob);
    ctx.scale(sx, 1);
    A.circle(ctx, 0, 0, 13, spin > 0 ? '#ffd43b' : '#f2b705', '#9a6a00', 2.5);
    A.circle(ctx, 0, 0, 9, null, 'rgba(255,255,255,0.65)', 1.5);
    if (spin > 0) {
      // tiny hard hat
      ctx.beginPath(); ctx.arc(0, 3, 7, Math.PI, 0); A.fillStroke(ctx, '#fff8d6', '#9a6a00', 1.5);
      A.rect(ctx, -9, 2.5, 18, 2.5, '#fff8d6', '#9a6a00', 1);
    } else A.text(ctx, '✓', 0, 1, { size: 13, color: '#9a6a00' });
    ctx.restore();
    // glint
    if (sx > 0.85) { ctx.globalAlpha = 0.9; A.circle(ctx, tk.x - 5, tk.y + bob - 6, 2.2, '#fff'); ctx.globalAlpha = 1; }
  };

  // ---------- rolling drums ----------
  A.drawDrum = function (ctx, x, y, r, rot) {
    A.shadow(ctx, x, G + 1, r * 0.9, 4);
    A.circle(ctx, x, y, r, '#2a64a8', C.ol, 2.5);
    A.circle(ctx, x, y, r * 0.72, null, '#7fb2e0', 2);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    A.circle(ctx, r * 0.45, 0, 3.2, '#ffd43b', C.ol, 1.5);
    A.line(ctx, -r * 0.55, 0, r * 0.15, 0, '#1d4c85', 3);
    ctx.restore();
  };
  A.drawDrumStack = function (ctx, d, t) {
    const x = d.x - d.dir * 6, base = G;
    // rack
    const rx = d.dir < 0 ? x : x - 86;
    A.rect(ctx, rx, base - 92, 86, 6, '#8aa0b0', C.ol, 2);
    A.rect(ctx, rx, base - 46, 86, 6, '#8aa0b0', C.ol, 2);
    A.rect(ctx, rx, base - 92, 6, 92, '#5f7889', C.ol, 2);
    A.rect(ctx, rx + 80, base - 92, 6, 92, '#5f7889', C.ol, 2);
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < 2; j++) {
        const dx = rx + 22 + j * 42, dy = base - 20 - k * 46;
        A.circle(ctx, dx, dy, 18, k ? '#e2412f' : '#2a64a8', C.ol, 2);
        A.circle(ctx, dx, dy, 12, null, 'rgba(255,255,255,0.45)', 1.5);
      }
    }
    if (d.active) {
      // missing chock + wobble warning
      const wob = Math.sin(t * 14) * 2;
      A.warnTriangle && A.warnTriangle(ctx, rx + 43, base - 116 + wob, 11);
      A.text(ctx, 'NO CHOCKS', rx + 43, base - 140, { size: 10, color: '#fff', stroke: C.ol, strokeW: 4 });
    } else {
      A.rect(ctx, rx - 2, base - 70, 90, 5, '#2fbf71', C.ol, 1.5);
      A.rect(ctx, rx - 2, base - 24, 90, 5, '#2fbf71', C.ol, 1.5);
      A.pill(ctx, '✔ SECURED', rx + 43, base - 116, '#2fbf71', '#fff');
    }
  };

  // ---------- dropped objects ----------
  A.drawDropSource = function (ctx, d, t) {
    const x = d.x, y = d.topY;
    // tool bucket on the edge of the platform
    A.poly(ctx, [x - 16, y - 24, x + 16, y - 24, x + 12, y, x - 12, y]);
    A.fillStroke(ctx, d.active ? '#f28a1e' : '#2fbf71', C.ol, 2);
    A.line(ctx, x - 13, y - 24, x - 4, y - 38, '#5f7889', 2); A.line(ctx, x + 2, y - 24, x + 10, y - 36, '#5f7889', 2);
    if (!d.active) {
      // toe board + lanyard fitted
      A.rect(ctx, x - 60, y - 2, 120, 10, '#ffd43b', C.ol, 1.5);
      A.pill(ctx, '✔ TOE BOARDS', x, y - 56, '#2fbf71', '#fff');
    }
  };
  A.drawDropped = function (ctx, o, t) {
    if (o.state === 'warn') {
      const p = o.t / o.warn;
      ctx.globalAlpha = 0.25 + 0.5 * p;
      A.ellipse(ctx, o.x, G + 2, 10 + 18 * p, 4 + 3 * p, 'rgba(226,65,47,0.6)', C.red, 2);
      ctx.globalAlpha = 1;
      if (Math.floor(t * 8) % 2) A.text(ctx, '!', o.x, o.y - 50, { size: 26, color: C.red, stroke: '#fff', strokeW: 5, weight: '900' });
      return;
    }
    if (o.state === 'fall') {
      const d = Math.max(0, (G - o.y) / 260);
      A.ellipse(ctx, o.x, G + 2, 10 + 16 * (1 - d), 5, 'rgba(20,40,60,0.3)');
    }
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.state === 'land' ? 1.4 : o.rot);
    if (o.state === 'land') ctx.globalAlpha = Math.max(0, 1 - (o.t - 0.8) / 0.4);
    if (o.kind === 'wrench') {
      A.rrect(ctx, -3, -14, 6, 24, 2, '#b8c6cf', C.ol, 1.5);
      ctx.beginPath(); ctx.arc(0, -16, 7, 0.6, Math.PI * 2 - 0.6 + Math.PI); A.fillStroke(ctx, '#b8c6cf', C.ol, 1.5);
      A.circle(ctx, 0, -18, 3, '#e8eef2');
    } else {
      A.rect(ctx, -3, -10, 6, 18, '#8aa0b0', C.ol, 1.5);
      A.rect(ctx, -7, -14, 14, 6, '#5f7889', C.ol, 1.5);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  };

  // ---------- forklift (patrols, reversing beacon) ----------
  A.drawForklift = function (ctx, f, t) {
    const x = f.fx, w = f.w, base = G;
    // travel lane markings
    ctx.save();
    ctx.setLineDash([16, 12]);
    A.line(ctx, f.x0, base + 16, f.x1 + w, base + 16, '#ffd43b', 3);
    ctx.restore();
    A.shadow(ctx, x + w / 2, base + 1, w * 0.55, 6);
    ctx.save();
    ctx.translate(x + w / 2, 0);
    if (f.dir < 0) ctx.scale(-1, 1);
    ctx.translate(-w / 2, 0);
    // mast + forks at the front (+x)
    A.box3d(ctx, w - 16, base - 100, 8, 92, '#5f7889', C.ol, 2, 6);
    A.line(ctx, w - 12, base - 96, w - 12, base - 14, '#2b2f33', 1.5);           // lift chain
    A.rect(ctx, w - 8, base - 12, 30, 5, '#5f7889', C.ol, 1.5);
    // pallet with boxes
    A.rect(ctx, w - 6, base - 20, 30, 8, '#c98a4b', C.ol, 1.5);
    A.rect(ctx, w - 4, base - 48, 26, 28, '#d7a463', C.ol, 1.5);
    // body
    A.box3d(ctx, 6, base - 52, w - 22, 38, '#f2b705', C.ol, 2.5, 10);
    A.stripes(ctx, 8, base - 24, w - 26, 8, '#ffd43b', '#222', 8);
    // counterweight
    A.box3d(ctx, 0, base - 58, 22, 46, '#3b3f44', C.ol, 2, 8);
    A.stripes(ctx, 2, base - 30, 18, 6, '#ffd43b', '#222', 6);
    // cab cage
    A.line(ctx, 30, base - 52, 34, base - 100, C.ol, 4); A.line(ctx, w - 30, base - 52, w - 34, base - 100, C.ol, 4);
    A.rect(ctx, 28, base - 104, w - 54, 6, '#3b4a57', C.ol, 2);
    // driver (hi-vis)
    A.circle(ctx, w / 2 - 6, base - 74, 9, C.skin, C.ol, 2);
    ctx.beginPath(); ctx.arc(w / 2 - 6, base - 78, 9.5, Math.PI, 0); A.fillStroke(ctx, '#fff', C.ol, 2);
    A.rrect(ctx, w / 2 - 16, base - 66, 20, 16, 4, '#f28a1e', C.ol, 2);
    // beacon
    const on = Math.floor(t * 6) % 2 === 0;
    A.rect(ctx, 36, base - 112, 8, 8, '#5f7889', C.ol, 1.5);
    A.rrect(ctx, 34, base - 122, 12, 11, 4, on ? '#ffb020' : '#a86a00', C.ol, 1.5);
    if (on) { ctx.globalAlpha = 0.35; A.circle(ctx, 40, base - 117, 16, '#ffd43b'); ctx.globalAlpha = 1; }
    // wheels
    for (const wx of [24, w - 34]) {
      A.circle(ctx, wx, base - 11, 12, '#2b2f33', C.ol, 2);
      A.circle(ctx, wx, base - 11, 6.5, '#c3ccd2', C.ol, 1.5);
      ctx.save(); ctx.translate(wx, base - 11); ctx.rotate(f.fx / 12);
      for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI * 2 / 3); A.circle(ctx, 4, 0, 1.3, '#5f7889'); }
      ctx.restore();
    }
    ctx.restore();
    // blue spot light on the floor in the direction of travel
    const sx = f.dir > 0 ? x + w + 50 : x - 50;
    ctx.globalAlpha = 0.55;
    A.circle(ctx, sx, base + 4, 9, '#4fb6ec', '#2a64a8', 2);
    ctx.globalAlpha = 1;
  };

  // ---------- birds (background life) ----------
  A.drawBirds = function (ctx, cam, t, VW) {
    for (let i = 0; i < 5; i++) {
      const sp = 22 + i * 7;
      const x = ((i * 520 + t * sp - cam.x * 0.12) % (VW + 400) + VW + 400) % (VW + 400) - 200;
      const y = 70 + (i * 37) % 110 + Math.sin(t * 0.7 + i) * 10;
      for (let j = 0; j < 3; j++) {
        const bx = x - j * 22 - (j % 2) * 6, by = y + j * 9;
        const flap = Math.sin(t * 9 + i * 2 + j) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 8, by - flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 8, by - flap);
        ctx.strokeStyle = '#33506a'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  };
})(window.HSE);
