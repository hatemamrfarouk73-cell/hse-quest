// HSE Quest — main character: the HSE HERO engineer (styled after the supplied character sheet).
// Collected PPE appears on him: white hard hat, safety glasses, HSE hi-vis vest, gloves, boots, ear defenders.
// PLACEHOLDER ART — replace A.drawPlayer with the approved sprite sheet when available.
(function (H) {
  'use strict';
  const A = H.art, C = A.C;

  // (x, y) = feet centre. pose: {facing, walk (phase), air, vy, speed, ppe:Set, blink, hurt,
  //   mood: 'happy'|'scared'|'', work: bool (operating a station / reporting)}
  // Style follows the "HSE HERO" character sheet: chibi proportions, navy coveralls with white
  // reflective bands, yellow HSE vest, red ear defenders, clear goggles, yellow gloves, brown boots.
  const K = {
    cov: '#22346a', covDark: '#17244c', band: '#eef3f7', bandDark: '#b8c4d0',
    vest: '#f4e81c', vestShade: '#d9c90c', vestBand: '#c9d4dd',
    glove: '#ffc21a', gloveShade: '#e39a00',
    boot: '#7b4a22', bootLight: '#a8693a', sole: '#3a2414',
    belt: '#6b4423', pouch: '#8d5b2e', hair: '#3b2516'
  };
  A.PLAYER_COLORS = K;
  A.drawPlayer = function (ctx, x, y, pose) {
    const ppe = pose.ppe, ol = C.ol, t = pose.time || 0;
    ctx.save();
    ctx.translate(x, y);
    if (pose.facing < 0) ctx.scale(-1, 1);
    if (pose.hurt) ctx.globalAlpha = 0.55;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    const ph = pose.walk, air = pose.air;
    const run = Math.min(1, pose.speed / 390);
    const moving = pose.speed > 20 && !air;
    const work = pose.work && !air;
    const cheer = pose.mood === 'happy' && !moving && !air && !work;
    const swing = moving ? Math.sin(ph) * (0.5 + 0.3 * run) : 0;
    let bob = moving ? Math.abs(Math.cos(ph)) * (2 + 1.5 * run) : Math.sin(t * 2.4) * 0.8;
    if (cheer) bob = -Math.abs(Math.sin(t * 7)) * 4;                  // little celebration hops
    if (!air) A.shadow(ctx, 0, 1, 21, 4);
    ctx.rotate(moving ? run * 0.14 : air ? (pose.vy < 0 ? -0.05 : 0.05) : 0);

    const hipY = -25 - bob;
    function leg(angle, back) {
      ctx.save();
      ctx.translate(back ? -5 : 4, hipY);
      ctx.rotate(angle);
      // knee bend when tucked in the air
      A.rrect(ctx, -6.5, -2, 13, 16, 5, back ? K.covDark : K.cov, ol, 2.2);
      A.rect(ctx, -6.5, 7, 13, 3, back ? K.bandDark : K.band);
      if (ppe.has('boots')) {
        A.rrect(ctx, -6.5, 12, 13, 8, 3, back ? '#5f3919' : K.boot, ol, 2);       // boot shaft
        A.rrect(ctx, -6.5, 17, 19, 8, 4, back ? '#6a4020' : K.bootLight, ol, 2.2); // foot + toe cap
        A.rect(ctx, -6.5, 23, 19.5, 2.5, K.sole);
        A.line(ctx, -3, 14.5, 3, 14.5, '#d7b77c', 1.3);
      } else {
        A.rrect(ctx, -6, 15, 17, 9, 4, '#e7ecef', ol, 2.2);
        A.rect(ctx, -6, 21.5, 17, 2.5, '#9aa8b2');
        A.line(ctx, -2, 17.5, 6, 17.5, '#4fb6ec', 2);
      }
      ctx.restore();
    }
    const shY = -47 - bob;
    function arm(angle, back) {
      ctx.save();
      ctx.translate(back ? -7 : 2, shY);
      ctx.rotate(angle);
      A.rrect(ctx, -5, -1, 10, 15, 5, back ? K.covDark : K.cov, ol, 2.1);
      A.rect(ctx, -5, 6, 10, 2.6, back ? K.bandDark : K.band);
      if (ppe.has('gloves')) {
        A.rrect(ctx, -5, 11, 10, 4, 1.5, back ? K.gloveShade : K.glove, ol, 1.6);  // cuff
        A.circle(ctx, 0, 18.5, 5.6, back ? K.gloveShade : K.glove, ol, 2);
        A.circle(ctx, 4, 16.5, 2.2, back ? K.gloveShade : K.glove, ol, 1.4);        // thumb
      } else A.circle(ctx, 0, 17.5, 4.6, C.skin, ol, 2);
      ctx.restore();
    }
    let la = swing, lb = -swing;
    if (air) { la = pose.vy < 0 ? -0.95 : -0.35; lb = pose.vy < 0 ? 0.55 : 0.35; }
    let aa = -swing * 1.15, ab = swing * 1.15;
    if (air) { aa = pose.vy < 0 ? -2.6 : -2.0; ab = -0.7; }
    if (work) { const c = Math.sin(t * 7) * 0.28; aa = -1.4 + c; ab = -1.65 - c; }   // turning a valve / operating
    if (cheer) { aa = -2.95 + Math.sin(t * 9) * 0.15; ab = -2.75 - Math.sin(t * 9) * 0.15; }
    leg(lb, true);
    arm(ab, true);

    // ---- torso: coverall, belt, tool pouch, vest, radio ----
    const ty = -50 - bob;
    A.rrect(ctx, -15, ty, 30, 28, 9, K.cov, ol, 2.4);
    A.rect(ctx, -15, ty + 21, 30, 4.5, K.belt);
    A.rect(ctx, 3, ty + 21, 4.5, 4.5, '#d7b77c');
    A.rrect(ctx, -18, ty + 18, 8, 10, 2.5, K.pouch, ol, 1.6);           // tool pouch on the hip
    A.line(ctx, -18, ty + 21, -10, ty + 21, '#6b4423', 1.4);
    if (ppe.has('vest')) {
      A.rrect(ctx, -14, ty + 1, 28, 21, 6, K.vest, ol, 2.3);
      A.rect(ctx, -14, ty + 8.5, 28, 3.4, K.vestBand); A.rect(ctx, -14, ty + 15, 28, 3.4, K.vestBand);
      A.line(ctx, 3, ty + 2, 3, ty + 21, K.vestShade, 1.4);
      A.text(ctx, 'HSE', -3, ty + 5.3, { size: 6, color: C.navy, weight: '900' });
    } else {
      A.line(ctx, 3, ty + 3, 3, ty + 20, K.covDark, 1.6);
      A.rect(ctx, -15, ty + 10, 30, 2.6, K.band);
      A.rrect(ctx, 5, ty + 4, 6, 5, 1.5, K.covDark);
    }
    // radio clipped on the chest strap
    A.rrect(ctx, 10, ty + 4, 4.5, 8, 1.5, '#2b2f33', ol, 1.3);
    A.line(ctx, 12, ty + 4, 12, ty - 1, '#2b2f33', 1.6);
    leg(la, false);

    // ---- head (big, chibi) ----
    const hy = -64 - bob, R = 15;
    A.rect(ctx, -4, hy + 10, 8, 6, C.skinShade);                         // neck
    A.circle(ctx, 1, hy, R, C.skin, ol, 2.4);
    // hair at the back of the head
    ctx.beginPath(); ctx.arc(1, hy, R, Math.PI * 0.6, Math.PI * 1.15); ctx.lineTo(-5, hy - 3); ctx.closePath();
    A.fillStroke(ctx, K.hair);
    const mood = pose.mood;
    A.circle(ctx, 9, hy + 6, 3, 'rgba(240,120,110,0.35)');              // cheek
    const ex = 9, ey = hy - 0.5;
    if (mood === 'scared') {
      A.circle(ctx, ex, ey, 3.3, '#fff', ol, 1.2); A.circle(ctx, ex + 0.8, ey, 1.6, ol);
      A.ellipse(ctx, 9.5, hy + 8, 2.2, 2.8, '#6b2b22', ol, 1.2);
      ctx.beginPath(); ctx.moveTo(-4, hy - 5); ctx.quadraticCurveTo(-6.5, hy, -4, hy + 1.5); ctx.quadraticCurveTo(-1.5, hy, -4, hy - 5);
      A.fillStroke(ctx, '#9fdcff', '#2a64a8', 1);                        // sweat drop
    } else {
      if (pose.blink) A.line(ctx, ex - 2.5, ey, ex + 2.5, ey, ol, 1.8);
      else if (mood === 'happy') { ctx.beginPath(); ctx.arc(ex, ey + 1, 2.6, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.stroke(); }
      else { A.ellipse(ctx, ex, ey, 2, 2.7, ol); A.circle(ctx, ex + 0.7, ey - 1, 0.8, '#fff'); }
      ctx.beginPath();
      if (mood === 'happy') { ctx.arc(9, hy + 6, 4, 0.1, Math.PI * 0.85); ctx.closePath(); A.fillStroke(ctx, '#8a2f26', ol, 1.4); }
      else { ctx.arc(9.5, hy + 6, 3.2, 0.2, Math.PI * 0.75); ctx.strokeStyle = ol; ctx.lineWidth = 1.7; ctx.stroke(); }
    }
    A.circle(ctx, 15, hy + 2.5, 2, C.skinShade);                       // nose
    if (ppe.has('goggles')) {
      A.line(ctx, -12, hy - 3, 4, hy - 3, '#1d252c', 3);                // strap
      A.rrect(ctx, 3, hy - 7.5, 14, 10, 4, 'rgba(175,225,255,0.78)', '#1d252c', 2.2);
      A.line(ctx, 6, hy - 5.5, 10, hy - 5.5, '#fff', 1.5);
      A.line(ctx, 13.5, hy - 5, 13.5, hy - 2, 'rgba(255,255,255,0.7)', 1.2);
    } else A.line(ctx, ex - 3, ey - 5, ex + 3, ey - 5.5, '#5a3b26', 2);
    if (ppe.has('hardhat')) {
      ctx.beginPath(); ctx.ellipse(1.5, hy - 9, 16.5, 14.5, 0, Math.PI, 0); ctx.closePath();
      A.fillStroke(ctx, '#ffffff', ol, 2.5, { x: -15, y: hy - 23.5, w: 33, h: 29, m: 'r' });
      A.rrect(ctx, -15, hy - 11.5, 36, 5, 2.5, '#eef3f6', ol, 2.1);        // brim, longer at the front
      A.line(ctx, 1.5, hy - 23, 1.5, hy - 12, '#d3dde4', 2.4);            // ridge
      A.rect(ctx, 6, hy - 19, 7.5, 3, C.green);                           // green cross
      A.rect(ctx, 8.25, hy - 21.3, 3, 7.6, C.green);
    } else {
      ctx.beginPath(); ctx.ellipse(0, hy - 6, 15, 10, -0.15, Math.PI * 0.95, Math.PI * 2.08); ctx.closePath();
      A.fillStroke(ctx, K.hair, ol, 2);
      A.line(ctx, 5, hy - 14, 11, hy - 9, '#5c3c26', 1.6);
    }
    if (ppe.has('hearing')) {
      if (!ppe.has('hardhat')) { ctx.beginPath(); ctx.arc(-2, hy - 2, 15.5, Math.PI * 1.2, Math.PI * 1.8); ctx.strokeStyle = '#20262c'; ctx.lineWidth = 3.4; ctx.stroke(); }
      else A.rrect(ctx, -5.5, hy - 8, 5, 6, 1.5, '#20262c');              // strap up under the brim
      A.circle(ctx, -3, hy + 1, 7, '#20262c', ol, 1.8);                    // cup base
      A.circle(ctx, -2.5, hy + 1, 5.8, '#e8312a', ol, 2);                  // red cup
      A.circle(ctx, -1, hy - 1, 1.8, 'rgba(255,255,255,0.55)');
    }
    arm(aa, false);
    if (cheer) {                                                          // celebration sparkles
      ctx.save(); ctx.strokeStyle = '#ffcf1a'; ctx.lineWidth = 2.4;
      for (let k = 0; k < 5; k++) {
        const an = -Math.PI / 2 + (k - 2) * 0.48, r0 = 30 + Math.sin(t * 9 + k) * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, hy - 6 + Math.sin(an) * r0);
        ctx.lineTo(Math.cos(an) * (r0 + 7), hy - 6 + Math.sin(an) * (r0 + 7)); ctx.stroke();
      }
      ctx.restore();
    }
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
        A.rrect(ctx, -14, -6, 14, 20, 5, '#ffc21a', ol, 2.5);
        A.rrect(ctx, -12, -16, 4, 12, 2, '#ffc21a', ol, 2);
        A.rrect(ctx, -7, -17, 4, 13, 2, '#ffc21a', ol, 2);
        A.rrect(ctx, 2, -4, 14, 20, 5, '#ffd34d', ol, 2.5);
        A.rrect(ctx, 4, -14, 4, 12, 2, '#ffd34d', ol, 2);
        A.rrect(ctx, 9, -15, 4, 13, 2, '#ffd34d', ol, 2);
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
