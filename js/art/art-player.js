// HSE Quest — main character: adult male HSE engineer, blue coveralls.
// Collected PPE appears on him: white hard hat, safety glasses, HSE hi-vis vest, gloves, boots, ear defenders.
// PLACEHOLDER ART — replace A.drawPlayer with the approved sprite sheet when available.
(function (H) {
  'use strict';
  const A = H.art, C = A.C;

  // (x, y) = feet centre. pose: {facing, walk (phase), air, vy, ppe:Set, blink, hurt}
  A.drawPlayer = function (ctx, x, y, pose) {
    const ppe = pose.ppe, ol = C.ol;
    ctx.save();
    ctx.translate(x, y);
    if (pose.facing < 0) ctx.scale(-1, 1);
    if (pose.hurt) ctx.globalAlpha = 0.55;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    const ph = pose.walk;
    const moving = pose.speed > 20 && !pose.air;
    const swing = moving ? Math.sin(ph) * 0.55 : 0;
    const bob = moving ? Math.abs(Math.cos(ph)) * 2 : Math.sin(pose.time * 2.2) * 0.8;
    const air = pose.air;

    if (!pose.air) A.shadow(ctx, 0, 1, 20, 4);

    const hipY = -30 - bob;
    function leg(angle, back) {
      ctx.save();
      ctx.translate(back ? -3 : 3, hipY);
      ctx.rotate(angle);
      const legCol = back ? C.blueDark : C.blue;
      A.rrect(ctx, -6, 0, 12, 24, 5, legCol, ol, 2.2);
      // boots
      if (ppe.has('boots')) {
        A.rrect(ctx, -7, 20, 19, 11, 4, '#3b2a1e', ol, 2.2);
        A.rect(ctx, 6, 22, 5, 7, '#c9b27a');
        A.rect(ctx, -7, 28, 19, 3, '#1b1410');
      } else {
        A.rrect(ctx, -6, 21, 17, 9, 4, '#e7ecef', ol, 2.2);
        A.rect(ctx, -6, 27, 17, 3, '#9aa8b2');
      }
      ctx.restore();
    }
    let la = swing, lb = -swing;
    if (air) { la = pose.vy < 0 ? -0.6 : -0.25; lb = pose.vy < 0 ? 0.5 : 0.3; }
    leg(lb, true);

    // back arm
    function arm(angle, back) {
      ctx.save();
      ctx.translate(back ? -4 : 2, -54 - bob);
      ctx.rotate(angle);
      A.rrect(ctx, -5, 0, 10, 22, 5, back ? C.blueDark : C.blue, ol, 2.2);
      if (ppe.has('gloves')) A.rrect(ctx, -6, 18, 12, 11, 4, '#f39c1f', ol, 2.2);
      else A.circle(ctx, 0, 23, 5.5, C.skin, ol, 2);
      ctx.restore();
    }
    let aa = -swing * 0.9, ab = swing * 0.9;
    if (air) { aa = -2.3; ab = -0.6; }
    arm(ab, true);

    // torso (coverall)
    A.rrect(ctx, -12, -60 - bob, 24, 34, 7, C.blue, ol, 2.4);
    A.rect(ctx, -12, -34 - bob, 24, 5, '#173f6c');
    if (ppe.has('vest')) {
      A.rrect(ctx, -13, -59 - bob, 26, 27, 5, '#e9f53b', ol, 2.4);
      A.rect(ctx, -13, -50 - bob, 26, 4, '#d8e1e8');
      A.rect(ctx, -13, -41 - bob, 26, 4, '#d8e1e8');
      A.text(ctx, 'HSE', 0, -45 - bob + 0.5, { size: 7.5, color: C.navy, weight: '900' });
      A.line(ctx, 0, -59 - bob, 0, -52 - bob, '#b9c400', 1.5);
    } else {
      A.line(ctx, 0, -58 - bob, 0, -36 - bob, '#173f6c', 1.6);
      A.rect(ctx, 3, -54 - bob, 6, 5, '#173f6c');
    }
    leg(la, false);

    // head
    const hy = -70 - bob;
    A.rect(ctx, -4, hy + 6, 8, 6, C.skinShade);
    A.circle(ctx, 1, hy, 11, C.skin, ol, 2.2);
    // ear
    A.circle(ctx, -6, hy + 1, 3.2, C.skinShade, ol, 1.5);
    // eye + brow + mouth
    if (pose.blink) A.line(ctx, 5, hy - 1, 9, hy - 1, ol, 1.8);
    else A.circle(ctx, 7, hy - 1, 1.9, ol);
    A.line(ctx, 4, hy - 5.5, 10, hy - 6, '#5a3b26', 2);
    ctx.beginPath(); ctx.arc(7, hy + 5, 3, 0.1, Math.PI * 0.8); ctx.strokeStyle = ol; ctx.lineWidth = 1.6; ctx.stroke();
    // nose
    A.circle(ctx, 12, hy + 1.5, 2, C.skinShade);
    if (ppe.has('goggles')) {
      A.line(ctx, -9, hy - 2, 3, hy - 2, '#26333d', 2.5);
      A.rrect(ctx, 3, hy - 5, 10, 7, 3, 'rgba(150,215,255,0.85)', '#26333d', 2);
      A.line(ctx, 6, hy - 4, 9, hy - 4, '#fff', 1.4);
    }
    if (ppe.has('hardhat')) {
      ctx.beginPath(); ctx.ellipse(1, hy - 7, 13, 11, 0, Math.PI, 0); ctx.closePath();
      A.fillStroke(ctx, '#ffffff', ol, 2.4);
      A.rrect(ctx, -13, hy - 9, 30, 4.5, 2, '#eef3f6', ol, 2);
      A.line(ctx, 1, hy - 17, 1, hy - 10, '#d3dde4', 2);
      A.rect(ctx, -9, hy - 13, 8, 3, C.green);
    } else {
      ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.5, 8, -0.2, Math.PI * 0.95, Math.PI * 2.1); ctx.closePath();
      A.fillStroke(ctx, '#4a3020', ol, 2);
    }
    if (ppe.has('hearing')) {
      ctx.beginPath(); ctx.arc(-4, hy - 4, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.stroke();
      A.rrect(ctx, -10, hy - 5, 8, 12, 3, '#e8453c', ol, 2);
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
