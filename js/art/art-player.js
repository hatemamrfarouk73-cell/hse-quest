// HSE Quest — main character: adult male HSE engineer, blue coveralls.
// Collected PPE appears on him: white hard hat, safety glasses, HSE hi-vis vest, gloves, boots, ear defenders.
// PLACEHOLDER ART — replace A.drawPlayer with the approved sprite sheet when available.
(function (H) {
  'use strict';
  const A = H.art, C = A.C;

  // (x, y) = feet centre. pose: {facing, walk (phase), air, vy, speed, ppe:Set, blink, hurt, mood: 'happy'|'scared'|''}
  A.drawPlayer = function (ctx, x, y, pose) {
    const ppe = pose.ppe, ol = C.ol;
    ctx.save();
    ctx.translate(x, y);
    if (pose.facing < 0) ctx.scale(-1, 1);
    if (pose.hurt) ctx.globalAlpha = 0.55;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    const ph = pose.walk, air = pose.air;
    const run = Math.min(1, pose.speed / 390);
    const moving = pose.speed > 20 && !air;
    const swing = moving ? Math.sin(ph) * (0.42 + 0.22 * run) : 0;
    const bob = moving ? Math.abs(Math.cos(ph)) * (2 + run) : Math.sin(pose.time * 2.2) * 0.8;
    if (!air) A.shadow(ctx, 0, 1, 20, 4);
    // lean into a run, lean back a little in the air
    ctx.rotate(moving ? run * 0.11 : air ? (pose.vy < 0 ? -0.05 : 0.04) : 0);

    const hipY = -30 - bob;
    const coverall = C.blue, coverallDark = C.blueDark, refl = '#dfe7ee';
    function leg(angle, back) {
      ctx.save();
      ctx.translate(back ? -3 : 3, hipY);
      ctx.rotate(angle);
      A.rrect(ctx, -6, 0, 12, 24, 5, back ? coverallDark : coverall, ol, 2.2);
      A.rect(ctx, -6, 12, 12, 3, back ? '#b9c6d0' : refl); // reflective band
      if (ppe.has('boots')) {
        A.rrect(ctx, -7, 19, 20, 12, 4, '#4a3324', ol, 2.2);   // leather boot
        A.rrect(ctx, 7, 22, 7, 8, 3, '#7a5a40');                 // steel toe cap
        A.rect(ctx, -7, 28, 21, 3.5, '#1b1410');                  // sole
        for (let k = -5; k < 12; k += 4) A.line(ctx, k, 31, k + 2, 31, '#3a2a1e', 1.2);
        A.line(ctx, -4, 21, 3, 21, '#c9b27a', 1.5);               // laces
      } else {
        A.rrect(ctx, -6, 21, 17, 9, 4, '#e7ecef', ol, 2.2);
        A.rect(ctx, -6, 27, 17, 3, '#9aa8b2');
        A.line(ctx, -2, 23, 6, 23, '#4fb6ec', 2);
      }
      ctx.restore();
    }
    function arm(angle, back) {
      ctx.save();
      ctx.translate(back ? -4 : 2, -55 - bob);
      ctx.rotate(angle);
      A.rrect(ctx, -5, 0, 10, 22, 5, back ? coverallDark : coverall, ol, 2.2);
      A.rect(ctx, -5, 9, 10, 2.5, back ? '#b9c6d0' : refl);
      if (ppe.has('gloves')) {
        A.rrect(ctx, -6, 17, 12, 12, 4, '#f39c1f', ol, 2.2);
        A.rect(ctx, -6, 17, 12, 3, '#d67d0e');
      } else A.circle(ctx, 0, 23, 5.5, C.skin, ol, 2);
      ctx.restore();
    }
    let la = swing, lb = -swing;
    if (air) { la = pose.vy < 0 ? -0.6 : -0.25; lb = pose.vy < 0 ? 0.5 : 0.3; }
    let aa = -swing * 1.1, ab = swing * 1.1;
    if (air) { aa = -2.3; ab = -0.6; }
    if (pose.mood === 'happy' && !moving && !air) { aa = -2.6 + Math.sin(pose.time * 10) * 0.25; } // celebratory wave
    leg(lb, true);
    arm(ab, true);

    // ---- torso: coverall with collar, chest pocket, belt + radio ----
    const ty = -61 - bob;
    A.rrect(ctx, -12, ty, 24, 35, 7, coverall, ol, 2.4);
    A.poly(ctx, [-6, ty + 1, 0, ty + 7, 6, ty + 1, 4, ty - 1, -4, ty - 1]); A.fillStroke(ctx, coverallDark, ol, 1.6);
    A.rect(ctx, -12, ty + 27, 24, 5, '#2b2f33');                       // belt
    A.rect(ctx, -2, ty + 27, 5, 5, '#c9b27a');                          // buckle
    A.rrect(ctx, -15, ty + 22, 6, 10, 2, '#2b2f33', ol, 1.5);            // radio
    A.line(ctx, -13, ty + 22, -13, ty + 15, '#2b2f33', 1.8);
    A.circle(ctx, -13, ty + 15, 1.2, '#e2412f');
    if (ppe.has('vest')) {
      A.rrect(ctx, -13, ty + 2, 26, 25, 5, '#e9f53b', ol, 2.4);
      A.rect(ctx, -13, ty + 10, 26, 4, '#d8e1e8'); A.rect(ctx, -13, ty + 19, 26, 4, '#d8e1e8');
      A.line(ctx, 0, ty + 2, 0, ty + 27, '#b9c400', 1.5);                 // zip
      A.rrect(ctx, 3, ty + 3, 7, 6, 1.5, '#ffffff', ol, 1);               // ID badge
      A.rect(ctx, 3, ty + 3, 7, 2, C.blue);
      A.text(ctx, 'HSE', -6, ty + 6.5, { size: 5.5, color: C.navy, weight: '900' });
    } else {
      A.line(ctx, 0, ty + 3, 0, ty + 25, '#173f6c', 1.6);
      A.rrect(ctx, 3, ty + 6, 7, 6, 1.5, '#173f6c');
      A.line(ctx, 8, ty + 4, 8, ty + 8, '#e2412f', 1.5);                  // pen
    }
    leg(la, false);

    // ---- head ----
    const hy = -71 - bob;
    A.rect(ctx, -4, hy + 6, 8, 6, C.skinShade);
    A.circle(ctx, 1, hy, 11, C.skin, ol, 2.2);
    A.circle(ctx, -6, hy + 1, 3.2, C.skinShade, ol, 1.5);
    // hair at the back of the head / sideburn
    ctx.beginPath(); ctx.arc(1, hy, 11, Math.PI * 0.62, Math.PI * 1.12); ctx.lineTo(-4, hy - 2); ctx.closePath();
    A.fillStroke(ctx, '#4a3020');
    // face
    const mood = pose.mood;
    A.circle(ctx, 8, hy + 3.5, 2.6, 'rgba(240,120,110,0.35)');           // cheek
    if (mood === 'scared') {
      A.circle(ctx, 7.5, hy - 1.5, 2.8, '#fff', ol, 1.2); A.circle(ctx, 8.2, hy - 1.5, 1.3, ol);
      A.circle(ctx, 2.6, hy - 1.5, 2.2, '#fff', ol, 1.1); A.circle(ctx, 3.1, hy - 1.5, 1, ol);
      A.ellipse(ctx, 7, hy + 5.5, 2, 2.6, '#6b2b22', ol, 1.2);
      A.line(ctx, 4.5, hy - 7, 10, hy - 5.5, '#5a3b26', 2);
      ctx.beginPath(); ctx.moveTo(-3, hy - 4); ctx.quadraticCurveTo(-5, hy, -3, hy + 1); ctx.quadraticCurveTo(-1, hy, -3, hy - 4);
      A.fillStroke(ctx, '#9fdcff', '#2a64a8', 1);                        // sweat drop
    } else {
      if (pose.blink) { A.line(ctx, 5.5, hy - 1, 9.5, hy - 1, ol, 1.8); A.line(ctx, 1.2, hy - 1, 3.6, hy - 1, ol, 1.5); }
      else if (mood === 'happy') {
        for (const [ex, r] of [[7.5, 2.4], [2.6, 1.8]]) { ctx.beginPath(); ctx.arc(ex, hy, r, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = ol; ctx.lineWidth = 1.8; ctx.stroke(); }
      } else {
        A.circle(ctx, 7.5, hy - 1, 2, ol); A.circle(ctx, 8.1, hy - 1.7, 0.7, '#fff');
        A.circle(ctx, 2.6, hy - 1, 1.5, ol);
      }
      A.line(ctx, 4.5, hy - 5.5, 10, hy - 6, '#5a3b26', 2);
      ctx.beginPath();
      if (mood === 'happy') { ctx.arc(6.5, hy + 3.5, 3.6, 0.15, Math.PI * 0.85); ctx.closePath(); A.fillStroke(ctx, '#8a2f26', ol, 1.4); }
      else { ctx.arc(7, hy + 4.5, 3, 0.15, Math.PI * 0.8); ctx.strokeStyle = ol; ctx.lineWidth = 1.6; ctx.stroke(); }
    }
    A.circle(ctx, 12, hy + 1.5, 2, C.skinShade);                       // nose
    if (ppe.has('goggles')) {
      A.line(ctx, -9, hy - 2, 2, hy - 2, '#26333d', 2.5);
      A.rrect(ctx, 1, hy - 5.5, 12.5, 7.5, 3, 'rgba(150,215,255,0.85)', '#26333d', 2);
      A.line(ctx, 4, hy - 4, 8, hy - 4, '#fff', 1.4);
    }
    if (ppe.has('hardhat')) {
      ctx.beginPath(); ctx.ellipse(1, hy - 7, 13.5, 11.5, 0, Math.PI, 0); ctx.closePath();
      A.fillStroke(ctx, '#ffffff', ol, 2.4, { x: -12.5, y: hy - 18.5, w: 27, h: 23, m: 'r' });
      A.rrect(ctx, -13, hy - 9, 31, 4.5, 2, '#eef3f6', ol, 2);
      A.line(ctx, 1, hy - 18, 1, hy - 10, '#cfd9e0', 2.2);
      A.rect(ctx, -9, hy - 14, 7, 3, C.green);
      A.rect(ctx, -6.9, hy - 15.5, 2.8, 6, C.green);
    } else {
      ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.5, 8, -0.2, Math.PI * 0.95, Math.PI * 2.1); ctx.closePath();
      A.fillStroke(ctx, '#4a3020', ol, 2);
      A.line(ctx, 4, hy - 11, 9, hy - 7, '#6b4a33', 1.5);
    }
    if (ppe.has('hearing')) {
      ctx.beginPath(); ctx.arc(-4, hy - 4, 12.5, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.stroke();
      A.rrect(ctx, -10.5, hy - 5, 9, 12, 3.5, '#e8453c', ol, 2);
    }
    arm(aa, false);
    ctx.restore();
  };

  // ---------- PPE icons (world collectibles + HUD) ----------
  // Draw centred at (0,0), roughly 40px tall.
  A.drawPPEIcon = function (ctx, id, x, y, s) {
    const ol = C.ol;
    ctx.save(); ctx.translate(x, y); ctx.scale(s || 1, s || 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    switch (id) {
      case 'hardhat':
        ctx.beginPath(); ctx.ellipse(0, 4, 16, 15, 0, Math.PI, 0); ctx.closePath(); A.fillStroke(ctx, '#ffffff', ol, 2.5);
        A.rrect(ctx, -20, 2, 40, 7, 3, '#e6edf2', ol, 2.5);
        A.line(ctx, 0, -10, 0, 2, '#cdd8df', 3);
        A.rect(ctx, -11, -4, 8, 4, C.green);
        break;
      case 'goggles':
        A.line(ctx, -20, 0, 20, 0, '#26333d', 4);
        A.rrect(ctx, -16, -8, 32, 16, 7, 'rgba(150,215,255,0.9)', '#26333d', 3);
        A.line(ctx, 0, -7, 0, 7, '#26333d', 3);
        A.line(ctx, -10, -4, -4, -4, '#fff', 2);
        break;
      case 'vest':
        A.poly(ctx, [-14, -16, -6, -16, 0, -4, 6, -16, 14, -16, 16, 16, -16, 16]);
        A.fillStroke(ctx, '#e9f53b', ol, 2.5);
        A.rect(ctx, -15, -2, 30, 4, '#d8e1e8'); A.rect(ctx, -15, 7, 30, 4, '#d8e1e8');
        A.text(ctx, 'HSE', 0, 13.5, { size: 6.5, color: C.navy, weight: '900' });
        break;
      case 'gloves':
        A.rrect(ctx, -14, -6, 14, 20, 5, '#f39c1f', ol, 2.5);
        A.rrect(ctx, -12, -16, 4, 12, 2, '#f39c1f', ol, 2);
        A.rrect(ctx, -7, -17, 4, 13, 2, '#f39c1f', ol, 2);
        A.rrect(ctx, 2, -4, 14, 20, 5, '#f7b23f', ol, 2.5);
        A.rrect(ctx, 4, -14, 4, 12, 2, '#f7b23f', ol, 2);
        A.rrect(ctx, 9, -15, 4, 13, 2, '#f7b23f', ol, 2);
        break;
      case 'boots':
        A.poly(ctx, [-16, -16, -4, -16, -4, 4, 6, 6, 8, 14, -16, 14]); A.fillStroke(ctx, '#4a3324', ol, 2.5);
        A.rect(ctx, -16, 10, 24, 4, '#1b1410');
        A.poly(ctx, [2, -10, 12, -10, 12, 6, 20, 8, 20, 16, 2, 16]); A.fillStroke(ctx, '#5c4130', ol, 2.5);
        A.rect(ctx, 2, 12, 18, 4, '#1b1410');
        A.rect(ctx, 14, 9, 4, 3, '#c9b27a');
        break;
      case 'hearing':
        ctx.beginPath(); ctx.arc(0, 2, 15, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = '#333'; ctx.lineWidth = 5; ctx.stroke();
        A.rrect(ctx, -20, -2, 11, 18, 5, '#e8453c', ol, 2.5);
        A.rrect(ctx, 9, -2, 11, 18, 5, '#e8453c', ol, 2.5);
        break;
    }
    ctx.restore();
  };

  // World collectible: glowing badge with the icon.
  A.drawPPEPickup = function (ctx, item, t) {
    const bob = Math.sin(t * 3 + item.x * 0.01) * 4;
    const x = item.x, y = item.y + bob;
    A.shadow(ctx, x, item.y + 38, 16, 3);
    A.circle(ctx, x, y, 27 + Math.sin(t * 5) * 1.5, 'rgba(255,212,59,0.35)');
    A.circle(ctx, x, y, 22, item.bonus ? '#fff4c2' : '#ffffff', item.bonus ? C.orange : C.yellowDeep, 3);
    A.drawPPEIcon(ctx, item.id, x, y, 0.8);
    if (item.bonus) A.pill(ctx, 'BONUS', x, y - 36, C.orange, '#fff');
  };

  A.drawBonusNote = function (ctx, b, t) {
    const bob = Math.sin(t * 2.6 + b.x) * 3;
    const x = b.x, y = b.y + bob;
    A.circle(ctx, x, y, 20 + Math.sin(t * 4) * 1.2, 'rgba(110,231,165,0.35)');
    A.rrect(ctx, x - 13, y - 16, 26, 32, 3, '#ffffff', C.ol, 2.5);
    A.rect(ctx, x - 13, y - 16, 26, 7, C.blue);
    for (let k = 0; k < 3; k++) A.line(ctx, x - 8, y - 2 + k * 6, x + 8, y - 2 + k * 6, '#9fb3c2', 2);
    A.text(ctx, 'i', x + 12, y - 16, { size: 11, color: '#fff', stroke: C.green, strokeW: 6 });
  };
})(window.HSE);
