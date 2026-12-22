// HSE Quest — hazards (amber/red identity), task stations (green identity), checkpoints, gates, signs.
// PLACEHOLDER ART — each hazard/task type is one switch case, so approved artwork can replace it piece by piece.
(function (H) {
  'use strict';
  const A = H.art, C = A.C;
  const G = H.CFG.GROUND;

  function amberPerimeter(ctx, x, w) {
    A.stripes(ctx, x - 8, G + 1, w + 16, 9, C.amber, '#222', 10);
    ctx.beginPath(); ctx.rect(x - 8, G + 1, w + 16, 9); ctx.strokeStyle = C.ol; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function hardBarrier(ctx, x, y) {
    A.poly(ctx, [x, y, x + 8, y - 30, x + 34, y - 30, x + 42, y]);
    A.fillStroke(ctx, C.orange, C.ol, 2);
    A.rect(ctx, x + 6, y - 20, 30, 7, '#fff');
  }
  function tapeLine(ctx, x1, x2, y, sag, t) {
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.quadraticCurveTo((x1 + x2) / 2, y + sag + Math.sin(t * 2) * 2, x2, y);
    ctx.strokeStyle = C.red; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineDashOffset = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }
  function post(ctx, x, h, col) { A.rect(ctx, x - 3, G - h, 6, h, col || '#e8eef2', C.ol, 1.5); }
  function sparks(ctx, x, top, bottom, t, intensity) {
    const n = 3;
    for (let k = 0; k < n; k++) {
      const phase = Math.floor(t * 14 + k * 3);
      if ((phase + k) % 3 === 0 && intensity < 1) continue;
      ctx.beginPath();
      let px = x + (k - 1) * 30, py = bottom;
      ctx.moveTo(px, py);
      for (let s = 0; s < 7; s++) {
        px = x + (k - 1) * 30 + (H.util.hash(phase * 7 + s + k * 31) - 0.5) * 60;
        py -= (bottom - top) / 7;
        ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#fff7a8'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }

  // ------------------- hazards -------------------
  A.drawHazard = function (ctx, hz, t) {
    const x = hz.x, w = hz.w, done = hz.controlled;
    switch (hz.type) {
      case 'housekeeping': {
        if (!done) {
          amberPerimeter(ctx, x, w);
          // tangled hose
          ctx.beginPath();
          ctx.moveTo(x + 5, G - 4);
          for (let k = 0; k < 5; k++) ctx.bezierCurveTo(x + 20 + k * 22, G - 30, x + 40 + k * 22, G + 6, x + 30 + k * 22, G - 8);
          ctx.strokeStyle = C.ol; ctx.lineWidth = 8; ctx.stroke();
          ctx.strokeStyle = '#35b45a'; ctx.lineWidth = 5; ctx.stroke();
          // scattered planks + bucket + cable
          ctx.save(); ctx.translate(x + 70, G - 10); ctx.rotate(-0.35); A.rect(ctx, -40, -6, 80, 10, '#c98a4b', C.ol, 2); ctx.restore();
          ctx.save(); ctx.translate(x + 50, G - 6); ctx.rotate(0.25); A.rect(ctx, -34, -5, 68, 9, '#b8783c', C.ol, 2); ctx.restore();
          A.poly(ctx, [x + w - 34, G, x + w - 30, G - 28, x + w - 6, G - 28, x + w - 2, G]); A.fillStroke(ctx, '#2a64a8', C.ol, 2);
          ctx.beginPath(); ctx.moveTo(x - 6, G - 3); ctx.quadraticCurveTo(x + 50, G - 20, x + w, G - 4);
          ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.stroke();
          post(ctx, x - 20, 70); A.warnTriangle(ctx, x - 20, G - 80, 13);
        } else {
          // neat: coiled hose, stacked planks
          A.circle(ctx, x + 30, G - 16, 15, null, '#35b45a', 5);
          A.circle(ctx, x + 30, G - 16, 9, null, '#35b45a', 5);
          for (let k = 0; k < 3; k++) A.rect(ctx, x + 60, G - 10 - k * 10, 66, 9, '#c98a4b', C.ol, 2);
        }
        break;
      }
      case 'scaffold': {
        const top = G - 230;
        if (!done) amberPerimeter(ctx, x, w);
        for (const sx of [x + 6, x + w - 12]) A.rect(ctx, sx, top, 6, G - top, '#a9b7c1', C.ol, 1.5);
        // bent standard
        ctx.beginPath(); ctx.moveTo(x + w / 2, G); ctx.quadraticCurveTo(x + w / 2 + 18, G - 110, x + w / 2, top);
        ctx.strokeStyle = C.ol; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#a9b7c1'; ctx.lineWidth = 4; ctx.stroke();
        for (let k = 1; k <= 3; k++) {
          const yy = G - k * 75;
          A.line(ctx, x, yy, x + w, yy, '#a9b7c1', 5);
          // boards: some missing / tilted
          if (k === 2) {
            A.rect(ctx, x + 4, yy - 8, w * 0.35, 8, '#c98a4b', C.ol, 1.5);
            ctx.save(); ctx.translate(x + w * 0.72, yy - 2); ctx.rotate(0.4); A.rect(ctx, -22, -4, 44, 8, '#c98a4b', C.ol, 1.5); ctx.restore();
          } else A.rect(ctx, x + 4, yy - 8, w - 8, 8, '#c98a4b', C.ol, 1.5);
        }
        A.line(ctx, x + 8, G - 10, x + w - 10, G - 150, '#a9b7c1', 4);
        // tag
        A.rrect(ctx, x + w - 40, G - 140, 30, 40, 3, done ? C.red : '#ddd', C.ol, 2);
        A.text(ctx, done ? 'DO NOT' : '?', x + w - 25, G - 126, { size: done ? 7 : 14, color: done ? '#fff' : '#777' });
        if (done) {
          A.text(ctx, 'USE', x + w - 25, G - 114, { size: 7, color: '#fff' });
          tapeLine(ctx, x - 14, x + w + 14, G - 44, 6, t);
          post(ctx, x - 14, 50, C.red); post(ctx, x + w + 14, 50, C.red);
        }
        break;
      }
      case 'excavation': {
        const x2 = x + w;
        if (!done) {
          A.stripes(ctx, x - 70, G + 1, 66, 9, C.amber, '#222', 10);
          A.stripes(ctx, x2 + 4, G + 1, 66, 9, C.amber, '#222', 10);
          post(ctx, x - 24, 50, '#fff'); post(ctx, x2 + 24, 50, '#fff');
          tapeLine(ctx, x - 24, x - 4, G - 44, 4, t);
          // single cone = not a control
          A.poly(ctx, [x - 60, G, x - 50, G - 30, x - 44, G - 30, x - 34, G]); A.fillStroke(ctx, C.orange, C.ol, 2);
        } else {
          hardBarrier(ctx, x - 46, G); hardBarrier(ctx, x2 + 4, G);
        }
        break;
      }
      case 'electrical': {
        const cx = x + w / 2;
        if (!done) amberPerimeter(ctx, x, w);
        // junction box on post (behind walkway)
        A.rect(ctx, cx - 4, G - 150, 8, 150, '#7d93a3', C.ol, 2);
        A.rect(ctx, cx - 28, G - 196, 56, 56, '#c6d0d7', C.ol, 2.5);
        A.warnTriangle(ctx, cx + 40, G - 186, 11, C.yellow);
        if (!done) {
          A.poly(ctx, [cx - 28, G - 196, cx - 52, G - 186, cx - 52, G - 150, cx - 28, G - 140]); A.fillStroke(ctx, '#aab7c0', C.ol, 2);
          A.rect(ctx, cx - 22, G - 188, 44, 40, '#36424b');
          for (let k = 0; k < 3; k++) A.line(ctx, cx - 14 + k * 14, G - 150, cx - 14 + k * 14, G - 176, ['#c0392b', '#222', '#d4a017'][k], 3);
          // damaged cable across the walkway with exposed copper
          ctx.beginPath(); ctx.moveTo(cx - 6, G - 140); ctx.quadraticCurveTo(cx - 60, G - 10, cx + 10, G - 4);
          ctx.strokeStyle = '#222'; ctx.lineWidth = 6; ctx.stroke();
          A.line(ctx, cx + 10, G - 4, cx + 26, G - 6, '#d98c3a', 4);
          sparks(ctx, cx + 20, G - 230, G - 6, t, 0.8 + 0.2 * Math.sin(t * 9));
        } else {
          A.rect(ctx, cx - 26, G - 194, 52, 52, '#b8c4cc', C.ol, 2);
          A.rect(ctx, cx - 6, G - 172, 12, 12, C.red, C.ol, 1.5);
          ctx.beginPath(); ctx.arc(cx, G - 172, 6, Math.PI, 0); ctx.strokeStyle = '#555'; ctx.lineWidth = 2.5; ctx.stroke();
          A.rrect(ctx, cx + 4, G - 162, 16, 22, 2, C.red, C.ol, 1.5);
          A.text(ctx, 'LOTO', cx + 12, G - 152, { size: 5.5, color: '#fff' });
          // cable protector ramp
          A.poly(ctx, [x - 10, G, x + 10, G - 10, x + w - 10, G - 10, x + w + 10, G]); A.fillStroke(ctx, C.yellow, C.ol, 2);
          A.stripes(ctx, x + 12, G - 9, w - 24, 6, C.yellow, '#222', 8);
        }
        break;
      }
      case 'spill': {
        if (!done) {
          amberPerimeter(ctx, x, w);
          // tipped drum
          ctx.save(); ctx.translate(x + 10, G - 18); ctx.rotate(-1.4);
          A.rect(ctx, -18, -26, 36, 52, '#1d4c85', C.ol, 2.5);
          A.rect(ctx, -18, -10, 36, 4, '#16395f');
          ctx.restore();
          // glossy oil pool
          ctx.beginPath();
          ctx.moveTo(x + 10, G - 2);
          ctx.bezierCurveTo(x + 40, G - 12, x + w * 0.4, G - 9, x + w * 0.55, G - 7);
          ctx.bezierCurveTo(x + w * 0.8, G - 11, x + w - 10, G - 6, x + w, G - 1);
          ctx.lineTo(x + 10, G - 1); ctx.closePath();
          A.fillStroke(ctx, '#2a241f', C.ol, 2);
          A.ellipse(ctx, x + w / 2, G + 4, w / 2 + 4, 9, '#2a241f');
          for (let k = 0; k < 5; k++) {
            const sx = x + 40 + k * (w - 80) / 4, sh = (Math.sin(t * 2 + k) + 1) / 2;
            A.ellipse(ctx, sx, G + 2, 18, 3, ['#7fd0ff', '#d08bff', '#ffd36b', '#7cffb8', '#ff9b7a'][k] + (sh > 0.5 ? 'cc' : '88'));
          }
          post(ctx, x + w + 26, 74); A.warnTriangle(ctx, x + w + 26, G - 86, 14);
          A.text(ctx, 'SLIPPERY', x + w + 26, G - 60, { size: 9, color: C.ol, stroke: C.yellow, strokeW: 3 });
        } else {
          A.ellipse(ctx, x + w / 2, G + 4, w / 2 + 4, 9, '#5d5650');
          for (let k = 0; k < Math.floor(w / 46); k++) A.rect(ctx, x + 8 + k * 46, G - 3, 40, 8, k % 2 ? '#eef2f4' : '#d6dde2', C.ol, 1.5);
          A.rect(ctx, x - 30, G - 52, 36, 52, '#1d4c85', C.ol, 2.5);
          for (const cxp of [x - 8, x + w + 8]) { A.poly(ctx, [cxp - 12, G, cxp - 4, G - 32, cxp + 4, G - 32, cxp + 12, G]); A.fillStroke(ctx, C.orange, C.ol, 2); A.rect(ctx, cxp - 7, G - 20, 14, 5, '#fff'); }
        }
        break;
      }
      case 'suspended_load': {
        const cx = x + w / 2, crX = x + w + 590; // crawler crane parked beyond the sump, long boom over the load
        // mobile crane body (behind the walkway)
        A.shadow(ctx, crX + 75, G + 2, 115, 9);
        // outriggers with pads
        for (const ox of [-20, 170]) { A.line(ctx, crX + 75, G - 26, crX + ox, G - 8, C.ol, 8); A.line(ctx, crX + 75, G - 26, crX + ox, G - 8, C.yellowDeep, 5); A.box3d(ctx, crX + ox - 14, G - 8, 28, 8, '#5f7889', C.ol, 1.5, 6); }
        // carrier with 4 axles
        A.box3d(ctx, crX, G - 44, 150, 26, C.yellow, C.ol, 2.5, 12);
        A.stripes(ctx, crX + 2, G - 26, 146, 6, C.yellow, '#222', 8);
        for (const wx of [18, 46, 104, 132]) { A.circle(ctx, crX + wx, G - 12, 12, '#2b2f33', C.ol, 2); A.circle(ctx, crX + wx, G - 12, 5, '#c3ccd2', C.ol, 1.2); }
        A.box3d(ctx, crX + 116, G - 74, 34, 30, C.yellow, C.ol, 2, 10);                           // carrier cab
        A.rect(ctx, crX + 122, G - 68, 22, 16, '#a9e1ff', C.ol, 1.5);
        // superstructure: turntable, operator cab, counterweight
        A.rect(ctx, crX + 30, G - 52, 60, 8, '#3b3f44', C.ol, 2);
        A.box3d(ctx, crX + 14, G - 88, 84, 36, C.yellowDeep, C.ol, 2.5, 14);
        A.box3d(ctx, crX - 10, G - 84, 26, 30, '#3b3f44', C.ol, 2, 10);
        A.box3d(ctx, crX + 62, G - 112, 32, 26, C.yellow, C.ol, 2, 10);
        A.rect(ctx, crX + 67, G - 107, 22, 16, '#a9e1ff', C.ol, 1.5);
        const lit = Math.floor(t * 4) % 2 === 0;
        A.rrect(ctx, crX + 70, G - 122, 9, 9, 3, lit ? '#ffb020' : '#a86a00', C.ol, 1.2);
        const tipX = done ? x + 40 : cx, tipY = 40;
        // lattice boom: two chords with zig-zag lacing from the foot to the tip
        const fx = crX + 34, fy = G - 82;
        const bl = Math.hypot(tipX - fx, tipY - fy), ux = (tipX - fx) / bl, uy = (tipY - fy) / bl, nx = -uy, ny = ux;
        const wFoot = 13, wTip = 5;
        const chord = (sg) => { ctx.beginPath(); ctx.moveTo(fx + nx * wFoot * sg, fy + ny * wFoot * sg); ctx.lineTo(tipX + nx * wTip * sg, tipY + ny * wTip * sg); };
        for (const sg of [-1, 1]) { chord(sg); ctx.strokeStyle = C.ol; ctx.lineWidth = 6; ctx.stroke(); chord(sg); ctx.strokeStyle = C.yellow; ctx.lineWidth = 3.5; ctx.stroke(); }
        ctx.beginPath();
        for (let k = 0, n = Math.floor(bl / 26); k <= n; k++) {
          const f = k / n, px = fx + (tipX - fx) * f, py = fy + (tipY - fy) * f, wd = (wFoot + (wTip - wFoot) * f) * (k % 2 ? 1 : -1);
          if (k === 0) ctx.moveTo(px + nx * wd, py + ny * wd); else ctx.lineTo(px + nx * wd, py + ny * wd);
        }
        ctx.strokeStyle = C.yellowDeep; ctx.lineWidth = 2; ctx.stroke();
        A.circle(ctx, tipX, tipY + 4, 7, '#5f7889', C.ol, 2);                                      // sheave
        A.line(ctx, crX + 20, G - 88, tipX, tipY, '#3b4a57', 1.2);                                  // pendant line
        if (!done) {
          // red exclusion zone the player must not enter (no barricade yet)
          ctx.save(); ctx.globalAlpha = 0.55; A.stripes(ctx, x, G + 1, w, 10, C.red, '#fff', 10); ctx.restore();
          const sway = Math.sin(t * 1.3) * 10;
          const ly = G - 270;
          A.line(ctx, tipX, tipY + 6, cx + sway, ly - 40, '#333', 2.5);
          A.line(ctx, cx + sway, ly - 40, cx + sway - 50, ly, '#555', 2);
          A.line(ctx, cx + sway, ly - 40, cx + sway + 50, ly, '#555', 2);
          A.rrect(ctx, cx + sway - 9, ly - 56, 18, 18, 4, C.yellow, C.ol, 1.5);                  // hook block
          A.circle(ctx, cx + sway, ly - 47, 4, '#5f7889', C.ol, 1);
          ctx.beginPath(); ctx.arc(cx + sway, ly - 36, 5, -0.3, Math.PI * 1.2); ctx.strokeStyle = C.ol; ctx.lineWidth = 3; ctx.stroke();
          // load: exchanger shell with flanges
          A.rrect(ctx, cx + sway - 70, ly, 140, 40, 18, '#c9d3da', C.ol, 2.5);
          for (const fx2 of [-62, 50]) A.rect(ctx, cx + sway + fx2, ly - 3, 12, 46, '#9fb0bc', C.ol, 2);
          A.box3d(ctx, cx + sway - 20, ly - 10, 40, 10, '#9fb0bc', C.ol, 1.5, 6);
          A.text(ctx, '8 t', cx + sway, ly + 22, { size: 13, color: C.ol });
          // tag line hanging from the load
          A.line(ctx, cx + sway + 66, ly + 30, cx + sway + 80 + Math.sin(t * 2) * 4, ly + 150, '#e2412f', 1.5);
          post(ctx, x - 24, 74, C.red); A.warnTriangle(ctx, x - 24, G - 86, 14);
        } else {
          // load landed on cribbing; barricade chains; walkway clear
          const lx = x + 40;
          A.line(ctx, tipX, tipY + 6, lx, G - 70, '#333', 2.5);
          A.rect(ctx, lx - 60, G - 20, 26, 20, '#c98a4b', C.ol, 2); A.rect(ctx, lx + 34, G - 20, 26, 20, '#c98a4b', C.ol, 2);
          A.rrect(ctx, lx - 70, G - 60, 140, 40, 18, '#c9d3da', C.ol, 2.5);
          for (const fx2 of [-62, 50]) A.rect(ctx, lx + fx2, G - 63, 12, 46, '#9fb0bc', C.ol, 2);
          for (let k = 0; k < 3; k++) { A.poly(ctx, [x + 110 + k * 50, G, x + 118 + k * 50, G - 24, x + 124 + k * 50, G - 24, x + 132 + k * 50, G]); A.fillStroke(ctx, '#2fbf71', C.ol, 1.5); }
        }
        break;
      }
      case 'rotating': {
        const bx = x + 10;
        if (!done) amberPerimeter(ctx, x, w);
        A.box3d(ctx, bx - 10, G - 24, w, 24, '#9aa8b2', C.ol, 2, 12);
        A.rrect(ctx, bx - 8, G - 72, 10, 42, 4, '#1d4c85', C.ol, 2);                                   // fan cowl
        A.rrect(ctx, bx, G - 78, 56, 54, 10, '#2a64a8', C.ol, 2.5);
        for (let k = 0; k < 5; k++) A.line(ctx, bx + 8, G - 72 + k * 10, bx + 48, G - 72 + k * 10, '#1d4c85', 2);
        A.box3d(ctx, bx + 16, G - 90, 22, 12, '#3f78a8', C.ol, 1.5, 6);                                 // terminal box
        A.circle(ctx, bx + 108, G - 52, 26, '#3f9a6b', C.ol, 2.5);                                     // pump volute
        A.circle(ctx, bx + 108, G - 52, 10, '#2f7d55', C.ol, 1.5);
        A.rect(ctx, bx + 100, G - 102, 16, 26, '#b8c6cf', C.ol, 2); A.rect(ctx, bx + 96, G - 106, 24, 6, '#8aa0b0', C.ol, 1.5);
        // coupling
        const cxx = bx + 70, cy = G - 52;
        A.rect(ctx, cxx - 6, cy - 14, 26, 28, '#c4ccd2', C.ol, 2);
        const spin = done ? 0 : t * 18;
        ctx.save(); ctx.beginPath(); ctx.rect(cxx - 6, cy - 14, 26, 28); ctx.clip();
        for (let k = 0; k < 5; k++) {
          const yy = cy - 14 + (((k * 10 + spin * 6) % 50) + 50) % 50 - 10;
          A.rect(ctx, cxx - 6, yy, 26, 4, '#5f7889');
        }
        ctx.restore();
        if (!done) {
          A.text(ctx, '⟳', cxx + 7, cy - 26, { size: 18, color: C.red, stroke: '#fff', strokeW: 3 });
          A.rect(ctx, bx + 20, G - 8, 34, 6, '#fff3', null);
          // removed guard lying on floor
          ctx.save(); ctx.translate(bx + w - 10, G - 6); ctx.rotate(0.2); A.rect(ctx, -18, -8, 36, 12, C.yellow, C.ol, 1.5); ctx.restore();
        } else {
          // mesh guard fitted
          A.rrect(ctx, cxx - 12, cy - 22, 38, 44, 6, 'rgba(255,212,59,0.55)', C.ol, 2.5);
          for (let k = -10; k < 26; k += 6) A.line(ctx, cxx + k, cy - 22, cxx + k, cy + 22, '#b08a00', 1);
        }
        break;
      }
    }
  };

  A.drawHazardLabel = function (ctx, hz, t, near) {
    const top = { scaffold: G - 262, electrical: G - 250, suspended_load: G - 330, excavation: G - 120, spill: G - 120, housekeeping: G - 110, rotating: G - 120 }[hz.type] || G - 130;
    const cx = hz.type === 'excavation' ? hz.x + hz.w / 2 : hz.x + hz.w / 2;
    if (hz.controlled) {
      A.pill(ctx, H.tf('✔ {0} — CONTROLLED', H.tr(H.HAZARDS[hz.type].label)), cx, top, '#e6f8ee', '#1d7a47', '#1d7a47');
    } else if (hz.pending) {
      A.pill(ctx, '⏳ CONTROL AGREED — FINISH TASK', cx, top, C.amber, C.ol);
    } else {
      const flash = Math.floor(t * 3) % 2 === 0;
      A.pill(ctx, '⚠ HAZARD', cx, top, flash ? C.amber : '#ff8a1e', C.ol);
      if (near) A.pill(ctx, 'E — REPORT', cx, top - 30, C.navy, C.amber, C.amber);
    }
  };

  // ------------------- task stations -------------------
  A.drawTask = function (ctx, tk, t) {
    const x = tk.x;
    // green ground ring + beacon = task identity
    const pulse = (Math.sin(t * 3) + 1) / 2;
    A.ellipse(ctx, x, G + 4, 62 + pulse * 6, 11 + pulse, tk.done ? 'rgba(47,191,113,0.25)' : 'rgba(47,191,113,0.4)', C.green, 3);
    A.rect(ctx, x + 50, G - 150, 6, 150, '#d9e3ea', C.ol, 1.5);
    A.rrect(ctx, x + 44, G - 170, 18, 20, 6, tk.done ? '#9ff0c4' : (Math.floor(t * 4) % 2 ? C.green : '#7ff2b5'), C.ol, 2);
    switch (tk.type) {
      case 'ppe_station': {
        A.rect(ctx, x - 46, G - 120, 80, 120, '#eef3f6', C.ol, 2.5);
        A.rect(ctx, x - 46, G - 120, 80, 22, C.green, C.ol, 2.5);
        A.text(ctx, 'PPE', x - 6, G - 109, { size: 12, color: '#fff' });
        A.line(ctx, x - 6, G - 98, x - 6, G, C.ol, 2);
        A.drawPPEIcon(ctx, 'hardhat', x - 26, G - 78, 0.55);
        A.drawPPEIcon(ctx, 'vest', x + 14, G - 76, 0.55);
        A.drawPPEIcon(ctx, 'boots', x - 26, G - 36, 0.55);
        A.drawPPEIcon(ctx, 'goggles', x + 14, G - 38, 0.55);
        break;
      }
      case 'hearing_station': {
        A.rect(ctx, x - 4, G - 120, 8, 120, '#d9e3ea', C.ol, 2);
        A.circle(ctx, x, G - 138, 32, '#1f6fc2', C.ol, 2.5);
        A.drawPPEIcon(ctx, 'hearing', x, G - 136, 0.9);
        A.rrect(ctx, x - 42, G - 92, 84, 20, 4, '#fff', C.ol, 2);
        A.text(ctx, 'EARS ON', x, G - 82, { size: 11, color: '#1f6fc2' });
        break;
      }
      case 'excavation_inspection':
      case 'lifting_plan':
      case 'handback': {
        A.rect(ctx, x - 30, G - 80, 6, 80, '#7d93a3', C.ol, 1.5);
        A.rect(ctx, x + 24, G - 80, 6, 80, '#7d93a3', C.ol, 1.5);
        A.rect(ctx, x - 44, G - 140, 88, 66, '#ffffff', C.ol, 2.5);
        A.rect(ctx, x - 44, G - 140, 88, 14, C.green, C.ol, 2);
        const title = { excavation_inspection: 'INSPECTION', lifting_plan: 'LIFT PLAN', handback: 'PERMITS' }[tk.type];
        A.text(ctx, title, x, G - 133, { size: 9, color: '#fff' });
        for (let k = 0; k < 4; k++) {
          A.rect(ctx, x - 36, G - 120 + k * 11, 7, 7, '#fff', C.ol, 1.2);
          if (tk.done) A.line(ctx, x - 35, G - 116 + k * 11, x - 30, G - 121 + k * 11, C.green, 2);
          A.line(ctx, x - 24, G - 116 + k * 11, x + 34, G - 116 + k * 11, '#9fb3c2', 2);
        }
        if (tk.type === 'lifting_plan') { A.line(ctx, x + 20, G - 76, x + 40, G - 150, C.yellowDeep, 3); }
        break;
      }
      case 'loto': {
        A.rect(ctx, x - 48, G - 150, 92, 100, '#eef3f6', C.ol, 2.5);
        A.rect(ctx, x - 48, G - 150, 92, 18, C.green, C.ol, 2);
        A.text(ctx, 'LOCKOUT', x - 2, G - 141, { size: 10, color: '#fff' });
        for (let k = 0; k < 4; k++) {
          const lx = x - 34 + k * 22;
          const has = !tk.done || k !== 0;
          if (has) {
            ctx.beginPath(); ctx.arc(lx, G - 114, 5, Math.PI, 0); ctx.strokeStyle = '#555'; ctx.lineWidth = 2.5; ctx.stroke();
            A.rrect(ctx, lx - 7, G - 114, 14, 14, 2, C.red, C.ol, 1.5);
          }
          A.rect(ctx, lx - 6, G - 92, 12, 18, '#fff7c2', C.ol, 1.2);
        }
        A.rect(ctx, x - 6, G - 50, 8, 50, '#7d93a3', C.ol, 1.5);
        break;
      }
      case 'spill_response': {
        A.rrect(ctx, x - 40, G - 96, 74, 92, 6, C.yellow, C.ol, 2.5);
        A.rect(ctx, x - 44, G - 102, 82, 12, '#f2b705', C.ol, 2);
        A.text(ctx, 'SPILL', x - 3, G - 66, { size: 13, color: C.ol });
        A.text(ctx, 'KIT', x - 3, G - 50, { size: 13, color: C.ol });
        A.circle(ctx, x - 28, G - 4, 6, '#333', C.ol, 1.5); A.circle(ctx, x + 22, G - 4, 6, '#333', C.ol, 1.5);
        break;
      }
      case 'fire_response': {
        A.rect(ctx, x - 50, G - 160, 90, 160, '#c8342a', C.ol, 2.5);
        A.rect(ctx, x - 44, G - 154, 78, 18, '#fff', C.ol, 1.5);
        A.text(ctx, 'FIRE POINT', x - 5, G - 145, { size: 10, color: '#c8342a' });
        A.rrect(ctx, x - 40, G - 128, 30, 30, 4, '#e8453c', '#fff', 2.5);
        A.rect(ctx, x - 34, G - 122, 18, 18, '#fff');
        A.rrect(ctx, x + 2, G - 120, 22, 64, 8, '#e8453c', C.ol, 2);
        A.rect(ctx, x + 2, G - 100, 22, 14, '#fff');
        A.rect(ctx, x + 8, G - 130, 10, 10, '#222');
        break;
      }
    }
  };
  A.drawTaskLabel = function (ctx, tk, t, near) {
    const top = G - 205;
    const def = H.TASKS[tk.type];
    if (tk.done) {
      A.check(ctx, tk.x, top - 4, 16, t);
      A.pill(ctx, H.tf('✔ {0} COMPLETE', H.tr(def.name)), tk.x, top - 34, '#e6f8ee', '#1d7a47', '#1d7a47');
    } else {
      A.pill(ctx, H.tf('✚ TASK: {0}', H.tr(def.name)), tk.x, top, C.green, '#fff', '#16804a');
      if (near) A.pill(ctx, 'E — INTERACT', tk.x, top - 30, C.navy, C.greenLight, C.green);
    }
  };

  // ------------------- checkpoints, gates, finish, signs, vents -------------------
  A.drawCheckpoint = function (ctx, cp, t) {
    const x = cp.x;
    A.rect(ctx, x - 14, G - 6, 28, 6, '#7d93a3', C.ol, 2);
    A.rect(ctx, x - 3, G - 150, 6, 146, '#e8eef2', C.ol, 2);
    A.circle(ctx, x, G - 152, 6, C.yellow, C.ol, 2);
    const wave = Math.sin(t * 4) * 4;
    ctx.beginPath();
    ctx.moveTo(x + 3, G - 144);
    ctx.quadraticCurveTo(x + 30, G - 152 + wave, x + 58, G - 140 + wave * 0.5);
    ctx.lineTo(x + 58, G - 110 + wave * 0.5);
    ctx.quadraticCurveTo(x + 30, G - 122 + wave, x + 3, G - 114);
    ctx.closePath();
    A.fillStroke(ctx, cp.reached ? C.green : C.navy, C.ol, 2);
    if (cp.reached) A.text(ctx, '✔', x + 30, G - 129 + wave * 0.6, { size: 16, color: '#fff' });
    else A.text(ctx, 'CP', x + 30, G - 129 + wave * 0.6, { size: 12, color: C.yellow });
  };
  A.drawGate = function (ctx, g, t) {
    const x = g.x, h = 230;
    A.rect(ctx, x - 14, G - h - 20, 12, h + 20, '#7d93a3', C.ol, 2);
    A.rect(ctx, x + 32, G - h - 20, 12, h + 20, '#7d93a3', C.ol, 2);
    A.stripes(ctx, x - 14, G - h - 34, 58, 16, C.yellow, '#222', 9);
    ctx.beginPath(); ctx.rect(x - 14, G - h - 34, 58, 16); ctx.strokeStyle = C.ol; ctx.lineWidth = 2; ctx.stroke();
    const lift = g.open * (h - 20);
    const py = G - h + 4 - lift;
    A.rect(ctx, x - 2, py, 34, h - 4, 'rgba(160,180,195,0.55)', C.ol, 2.5);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 2, py, 34, h - 4); ctx.clip();
    for (let k = -40; k < h; k += 12) { A.line(ctx, x - 2, py + k, x + 32, py + k + 34, '#6f8597', 1.2); A.line(ctx, x + 32, py + k, x - 2, py + k + 34, '#6f8597', 1.2); }
    ctx.restore();
    A.circle(ctx, x + 15, G - h - 46, 8, g.open > 0.5 ? C.green : (Math.floor(t * 3) % 2 ? C.red : '#a52a1f'), C.ol, 2);
  };
  A.drawGateLabel = function (ctx, g) {
    if (g.open >= 1) return;
    A.pill(ctx, '⛔ ' + H.tr(g.label), g.x + 15, G - 300, '#ffffff', C.red, C.red);
  };
  A.drawFinish = function (ctx, f, t, active) {
    const x = f.x;
    if (f.kind === 'muster') {
      A.ellipse(ctx, x + 40, G + 4, 110, 12, active ? 'rgba(47,191,113,0.45)' : 'rgba(47,191,113,0.2)', C.green, 3);
      A.rect(ctx, x + 36, G - 170, 8, 170, '#e8eef2', C.ol, 2);
      A.rect(ctx, x - 14, G - 240, 108, 80, C.green, C.ol, 3);
      // assembly-point pictogram: four people + arrows
      for (let k = 0; k < 4; k++) {
        const px = x + 8 + (k % 2) * 60, py = G - 222 + Math.floor(k / 2) * 36;
        A.circle(ctx, px, py, 5, '#fff');
        A.rect(ctx, px - 4, py + 6, 8, 12, '#fff');
      }
      A.circle(ctx, x + 40, G - 200, 10, '#fff');
      A.rect(ctx, x + 34, G - 188, 12, 18, '#fff');
      A.rect(ctx, x - 14, G - 158, 108, 20, '#fff', C.ol, 2);
      A.text(ctx, 'MUSTER POINT', x + 40, G - 148, { size: 12, color: '#1d7a47' });
    } else {
      A.ellipse(ctx, x + 40, G + 4, 90, 11, active ? 'rgba(47,191,113,0.45)' : 'rgba(47,191,113,0.2)', C.green, 3);
      A.rect(ctx, x + 10, G - 90, 60, 90, active ? '#7ff2b5' : '#d6dfe5', C.ol, 2.5);
      A.rect(ctx, x + 10, G - 112, 60, 20, C.green, C.ol, 2);
      A.text(ctx, 'EXIT', x + 40, G - 102, { size: 12, color: '#fff' });
    }
    const label = active ? '★ FINISH — WALK IN' : (f.kind === 'muster' ? 'MUSTER POINT' : 'CONTROL ROOM');
    A.pill(ctx, label, x + 40, G - 270, active ? C.green : '#e6f8ee', active ? '#fff' : '#1d7a47', '#1d7a47');
  };
  A.drawSign = function (ctx, s) {
    const x = s.x;
    ctx.font = '800 13px system-ui, "Segoe UI", sans-serif';
    const label = H.tr((H.isTouch && s.touchText) || s.text);
    const w = Math.max(90, ctx.measureText(label).width + 22);
    const top = s.low ? G - 84 : G - 134; // low signs sit under catwalks
    A.rect(ctx, x - 3, top + 38, 6, G - top - 38, '#d9e3ea', C.ol, 1.5);
    const bg = s.kind === 'warn' ? C.yellow : s.kind === 'info' ? C.green : '#1f5f99';
    const fg = s.kind === 'warn' ? C.ol : '#fff';
    A.box3d(ctx, x - w / 2, top, w, 36, bg, C.ol, 2.5, 6);
    if (s.kind === 'warn') A.stripes(ctx, x - w / 2 + 3, top + 30, w - 6, 4, C.yellow, '#222', 6);
    A.text(ctx, label, x, top + 17, { size: 13, color: fg });
  };
  A.drawVent = function (ctx, v, t) {
    const x = v.x, cx = x + v.w / 2, py = G - 270;
    for (const sx of [x - 130, x + v.w + 124]) { A.rect(ctx, sx, py - 6, 8, G - py + 6, '#3f78a8', C.ol, 2); A.rect(ctx, sx - 10, py - 4, 28, 6, '#3f78a8', C.ol, 1.5); }
    A.rect(ctx, x - 140, py - 18, v.w + 280, 18, '#c3ccd2', C.ol, 2.5);
    A.rect(ctx, cx - 10, py, 20, 22, '#8aa0b0', C.ol, 2);
    A.rect(ctx, cx - 14, py + 20, 28, 6, '#5f7889', C.ol, 1.5);
    A.rect(ctx, x + v.w + 10, py - 60, 6, 42, '#d9e3ea', C.ol, 1.5);
    const col = v.state === 'warn' ? (Math.floor(t * 10) % 2 ? C.amber : '#ffe08a') : v.state === 'on' ? C.red : C.green;
    A.rrect(ctx, x + v.w + 3, py - 78, 20, 20, 6, col, C.ol, 2);
    if (v.state === 'on') {
      for (let k = 0; k < 9; k++) {
        const p = ((t * 2.2 + k / 9) % 1);
        const yy = py + 26 + p * (G - py - 30);
        A.circle(ctx, cx + Math.sin(k * 2.1 + t * 6) * (6 + p * 18), yy, 12 + p * 16, 'rgba(255,255,255,0.85)', 'rgba(170,200,215,0.9)', 1.5);
      }
    } else if (v.state === 'warn') {
      A.circle(ctx, cx, py + 32, 6, 'rgba(255,255,255,0.8)');
    }
    A.stripes(ctx, x, G + 1, v.w, 9, v.state === 'off' ? '#9fd8b8' : C.amber, '#222', 10);
  };
})(window.HSE);
