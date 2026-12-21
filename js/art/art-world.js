// HSE Quest — world art: sky, parallax refinery layers, ground, platforms, props.
// Depth comes from parallax speed, scale, placement and occlusion. No blur, no darkening.
(function (H) {
  'use strict';
  const A = H.art, C = A.C, U = H.util;
  const G = H.CFG.GROUND, VW = H.CFG.VIEW_W, VH = H.CFG.VIEW_H;

  const LAYERS = { hills: 0.1, far: 0.22, mid: 0.45, near: 0.72, fg: 1.25 };
  let smokePal = '#eef3f6';
  A.LAYERS = LAYERS;

  // ---------- scenery generation (seeded, per level) ----------
  A.buildScenery = function (level) {
    const r = U.rng(level.seed * 7919 + 13);
    const sc = { far: [], mid: [], near: [], fg: [], clouds: [] };
    const span = (p) => level.width * p + VW + 200;
    let x = -40;
    const farTypes = ['column', 'flare', 'sphere', 'chimney', 'column', 'tank', 'column'];
    while (x < span(LAYERS.far)) {
      const type = farTypes[Math.floor(r() * farTypes.length)];
      sc.far.push({ type, x, s: 0.8 + r() * 0.5, v: r() });
      x += 70 + r() * 110;
    }
    x = -60;
    const midTypes = ['tankBig', 'rack', 'columns', 'tankBig', 'crane', 'sphere', 'rack'];
    while (x < span(LAYERS.mid)) {
      const type = midTypes[Math.floor(r() * midTypes.length)];
      const w = { tankBig: 200 + r() * 70, rack: 280 + r() * 160, columns: 130 + r() * 50, crane: 300, sphere: 140 }[type];
      sc.mid.push({ type, x, w, v: r(), h: r() });
      x += w + 40 + r() * 140;
    }
    x = -80;
    const nearTypes = ['structure', 'vessel', 'exchanger', 'aircooler', 'structure', 'building', 'vessel'];
    while (x < span(LAYERS.near)) {
      const type = nearTypes[Math.floor(r() * nearTypes.length)];
      const w = { structure: 230 + r() * 90, vessel: 70 + r() * 20, exchanger: 180, aircooler: 260, building: 220 }[type];
      sc.near.push({ type, x, w, v: r(), h: r() });
      x += w + 90 + r() * 220;
    }
    x = 300;
    while (x < span(LAYERS.fg)) {
      const type = r() < 0.6 ? 'pipeRun' : 'bollards';
      const w = type === 'pipeRun' ? 260 + r() * 260 : 120;
      sc.fg.push({ type, x, w, v: r() });
      x += w + 700 + r() * 700;
    }
    for (let i = 0; i < 14; i++) sc.clouds.push({ x: r() * 3000, y: 30 + r() * 120, s: 0.6 + r() * 0.8 });
    sc.pal = PALETTES[level.sky] || PALETTES.morning;
    sc.sky = level.sky || 'morning';
    return sc;
  };

  // ---------- sky palettes (per level: morning shift, golden-hour turnaround) ----------
  const PALETTES = {
    morning: {
      sky: [[0, '#4fb6ec'], [0.55, '#9fdaf7'], [1, '#d8f1fc']],
      sun: { x: 1060, y: 90, r: 40, fill: '#fff3b0', edge: '#ffe27a', halo: ['rgba(255,244,190,0.35)', 'rgba(255,240,170,0.55)'] },
      cloud: ['#ffffff', '#c9e6f5'], hills: ['#9ad6bb', '#7cbfa3'], trees: ['#64bb84', '#4ea66f'],
      band1: ['#b4cbd6', '#8fb0c2'], band2: '#a2b8c4', smoke: '#eef3f6', rays: false
    },
    sunset: {
      sky: [[0, '#3f5fa8'], [0.32, '#8a6fb5'], [0.62, '#f08a7a'], [0.85, '#ffbf72'], [1, '#ffe2a6']],
      sun: { x: 900, y: 300, r: 62, fill: '#ffd36b', edge: '#ffb347', halo: ['rgba(255,190,110,0.28)', 'rgba(255,200,120,0.45)'] },
      cloud: ['#ffe1d2', '#e9a49a'], hills: ['#b7a6c8', '#9b8bb0'], trees: ['#6fae8a', '#58977a'],
      band1: ['#cdbfd0', '#ad9fb6'], band2: '#bfb2c6', smoke: '#f6e6e0', rays: true
    }
  };
  A.PALETTES = PALETTES;

  // ---------- sky ----------
  A.drawSky = function (ctx, cam, t, pal) {
    pal = pal || PALETTES.morning;
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    for (const [k, c] of pal.sky) g.addColorStop(k, c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    const S = pal.sun, sx = S.x - cam.x * 0.02, sy = S.y;
    // Soft-edged sun rays as crisp translucent wedges (no blur filter).
    if (pal.rays) {
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.03);
      ctx.fillStyle = 'rgba(255,236,170,0.16)';
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(520, -34); ctx.lineTo(520, 34); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    A.circle(ctx, sx, sy, S.r * 1.95, S.halo[0]);
    A.circle(ctx, sx, sy, S.r * 1.45, S.halo[1]);
    A.circle(ctx, sx, sy, S.r, S.fill, S.edge, 3);
  };
  A.drawClouds = function (ctx, sc, cam, t) {
    const pal = sc.pal || PALETTES.morning;
    for (const c of sc.clouds) {
      let x = ((c.x - cam.x * 0.06 + t * 6 * c.s) % 3000 + 3000) % 3000 - 300;
      if (x > VW + 200) continue;
      const s = c.s;
      ctx.beginPath();
      ctx.arc(x, c.y, 26 * s, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(x + 30 * s, c.y - 18 * s, 28 * s, Math.PI, Math.PI * 1.85);
      ctx.arc(x + 70 * s, c.y - 12 * s, 24 * s, Math.PI * 1.2, Math.PI * 1.95);
      ctx.arc(x + 92 * s, c.y, 20 * s, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      A.fillStroke(ctx, pal.cloud[0], pal.cloud[1], 2, { x: x - 26 * s, y: c.y - 46 * s, w: 140 * s, h: 72 * s, m: 'v' });
    }
  };
  A.drawHills = function (ctx, cam, pal) {
    pal = pal || PALETTES.morning;
    const off = cam.x * LAYERS.hills;
    ctx.beginPath(); ctx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 16) {
      const wx = x + off;
      ctx.lineTo(x, 360 + Math.sin(wx * 0.006) * 18 + Math.sin(wx * 0.017) * 8);
    }
    ctx.lineTo(VW, VH); ctx.closePath();
    A.fillStroke(ctx, pal.hills[0], pal.hills[1], 2);
    // Treeline band in front of hills.
    ctx.beginPath(); ctx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 10) {
      const wx = x + off * 1.6;
      ctx.lineTo(x, 392 + Math.abs(Math.sin(wx * 0.05)) * -10 + Math.sin(wx * 0.011) * 4);
    }
    ctx.lineTo(VW, VH); ctx.closePath();
    A.fillStroke(ctx, pal.trees[0], pal.trees[1], 2);
  };

  // ---------- far layer (small, light, still colourful) ----------
  function drawFar(ctx, e, x, t) {
    const base = 408, s = e.s, ol = '#6f97b0';
    ctx.lineWidth = 1.5;
    switch (e.type) {
      case 'column': {
        const w = 20 * s, h = 150 * s + e.v * 50;
        A.rect(ctx, x, base - h, w, h, '#b9d5e6', ol, 1.5);
        A.rect(ctx, x + w * 0.62, base - h, w * 0.38, h, '#9fc1d6');
        for (let k = 1; k < 4; k++) A.rect(ctx, x - 4, base - h + k * h / 4, w + 8, 3, '#f3c94e');
        ctx.beginPath(); ctx.arc(x + w / 2, base - h, w / 2, Math.PI, 0); A.fillStroke(ctx, '#b9d5e6', ol, 1.5);
        break;
      }
      case 'flare': {
        const h = 230 * s;
        A.rect(ctx, x, base - h, 8, h, '#a9c6d8', ol, 1.5);
        for (let k = 0; k < 4; k++) A.rect(ctx, x, base - h + k * 12, 8, 6, k % 2 ? '#fff' : '#e2533f');
        const f = 1 + Math.sin(t * 9 + e.v * 10) * 0.18;
        ctx.beginPath(); ctx.moveTo(x - 6, base - h);
        ctx.quadraticCurveTo(x + 4, base - h - 40 * f, x + 14, base - h); ctx.closePath();
        A.fillStroke(ctx, '#ff9c2a', '#f2701c', 1.5);
        ctx.beginPath(); ctx.moveTo(x - 1, base - h);
        ctx.quadraticCurveTo(x + 4, base - h - 22 * f, x + 9, base - h); ctx.closePath();
        A.fillStroke(ctx, '#ffe37a');
        break;
      }
      case 'sphere': {
        const r = 26 * s;
        for (let k = -1; k <= 1; k += 2) A.rect(ctx, x + r + k * r * 0.6 - 2, base - r, 4, r, '#88a9bd');
        A.circle(ctx, x + r, base - r * 1.5, r, '#d7e7f0', ol, 1.5);
        A.rect(ctx, x + 2, base - r * 1.5 - 2, r * 2 - 4, 4, '#4f8fc2');
        break;
      }
      case 'chimney': {
        const h = 190 * s;
        A.poly(ctx, [x, base, x + 18, base, x + 14, base - h, x + 4, base - h]);
        A.fillStroke(ctx, '#f4f7f9', ol, 1.5);
        for (let k = 0; k < 3; k++) A.rect(ctx, x + 4 + k * 0.4, base - h + k * 26, 10, 12, '#e2533f');
        // drifting exhaust plume (crisp translucent puffs)
        for (let k = 0; k < 5; k++) {
          const p = (t * 0.25 + k / 5 + e.v) % 1;
          ctx.globalAlpha = 0.55 * (1 - p);
          A.circle(ctx, x + 9 + p * 70, base - h - 8 - p * 60, 5 + p * 14, smokePal, 'rgba(150,170,185,0.5)', 1);
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'tank': {
        const w = 80 * s, h = 46 * s;
        A.rect(ctx, x, base - h, w, h, '#e6f0f5', ol, 1.5);
        A.rect(ctx, x, base - h + 8, w, 6, '#4f8fc2');
        break;
      }
    }
  }

  // ---------- mid layer ----------
  function drawMid(ctx, e, x, t) {
    const base = 456, ol = '#557a92';
    switch (e.type) {
      case 'tankBig': {
        const w = e.w, h = 120 + e.h * 40;
        A.rect(ctx, x, base - h, w, h, '#f3f7fa', ol, 2);
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(150,180,200,0.45)');
        ctx.fillStyle = g; ctx.fillRect(x, base - h, w, h);
        A.poly(ctx, [x - 4, base - h, x + w / 2, base - h - 22, x + w + 4, base - h]);
        A.fillStroke(ctx, '#dfe9ef', ol, 2);
        A.rect(ctx, x, base - h + 22, w, 16, '#2e6ea6');
        A.text(ctx, 'T-' + (100 + Math.floor(e.v * 800)), x + w / 2, base - h + 30, { size: 11, color: '#fff' });
        ctx.beginPath(); ctx.moveTo(x + 8, base - 4); ctx.lineTo(x + w * 0.55, base - h + 2);
        ctx.strokeStyle = C.yellowDeep; ctx.lineWidth = 3; ctx.stroke();
        break;
      }
      case 'rack': {
        const w = e.w, top = base - 110;
        for (let k = 0; k <= w; k += 70) A.rect(ctx, x + k, top, 7, 110, '#5d88a8', ol, 1.5);
        A.rect(ctx, x, top, w + 7, 7, '#5d88a8', ol, 1.5);
        A.rect(ctx, x, top + 50, w + 7, 6, '#5d88a8', ol, 1.5);
        const pipes = [['#f2c230', 9], ['#37a86b', 7], ['#e04a3a', 8], ['#b8c6cf', 10]];
        let py = top - 4;
        for (const [c, r] of pipes) { A.rect(ctx, x - 10, py - r, w + 27, r, c, ol, 1.2); py -= r + 2; }
        py = top + 46;
        for (const [c, r] of pipes.slice(1)) { A.rect(ctx, x - 10, py - r, w + 27, r, c, ol, 1.2); py -= r + 2; }
        for (let k = 30; k < w; k += 120) A.rect(ctx, x + k, top - 16, 4, 14, '#8399a8');
        break;
      }
      case 'columns': {
        const n = 2 + Math.floor(e.h * 2);
        for (let k = 0; k < n; k++) {
          const w = 38 + k * 6, h = 200 + ((k * 37 + e.v * 90) % 70);
          const cx = x + k * 50;
          A.rect(ctx, cx, base - h, w, h, '#e7eef3', ol, 2);
          ctx.beginPath(); ctx.arc(cx + w / 2, base - h, w / 2, Math.PI, 0); A.fillStroke(ctx, '#e7eef3', ol, 2);
          A.rect(ctx, cx + w * 0.65, base - h, w * 0.35, h, 'rgba(140,170,190,0.35)');
          A.rect(ctx, cx, base - h * 0.55, w, 12, C.orange);
          for (let p = 1; p < 4; p++) A.rect(ctx, cx - 8, base - h + p * h / 4, w + 16, 4, C.yellowDeep);
          A.rect(ctx, cx + w + 2, base - h + 10, 4, h - 10, '#7f97a8');
        }
        break;
      }
      case 'crane': {
        const mx = x + 80, top = base - 270;
        ctx.strokeStyle = '#d79b00'; ctx.lineWidth = 2;
        A.rect(ctx, mx, top, 18, 270, C.yellow, ol, 2);
        for (let k = top; k < base; k += 18) A.line(ctx, mx, k, mx + 18, k + 18, '#d79b00', 1.5);
        A.rect(ctx, mx - 60, top - 12, 280, 12, C.yellow, ol, 2);
        for (let k = mx - 60; k < mx + 220; k += 16) A.line(ctx, k, top - 12, k + 16, top, '#d79b00', 1.3);
        A.rect(ctx, mx - 58, top, 30, 22, '#8aa0b0', ol, 1.5);
        A.rect(ctx, mx + 18, top + 2, 20, 18, '#2b5d86', ol, 1.5);
        const hx = mx + 150 + Math.sin(t * 0.4 + e.v * 5) * 40;
        A.line(ctx, hx, top, hx, top + 120, '#445', 1.5);
        A.rect(ctx, hx - 5, top + 120, 10, 8, C.red, ol, 1);
        break;
      }
      case 'sphere': {
        const r = 62, cx = x + 70;
        for (let k = -2; k <= 2; k++) A.rect(ctx, cx + k * 22 - 3, base - 70, 6, 70, '#7f97a8', ol, 1);
        A.circle(ctx, cx, base - 110, r, '#f1f5f8', ol, 2);
        A.rect(ctx, cx - r + 3, base - 114, r * 2 - 6, 9, '#2e6ea6');
        A.circle(ctx, cx + 18, base - 130, 22, 'rgba(255,255,255,0.7)');
        break;
      }
    }
  }

  // ---------- near layer (larger, more saturated) ----------
  function drawNear(ctx, e, x, t) {
    const base = 472, ol = C.ol;
    switch (e.type) {
      case 'structure': {
        const w = e.w, h = 230 + e.h * 70, lv = 3;
        // inner equipment
        A.rect(ctx, x + 40, base - h * 0.62, 50, h * 0.62 - 10, '#e9eef2', ol, 2);
        A.rect(ctx, x + 40, base - h * 0.45, 50, 10, C.orange);
        A.ellipse(ctx, x + w - 70, base - h * 0.75, 50, 18, '#dfe7ec', ol, 2);
        for (let k = 0; k <= lv; k++) {
          const yy = base - k * h / lv;
          if (k > 0) {
            A.rect(ctx, x - 4, yy, w + 8, 8, '#7d93a3', ol, 1.5);
            A.line(ctx, x - 4, yy - 22, x + w + 4, yy - 22, C.yellowDeep, 3);
            for (let p = x; p <= x + w; p += 40) A.line(ctx, p, yy, p, yy - 22, C.yellowDeep, 2.5);
          }
        }
        for (const cx of [x, x + w / 2 - 5, x + w - 10]) A.rect(ctx, cx, base - h, 10, h, '#3f78a8', ol, 2);
        A.line(ctx, x + 10, base - h / 3, x + w / 2 - 5, base - 2 * h / 3, '#3f78a8', 4);
        // stair
        A.line(ctx, x + w - 10, base, x + w + 40, base - h / 3, C.yellowDeep, 4);
        break;
      }
      case 'vessel': {
        const w = e.w, h = 220 + e.h * 60;
        A.rect(ctx, x + 6, base - 30, w - 12, 30, '#9fb0bc', ol, 2);
        A.rect(ctx, x, base - h, w, h - 30, '#eef3f6', ol, 2);
        ctx.beginPath(); ctx.ellipse(x + w / 2, base - h, w / 2, 16, 0, Math.PI, 0); A.fillStroke(ctx, '#eef3f6', ol, 2);
        A.rect(ctx, x + w * 0.66, base - h, w * 0.34, h - 30, 'rgba(120,155,180,0.28)');
        A.rect(ctx, x, base - h * 0.6, w, 14, C.orange, ol, 1.5);
        A.rect(ctx, x - 14, base - h + 30, w + 28, 6, '#7d93a3', ol, 1.5);
        A.line(ctx, x - 14, base - h + 8, x + w + 14, base - h + 8, C.yellowDeep, 3);
        A.rect(ctx, x + w + 6, base - h + 30, 6, h - 60, '#7f97a8');
        for (let k = base - h + 40; k < base - 30; k += 14) A.line(ctx, x + w + 2, k, x + w + 16, k, '#5f7889', 1.5);
        break;
      }
      case 'exchanger': {
        A.rect(ctx, x + 20, base - 40, 16, 40, '#9fb0bc', ol, 2);
        A.rect(ctx, x + 140, base - 40, 16, 40, '#9fb0bc', ol, 2);
        A.rrect(ctx, x, base - 92, 180, 56, 26, '#dfe8ee', ol, 2);
        A.rect(ctx, x + 150, base - 96, 14, 64, '#c3d1da', ol, 2);
        A.rect(ctx, x + 40, base - 120, 14, 30, '#37a86b', ol, 1.5);
        A.rect(ctx, x + 100, base - 130, 14, 40, '#f2c230', ol, 1.5);
        A.rect(ctx, x + 30, base - 134, 100, 14, '#f2c230', ol, 1.5);
        break;
      }
      case 'aircooler': {
        const w = 260;
        for (let k = 0; k <= w; k += 65) A.rect(ctx, x + k, base - 190, 9, 190, '#3f78a8', ol, 2);
        A.rect(ctx, x - 6, base - 200, w + 21, 22, '#93a8b6', ol, 2);
        for (let k = 0; k < 4; k++) {
          const cx = x + 35 + k * 65;
          A.ellipse(ctx, cx, base - 204, 26, 7, '#5f7889', ol, 1.5);
          const a = t * 6 + k;
          A.line(ctx, cx - Math.cos(a) * 22, base - 204 - Math.sin(a) * 4, cx + Math.cos(a) * 22, base - 204 + Math.sin(a) * 4, '#dfe7ec', 3);
        }
        A.line(ctx, x - 6, base - 226, x + w + 15, base - 226, C.yellowDeep, 3);
        break;
      }
      case 'building': {
        const w = 220, h = 140;
        A.box3d(ctx, x, base - h, w, h, '#2c5a80', ol, 2, 26);
        A.box3d(ctx, x - 6, base - h - 10, w + 12, 12, '#d9e3ea', ol, 2, 30);
        for (let k = 0; k < 4; k++) A.rect(ctx, x + 16 + k * 50, base - h + 22, 34, 26, '#9fdcff', ol, 1.5);
        A.rect(ctx, x + 90, base - 60, 36, 60, C.yellow, ol, 2);
        A.rect(ctx, x + 140, base - 90, 30, 18, '#2fbf71', ol, 1.5);
        break;
      }
    }
  }

  function drawFg(ctx, e, x) {
    if (e.type === 'pipeRun') {
      const w = e.w;
      A.rect(ctx, x, 532, w, 16, '#f2c230', C.ol, 2.5);
      A.rect(ctx, x - 20, 548, w + 60, 14, '#b8c6cf', C.ol, 2.5);
      for (let k = 30; k < w; k += 110) {
        A.rect(ctx, x + k, 528, 10, 24, '#e0a61c', C.ol, 2);
        A.rect(ctx, x + k + 40, 544, 10, 22, '#8fa1ad', C.ol, 2);
      }
      A.circle(ctx, x + w * 0.5, 524, 12, null, C.red, 4);
      A.line(ctx, x + w * 0.5, 524, x + w * 0.5, 534, C.ol, 3);
    } else {
      for (let k = 0; k < 3; k++) {
        const bx = x + k * 50;
        A.rect(ctx, bx, 520, 18, 40, C.yellow, C.ol, 2.5);
        A.rect(ctx, bx, 530, 18, 7, '#222');
        A.rect(ctx, bx, 545, 18, 7, '#222');
      }
    }
  }

  // k < 1 shrinks a layer around its base line: smaller + thinner outlines = further away.
  function drawLayer(ctx, list, p, cam, t, fn, pad, k, baseY) {
    const off = cam.x * p;
    for (const e of list) {
      const sx = e.x - off;
      if (sx > VW + 40 || sx + (e.w || 120) * (k || 1) + pad < -40) continue;
      if (k) { ctx.save(); ctx.translate(sx, baseY); ctx.scale(k, k); ctx.translate(-sx, -baseY); }
      fn(ctx, e, sx, t);
      if (k) ctx.restore();
    }
  }
  A.drawBackground = function (ctx, sc, cam, t) {
    const pal = sc.pal || PALETTES.morning;
    A.setLight(sc.sky);
    A.drawSky(ctx, cam, t, pal);
    A.drawClouds(ctx, sc, cam, t);
    A.drawBirds(ctx, cam, t, VW);
    A.drawHills(ctx, cam, pal);
    smokePal = pal.smoke;
    A.lit = false; // distant layer: flat colour (too small for shading to show)
    drawLayer(ctx, sc.far, LAYERS.far, cam, t, drawFar, 60);
    A.lit = true;
    // plant ground band behind the mid layer
    A.rect(ctx, 0, 404, VW, 60, pal.band1[0]);
    A.line(ctx, 0, 404, VW, 404, pal.band1[1], 2);
    drawLayer(ctx, sc.mid, LAYERS.mid, cam, t, drawMid, 80);
    A.rect(ctx, 0, 452, VW, 30, pal.band2);
    drawLayer(ctx, sc.near, LAYERS.near, cam, t, drawNear, 60, 0.8, 466);
  };
  A.drawForeground = function (ctx, sc, cam) {
    drawLayer(ctx, sc.fg, LAYERS.fg, cam, 0, drawFg, 80);
  };

  // ---------- ground ----------
  // Perspective floor: the walkway area below the walking line is a plane receding toward a vanishing
  // point at the screen centre, so slab joints and gap edges fan out toward the viewer.
  const PERSP = 0.55;
  A.floorX = function (x, y, cam) { return x + (x - (cam.x + VW / 2)) * PERSP * (y - G) / (VH - G); };
  A.drawGround = function (ctx, x0, x1, cam) {
    const sx = Math.max(x0, cam.x - 10), ex = Math.min(x1, cam.x + VW + 10);
    if (ex <= sx) return;
    const P = (x, y) => A.floorX(x, y, cam);
    const L = Math.max(x0, cam.x - 900), R = Math.min(x1, cam.x + VW + 900);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(L, G); ctx.lineTo(R, G); ctx.lineTo(P(R, VH), VH); ctx.lineTo(P(L, VH), VH); ctx.closePath();
    const g = ctx.createLinearGradient(0, G, 0, VH);
    g.addColorStop(0, A.tone('#b3bec6', -0.05)); g.addColorStop(1, A.tone('#a7b4bd', 0.18));
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // receding bands (closer = further apart)
    for (const f of [0.1, 0.24, 0.43, 0.68, 0.98]) {
      const yy = G + (VH - G) * f;
      A.line(ctx, P(L, yy), yy, P(R, yy), yy, 'rgba(120,138,150,0.45)', 1.5);
    }
    // painted walkway edge
    ctx.beginPath(); ctx.moveTo(P(L, G + 13), G + 13); ctx.lineTo(P(R, G + 13), G + 13); ctx.lineTo(P(R, G + 18), G + 18); ctx.lineTo(P(L, G + 18), G + 18); ctx.closePath();
    ctx.fillStyle = C.yellowDeep; ctx.fill();
    // slab joints, speckles and drains, all projected onto the floor plane
    const first = Math.floor(sx / 160) * 160 - 320;
    for (let x = first; x < ex + 320; x += 160) {
      if (x > x0 && x < x1) A.line(ctx, x, G + 7, P(x, VH), VH, '#8796a1', 2);
      for (let k = 0; k < 9; k++) {
        const hx = x + U.hash(x * 0.37 + k) * 160, hy = G + 24 + U.hash(x * 0.11 + k * 3) * 70;
        if (hx > x0 && hx < x1) A.rect(ctx, P(hx, hy), hy, 3 + (hy - G) / 40, 2, '#7f8d97');
      }
      if ((x / 160) % 5 === 2 && x + 120 < x1 && x > x0) {
        const a = x + 40, b = x + 110, y0 = G + 24, y1 = G + 38;
        A.poly(ctx, [P(a, y0), y0, P(b, y0), y0, P(b, y1), y1, P(a, y1), y1]); A.fillStroke(ctx, '#56656f', C.ol, 1.5);
        for (let k = a + 6; k < b - 2; k += 8) A.line(ctx, P(k, y0 + 2), y0 + 2, P(k, y1 - 2), y1 - 2, '#8796a1', 2);
      }
    }
    ctx.restore();
    // receding walkway surface (2.5D top face) behind the walking line
    const tg = ctx.createLinearGradient(0, G - 14, 0, G);
    tg.addColorStop(0, A.tone('#c9d3da', -0.12)); tg.addColorStop(1, A.tone('#dfe6eb', 0.25));
    ctx.fillStyle = tg; ctx.fillRect(sx, G - 14, ex - sx, 14);
    A.line(ctx, sx, G - 14, ex, G - 14, '#8da0ad', 2);
    A.rect(ctx, sx, G - 9, ex - sx, 3, A.tone('#f2b705', 0.15));
    for (let x = Math.floor(sx / 160) * 160; x < ex; x += 160) if (x > x0 + 10 && x < x1 - 10) A.line(ctx, x, G, x + 10, G - 14, '#a7b5bf', 1.5);
    A.rect(ctx, sx, G, ex - sx, 7, '#dce3e8');
    A.line(ctx, sx, G, ex, G, C.ol, 3);
    // edges at gaps follow the perspective
    if (x0 > 0) { A.line(ctx, x0, G, P(x0, VH), VH, C.ol, 2.5); A.poly(ctx, [x0, G, x0 + 10, G - 14, x0 + 10, G - 2, x0, G + 12]); A.fillStroke(ctx, '#8a99a4'); }
    if (x1 < 1e6) { A.line(ctx, x1, G, P(x1, VH), VH, C.ol, 2.5); }
  };

  // ---------- solids ----------
  A.drawSolid = function (ctx, s) {
    const { x, y, w, h } = s;
    A.shadow(ctx, x + w / 2, G + 2, w * 0.6, 6);
    switch (s.kind) {
      case 'crate': {
        A.box3d(ctx, x, y, w, h, '#d39450', C.ol, 2.5);
        for (let k = y + 14; k < y + h - 4; k += 14) A.line(ctx, x + 6, k, x + w - 6, k, '#b0743a', 2);
        A.rect(ctx, x, y, w, 7, '#a86c33'); A.rect(ctx, x, y + h - 7, w, 7, '#a86c33');
        A.rect(ctx, x, y, 7, h, '#a86c33'); A.rect(ctx, x + w - 7, y, 7, h, '#a86c33');
        A.line(ctx, x + 7, y + h - 7, x + w - 7, y + 7, '#a86c33', 6);
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.strokeStyle = C.ol; ctx.lineWidth = 2.5; ctx.stroke();
        break;
      }
      case 'block': {
        A.box3d(ctx, x, y, w, h, '#c3ccd2', C.ol, 2.5);
        A.stripes(ctx, x + 2, y + 2, w - 4, 9, C.yellow, '#222', 9);
        A.rect(ctx, x + w * 0.7, y + 11, w * 0.3 - 2, h - 13, 'rgba(110,130,145,0.25)');
        A.line(ctx, x, y, x + w, y, C.ol, 2.5);
        break;
      }
      case 'cabletray': {
        A.box3d(ctx, x, y, w, h, '#7d93a3', C.ol, 2.5);
        A.rect(ctx, x + 4, y + 6, w - 8, 10, '#f2c230', C.ol, 1.5);
        A.rect(ctx, x + 4, y + 20, w - 8, 8, '#2fbf71', C.ol, 1.5);
        A.rect(ctx, x + 4, y + 32, w - 8, 8, '#2a64a8', C.ol, 1.5);
        break;
      }
      case 'pipes': {
        // pipe crossover stile: pipes with a flat yellow step on top
        A.rect(ctx, x - 30, y + h - 14, w + 60, 14, '#9aa8b2', C.ol, 2);
        A.circle(ctx, x + 18, y + h - 22, 16, '#f2c230', C.ol, 2.5);
        A.circle(ctx, x + 50, y + h - 20, 14, '#37a86b', C.ol, 2.5);
        A.circle(ctx, x + 76, y + h - 18, 12, '#e04a3a', C.ol, 2.5);
        A.rect(ctx, x, y, w, 9, C.yellow, C.ol, 2.5);
        A.line(ctx, x + 4, y, x + 4, y - 34, C.yellowDeep, 3);
        A.line(ctx, x + w - 4, y, x + w - 4, y - 34, C.yellowDeep, 3);
        A.line(ctx, x + 4, y - 34, x + w - 4, y - 34, C.yellowDeep, 3);
        break;
      }
      case 'steps': {
        A.box3d(ctx, x, y, w, h, '#c3ccd2', C.ol, 2.5);
        A.rect(ctx, x, y, w, 7, C.yellow, C.ol, 1.5);
        break;
      }
      case 'bund': {
        A.box3d(ctx, x, y, w, h, '#b9c3ca', C.ol, 2.5);
        for (let k = x + 40; k < x + w; k += 40) A.line(ctx, k, y + 6, k, y + h, '#98a5ae', 2);
        A.stripes(ctx, x + 2, y + 2, w - 4, 8, C.yellow, '#222', 9);
        A.text(ctx, 'BUND WALL', x + w / 2, y + h / 2 + 6, { size: 12, color: '#4d5d68' });
        break;
      }
      case 'bridge': {
        A.box3d(ctx, x, y, w, 14, '#6f8597', C.ol, 2.5);
        for (let k = x + 6; k < x + w; k += 12) A.line(ctx, k, y + 2, k + 6, y + 12, '#9fb3c2', 1.5);
        for (let k = x; k <= x + w; k += 40) A.line(ctx, k, y, k, y - 40, C.yellowDeep, 3);
        A.line(ctx, x, y - 40, x + w, y - 40, C.yellowDeep, 4);
        A.line(ctx, x, y - 20, x + w, y - 20, C.yellowDeep, 3);
        A.stripes(ctx, x, y + 14, w, 6, C.yellow, '#222', 8);
        break;
      }
    }
  };

  A.drawCatwalk = function (ctx, c, legs) {
    const { x, y, w } = c;
    if (legs !== false) {
      for (const lx of [x + 10, x + w - 20]) {
        A.rect(ctx, lx, y + 12, 10, G - y - 12, '#3f78a8', C.ol, 2);
      }
      if (!c.walkway) A.line(ctx, x + 20, y + 14, x + w - 20, G - 4, '#3f78a8', 3);
    }
    for (let k = x; k <= x + w; k += 50) A.line(ctx, k + 2, y, k + 2, y - 36, C.yellowDeep, 3);
    A.line(ctx, x, y - 36, x + w, y - 36, C.yellowDeep, 4);
    A.line(ctx, x, y - 18, x + w, y - 18, C.yellowDeep, 3);
    A.box3d(ctx, x, y, w, 12, '#6f8597', C.ol, 2.5);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, 12); ctx.clip();
    for (let k = x - 12; k < x + w; k += 10) A.line(ctx, k, y + 12, k + 12, y, '#93a8b7', 1.5);
    ctx.restore();
    A.rect(ctx, x, y - 4, w, 4, c.walkway ? C.green : C.yellow);
    if (c.walkway) {
      // pedestrian walkway over a vehicle lane: green deck edge + label
      A.rect(ctx, x, y + 12, w, 5, C.green, C.ol, 1.5);
      A.pill(ctx, '🚶 PEDESTRIAN WALKWAY', x + w / 2, y - 56, C.green, '#fff');
    }
  };

  A.drawMover = function (ctx, m, t) {
    const warn = m.warning && Math.floor(t * 8) % 2 === 0;
    if (m.kind === 'lift') {
      // mast and guide rails
      A.rect(ctx, m.x + m.w / 2 - 8, m.topY - 50, 16, G - m.topY + 50, '#7d93a3', C.ol, 2);
      for (let k = m.topY - 40; k < G; k += 24) A.line(ctx, m.x + m.w / 2 - 8, k, m.x + m.w / 2 + 8, k + 24, '#5f7889', 1.5);
      A.box3d(ctx, m.x, m.y, m.w, 12, '#56708a', C.ol, 2.5);
      A.stripes(ctx, m.x + 2, m.y + 12, m.w - 4, 6, C.yellow, '#222', 7);
      A.line(ctx, m.x + 3, m.y, m.x + 3, m.y - 34, C.orange, 3);
      A.line(ctx, m.x + m.w - 3, m.y, m.x + m.w - 3, m.y - 34, C.orange, 3);
      A.line(ctx, m.x + 3, m.y - 34, m.x + 12, m.y - 34, C.orange, 3);
      A.line(ctx, m.x + m.w - 12, m.y - 34, m.x + m.w - 3, m.y - 34, C.orange, 3);
      A.circle(ctx, m.x + m.w - 3, m.y - 40, 6, warn ? C.amber : (m.moving ? '#ffe7a0' : C.green), C.ol, 2);
    } else {
      // trolley bridge on rails
      A.rect(ctx, m.x0 - 8, G + 18, m.dist + m.w + 16, 6, '#56656f');
      A.box3d(ctx, m.x, m.y, m.w, 12, '#56708a', C.ol, 2.5);
      A.stripes(ctx, m.x + 2, m.y + 12, m.w - 4, 6, C.yellow, '#222', 7);
      A.circle(ctx, m.x + 16, m.y + 22, 7, '#333', C.ol, 2);
      A.circle(ctx, m.x + m.w - 16, m.y + 22, 7, '#333', C.ol, 2);
      A.line(ctx, m.x + 3, m.y, m.x + 3, m.y - 30, C.orange, 3);
      A.line(ctx, m.x + m.w - 3, m.y, m.x + m.w - 3, m.y - 30, C.orange, 3);
      A.circle(ctx, m.x + m.w / 2, m.y - 8, 6, warn ? C.amber : (m.moving ? '#ffe7a0' : C.green), C.ol, 2);
    }
  };

  // ---------- pits ----------
  A.drawGap = function (ctx, gap, cam) {
    const x = gap.x0, w = gap.x1 - gap.x0;
    const P = (xx, y) => (cam ? A.floorX(xx, y, cam) : xx);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x + w, G); ctx.lineTo(P(x + w, VH), VH); ctx.lineTo(P(x, VH), VH); ctx.closePath();
    ctx.fillStyle = gap.kind === 'trench' ? '#7a4b2a' : '#8d9aa4'; ctx.fill(); ctx.clip();
    drawGapInside(ctx, gap, x, w, P);
    ctx.restore();
  };
  function drawGapInside(ctx, gap, x, w, P) {
    if (gap.kind === 'trench') {
      for (let k = 0; k < 4; k++) A.rect(ctx, x - 200, G + 14 + k * 22, w + 400, 8, k % 2 ? '#8e5a33' : '#6c4022');
      A.poly(ctx, [x + 18, G + 6, x + w - 18, G + 6, P(x + w - 18, VH), VH, P(x + 18, VH), VH]); A.fillStroke(ctx, '#5c3820');
      A.poly(ctx, [x, G, x + 18, G + 6, P(x + 18, VH), VH, P(x, VH) - 60, VH]); A.fillStroke(ctx, '#956039');
      A.poly(ctx, [x + w, G, x + w - 18, G + 6, P(x + w - 18, VH), VH, P(x + w, VH) + 60, VH]); A.fillStroke(ctx, '#956039');
      A.line(ctx, x, G, x + w, G, '#6c4022', 2);
    } else {
      A.poly(ctx, [x + 12, G, x + w - 12, G, P(x + w - 12, VH), VH, P(x + 12, VH), VH]); A.fillStroke(ctx, '#6d7b86');
      const wy = 528 + Math.sin(performance.now() / 600) * 2;
      A.poly(ctx, [P(x + 12, wy), wy, P(x + w - 12, wy), wy, P(x + w - 12, VH), VH, P(x + 12, VH), VH]); A.fillStroke(ctx, '#3f8fb0');
      A.line(ctx, P(x + 12, wy), wy, P(x + w - 12, wy), wy, '#8fd3ea', 2);
      A.text(ctx, 'SUMP', P(x + w / 2, 506), 506, { size: 14, color: '#e6edf2' });
    }
  }

  // ---------- gameplay-plane props (behind the player) ----------
  A.drawDecor = function (ctx, d, t, ctxState) {
    const x = d.x;
    switch (d.type) {
      case 'cabin': {
        // portable site office: 3D body, roof overhang, AC unit, lit sign, steps
        const y = G - 130;
        A.shadow(ctx, x + 115, G + 2, 135, 9);
        A.box3d(ctx, x, y, 230, 130, '#2b5d86', C.ol, 2.5, 20);
        A.box3d(ctx, x - 6, y - 10, 242, 12, '#e8eef2', C.ol, 2.5, 22);
        for (let k = x + 10; k < x + 230; k += 20) A.line(ctx, k, y + 6, k, G - 4, '#265378', 2);
        A.rect(ctx, x + 18, y + 32, 52, 40, '#a9e1ff', C.ol, 2);
        A.poly(ctx, [x + 22, y + 34, x + 36, y + 34, x + 24, y + 70, x + 20, y + 70]); A.fillStroke(ctx, 'rgba(255,255,255,0.55)');
        A.line(ctx, x + 44, y + 32, x + 44, y + 72, C.ol, 2);
        A.box3d(ctx, x + 22, y + 78, 44, 22, '#d7e0e6', C.ol, 1.5, 8);                  // AC unit
        A.circle(ctx, x + 44, y + 89, 8, '#8aa0b0', C.ol, 1.5);
        ctx.save(); ctx.translate(x + 44, y + 89); ctx.rotate(t * 9);
        A.line(ctx, -6, 0, 6, 0, '#3b4a57', 2); A.line(ctx, 0, -6, 0, 6, '#3b4a57', 2); ctx.restore();
        A.rect(ctx, x + 150, y + 40, 44, 90, C.yellow, C.ol, 2.5);
        A.rect(ctx, x + 156, y + 48, 32, 22, '#a9e1ff', C.ol, 1.5);
        A.circle(ctx, x + 186, y + 90, 3, C.ol);
        A.box3d(ctx, x + 146, y + 30, 52, 6, '#e8eef2', C.ol, 1.5, 10);                 // door canopy
        A.circle(ctx, x + 172, y + 24, 4, '#fff6c2', C.ol, 1);
        A.rrect(ctx, x + 80, y + 20, 64, 30, 4, '#fff', C.ol, 2);
        A.text(ctx, 'HSE', x + 112, y + 30, { size: 13, color: C.blue });
        A.text(ctx, 'SITE OFFICE', x + 112, y + 42, { size: 8, color: C.ol });
        A.box3d(ctx, x + 140, G - 12, 64, 12, '#9aa8b2', C.ol, 2, 10);                    // step
        break;
      }
      case 'windsock': {
        A.rect(ctx, x, G - 170, 6, 170, '#d9e3ea', C.ol, 2);
        const wv = Math.sin(t * 3) * 4;
        for (let k = 0; k < 4; k++) {
          A.poly(ctx, [x + 6 + k * 16, G - 168 + k * 2 + wv * k * 0.3, x + 22 + k * 16, G - 166 + k * 2.4 + wv * (k + 1) * 0.3, x + 22 + k * 16, G - 146 - k * 2.4 + wv * (k + 1) * 0.3, x + 6 + k * 16, G - 148 - k * 2 + wv * k * 0.3]);
          A.fillStroke(ctx, k % 2 ? '#fff' : C.orange, C.ol, 1.5);
        }
        break;
      }
      case 'pipeSupport': {
        A.rect(ctx, x, G - 210, 12, 210, '#3f78a8', C.ol, 2);
        A.rect(ctx, x - 50, G - 214, 112, 10, '#3f78a8', C.ol, 2);
        A.rect(ctx, x - 70, G - 232, 150, 14, '#f2c230', C.ol, 1.5);
        A.rect(ctx, x - 70, G - 248, 150, 12, '#37a86b', C.ol, 1.5);
        break;
      }
      case 'excavator': {
        // tracked excavator: 3D undercarriage + house + cab, animated boom / stick / bucket
        const y = G;
        A.shadow(ctx, x + 70, G + 2, 100, 9);
        ctx.save(); ctx.translate(x, G); ctx.scale(0.78, 0.78); ctx.translate(-x, -G); // sits under the walkway
        // undercarriage
        A.box3d(ctx, x - 4, y - 30, 158, 30, '#3b3f44', C.ol, 2.5, 14);
        A.rrect(ctx, x - 2, y - 27, 154, 24, 12, '#2b2f33', C.ol, 2);
        for (let k = 0; k < 154; k += 11) A.rect(ctx, x - 1 + k, y - 29, 6, 4, '#555b62');
        for (const k of [12, 138]) { A.circle(ctx, x + k, y - 15, 11, '#6b7178', C.ol, 2); A.circle(ctx, x + k, y - 15, 4, '#2b2f33'); }
        for (let k = 36; k < 120; k += 22) A.circle(ctx, x + k, y - 13, 6.5, '#6b7178', C.ol, 1.5);
        // slewing ring + upper house with counterweight
        A.rect(ctx, x + 40, y - 38, 80, 8, '#2b2f33', C.ol, 2);
        A.box3d(ctx, x + 22, y - 94, 112, 58, C.yellow, C.ol, 2.5, 16);
        A.box3d(ctx, x + 120, y - 82, 24, 46, '#3b3f44', C.ol, 2.5, 12);          // counterweight
        for (let k = 0; k < 4; k++) A.line(ctx, x + 70 + k * 9, y - 80, x + 70 + k * 9, y - 52, A.tone('#f2b705', -0.3), 3); // engine grille
        A.stripes(ctx, x + 22, y - 44, 98, 7, C.yellow, '#222', 8);
        A.rect(ctx, x + 104, y - 118, 7, 26, '#3b3f44', C.ol, 1.5);                 // exhaust stack
        const puff = (t * 0.9) % 1;
        ctx.globalAlpha = 0.5 * (1 - puff); A.circle(ctx, x + 108 + puff * 20, y - 124 - puff * 40, 5 + puff * 10, '#d5dde3'); ctx.globalAlpha = 1;
        // cab
        A.box3d(ctx, x + 22, y - 138, 50, 46, C.yellow, C.ol, 2.5, 12);
        A.rect(ctx, x + 27, y - 132, 40, 30, '#a9e1ff', C.ol, 2);
        A.poly(ctx, [x + 30, y - 132, x + 42, y - 132, x + 32, y - 104, x + 28, y - 104]); A.fillStroke(ctx, 'rgba(255,255,255,0.6)');
        A.circle(ctx, x + 50, y - 112, 6, C.skin, C.ol, 1.5);                       // operator
        ctx.beginPath(); ctx.arc(x + 50, y - 115, 6.5, Math.PI, 0); A.fillStroke(ctx, '#ffffff', C.ol, 1.5);
        const on = Math.floor(t * 4) % 2 === 0;                                    // beacon
        A.rrect(ctx, x + 40, y - 150, 10, 10, 3, on ? '#ffb020' : '#a86a00', C.ol, 1.5);
        // boom (pivot at the front of the house), stick and bucket — slow dig cycle
        const dig = Math.sin(t * 0.7) * 0.5 + 0.5;
        const bx = x + 26, by = y - 70;
        const a1 = -2.45 + dig * 0.25, L1 = 120;
        const ex = bx + Math.cos(a1) * L1, ey = by + Math.sin(a1) * L1;
        const a2 = a1 + 2.05 - dig * 0.5, L2 = 92;
        const sx = ex + Math.cos(a2) * L2, sy = ey + Math.sin(a2) * L2;
        const beam = (x0, y0, x1, y1, wdt, col) => {
          const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * wdt / 2, ny = dx / l * wdt / 2;
          A.poly(ctx, [x0 + nx, y0 + ny, x1 + nx * 0.7, y1 + ny * 0.7, x1 - nx * 0.7, y1 - ny * 0.7, x0 - nx, y0 - ny]); A.fillStroke(ctx, col, C.ol, 2.5);
        };
        // hydraulic cylinders (chrome rods)
        A.line(ctx, x + 40, y - 46, bx + Math.cos(a1) * 60, by + Math.sin(a1) * 60, C.ol, 7);
        A.line(ctx, x + 40, y - 46, bx + Math.cos(a1) * 60, by + Math.sin(a1) * 60, '#cfd9e0', 4);
        beam(bx, by, ex, ey, 22, C.yellowDeep);
        beam(ex, ey, sx, sy, 15, C.yellowDeep);
        A.line(ctx, bx + Math.cos(a1) * 80, by + Math.sin(a1) * 80 - 10, ex + Math.cos(a2) * 30, ey + Math.sin(a2) * 30, C.ol, 6);
        A.line(ctx, bx + Math.cos(a1) * 80, by + Math.sin(a1) * 80 - 10, ex + Math.cos(a2) * 30, ey + Math.sin(a2) * 30, '#cfd9e0', 3);
        A.circle(ctx, ex, ey, 6, '#6b7178', C.ol, 2);
        // bucket with teeth
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(a2 + 1.2 - dig * 0.6);
        A.poly(ctx, [-6, -10, 30, -12, 34, 12, 4, 18, -8, 6]); A.fillStroke(ctx, '#6b7178', C.ol, 2.5);
        for (let k = 0; k < 4; k++) A.poly(ctx, [34, -9 + k * 6, 41, -7 + k * 6, 34, -4 + k * 6]), A.fillStroke(ctx, '#cfd9e0', C.ol, 1);
        if (dig > 0.5) A.ellipse(ctx, 18, -12, 14, 6, '#9a6a3e', C.ol, 1.5);    // soil load
        ctx.restore();
        A.circle(ctx, sx, sy, 5, '#6b7178', C.ol, 2);
        A.text(ctx, 'EX-02', x + 92, y - 66, { size: 11, color: '#3b3f44', weight: '900' });
        ctx.restore();
        break;
      }
      case 'spoil': {
        ctx.beginPath(); ctx.moveTo(x, G); ctx.quadraticCurveTo(x + 50, G - 70, x + 110, G);
        A.fillStroke(ctx, '#9a6a3e', C.ol, 2);
        A.circle(ctx, x + 40, G - 16, 4, '#7a4b2a'); A.circle(ctx, x + 70, G - 26, 3, '#7a4b2a');
        break;
      }
      case 'substation': {
        const y = G - 170;
        A.shadow(ctx, x + 110, G + 2, 125, 9);
        A.box3d(ctx, x, y, 220, 170, '#c9d3da', C.ol, 2.5, 22);
        A.box3d(ctx, x - 6, y - 10, 232, 12, '#8aa0b0', C.ol, 2.5, 24);
        // louvred double door
        A.rect(ctx, x + 20, y + 60, 60, 110, '#56708a', C.ol, 2);
        A.line(ctx, x + 50, y + 60, x + 50, G, C.ol, 2);
        for (let k = y + 70; k < y + 110; k += 7) { A.line(ctx, x + 26, k, x + 46, k, '#3f5468', 2); A.line(ctx, x + 54, k, x + 74, k, '#3f5468', 2); }
        A.rect(ctx, x + 110, y + 30, 90, 26, '#fff', C.ol, 2);
        A.text(ctx, 'SUBSTATION 3', x + 155, y + 44, { size: 12, color: C.ol });
        A.warnTriangle(ctx, x + 155, y + 90, 16, C.yellow);
        // transformer with cooling fins + bushings on the roof
        for (let k = 0; k < 3; k++) A.rect(ctx, x + 108 + k * 32, y + 130, 22, 40, '#7d93a3', C.ol, 1.5);
        for (let k = 0; k < 3; k++) {
          const bx = x + 40 + k * 60;
          A.rect(ctx, bx - 3, y - 30, 6, 20, '#8aa0b0', C.ol, 1.2);
          for (let j = 0; j < 4; j++) A.ellipse(ctx, bx, y - 14 - j * 5, 7, 2.5, '#f4f7f9', C.ol, 1);
          A.line(ctx, bx, y - 32, bx + 60, y - 32, '#3b4a57', 1.5);
        }
        break;
      }
      case 'mcc': {
        // motor control centre: three 3D panels with doors, meters and live indicator lamps
        const y = G - 150;
        A.shadow(ctx, x - 50, G + 2, 100, 9);
        for (let k = 0; k < 3; k++) {
          const px = x - 140 + k * 56;
          A.box3d(ctx, px, y, 56, 150, '#9fb3c2', C.ol, 2.5, k === 2 ? 14 : 0);
          A.rect(ctx, px + 4, y + 6, 48, 138, null, '#7f93a2', 1.5);
          A.rect(ctx, px + 10, y + 16, 36, 24, '#1e2f3d', C.ol, 1.5);                     // display
          A.text(ctx, (k + 1) * 37 + 'A', px + 28, y + 28, { size: 9, color: '#6ee7a5', weight: '700' });
          const lamp = (lx, col, on) => { if (on) { ctx.globalAlpha = 0.35; A.circle(ctx, lx, y + 56, 9, col); ctx.globalAlpha = 1; } A.circle(ctx, lx, y + 56, 5, col, C.ol, 1.5); };
          lamp(px + 18, k === 1 ? C.red : C.green, true);
          lamp(px + 36, C.amber, Math.floor(t * 2 + k) % 2 === 0);
          A.rect(ctx, px + 40, y + 80, 8, 26, '#555', C.ol, 1);                             // handle
          for (let j = 0; j < 4; j++) A.line(ctx, px + 10, y + 118 + j * 6, px + 30, y + 118 + j * 6, '#7f93a2', 2);
        }
        A.text(ctx, 'MCC-2 · P-204', x - 56, y - 12, { size: 12, color: C.ol, stroke: '#fff', strokeW: 3 });
        break;
      }
      case 'pump': {
        // electric motor + centrifugal pump on a skid, with flanged suction/discharge piping
        A.shadow(ctx, x + 40, G + 2, 70, 7);
        A.box3d(ctx, x - 20, G - 20, 120, 20, '#7d93a3', C.ol, 2, 12);
        A.rrect(ctx, x - 12, G - 66, 56, 46, 10, '#2a64a8', C.ol, 2.5);
        for (let k = 0; k < 5; k++) A.line(ctx, x - 6, G - 60 + k * 8, x + 38, G - 60 + k * 8, '#1d4c85', 2);   // cooling fins
        A.rrect(ctx, x - 20, G - 60, 10, 34, 4, '#1d4c85', C.ol, 2);                                         // fan cowl
        A.box3d(ctx, x - 2, G - 76, 22, 10, '#3f78a8', C.ol, 1.5, 6);                                        // terminal box
        A.rect(ctx, x + 44, G - 50, 14, 14, '#c3ccd2', C.ol, 1.5);                                          // coupling guard
        A.circle(ctx, x + 72, G - 42, 24, '#e04a3a', C.ol, 2.5);                                             // volute
        A.circle(ctx, x + 72, G - 42, 9, '#c23a2c', C.ol, 1.5);
        A.rect(ctx, x + 92, G - 52, 26, 18, '#b8c6cf', C.ol, 2);                                             // suction
        A.rect(ctx, x + 116, G - 58, 6, 30, '#8aa0b0', C.ol, 1.5);
        A.rect(ctx, x + 64, G - 112, 14, 48, '#b8c6cf', C.ol, 2);                                            // discharge
        A.rect(ctx, x + 60, G - 72, 22, 6, '#8aa0b0', C.ol, 1.5); A.rect(ctx, x + 60, G - 116, 22, 6, '#8aa0b0', C.ol, 1.5);
        for (const by of [G - 69, G - 113]) for (let k = 0; k < 3; k++) A.circle(ctx, x + 64 + k * 7, by, 1.3, '#3b4a57');
        A.rrect(ctx, x + 2, G - 48, 30, 12, 2, '#e8eef2', C.ol, 1);
        A.text(ctx, 'P-101', x + 17, G - 42, { size: 9, color: C.ol });
        if (d.fire && ctxState && ctxState.fireActive) A.drawFire(ctx, x + 60, G - 60, t, ctxState.fireScale || 1);
        break;
      }
      case 'fence': {
        A.rect(ctx, x, G - 110, d.w, 110, null);
        ctx.save(); ctx.beginPath(); ctx.rect(x, G - 110, d.w, 110); ctx.clip();
        for (let k = -110; k < d.w; k += 14) {
          A.line(ctx, x + k, G, x + k + 110, G - 110, 'rgba(90,110,125,0.7)', 1.5);
          A.line(ctx, x + k + 110, G, x + k, G - 110, 'rgba(90,110,125,0.7)', 1.5);
        }
        ctx.restore();
        A.rect(ctx, x - 4, G - 116, 8, 116, '#7d93a3', C.ol, 2);
        A.rect(ctx, x + d.w - 4, G - 116, 8, 116, '#7d93a3', C.ol, 2);
        A.line(ctx, x, G - 110, x + d.w, G - 110, '#7d93a3', 4);
        break;
      }
      case 'alarmPost': {
        A.rect(ctx, x, G - 200, 8, 200, '#d9e3ea', C.ol, 2);
        const on = ctxState && ctxState.alarm && Math.floor(t * 6) % 2 === 0;
        A.rrect(ctx, x - 10, G - 222, 28, 24, 8, on ? '#ff5a3c' : '#b33a2a', C.ol, 2);
        if (on) { A.circle(ctx, x + 4, G - 210, 34, 'rgba(255,90,60,0.25)'); }
        break;
      }
      case 'compressorHouse': {
        const y = G - 230;
        A.shadow(ctx, x + 200, G + 2, 215, 9);
        A.box3d(ctx, x, y, 400, 230, '#d6dfe5', C.ol, 2.5, 26);
        // pitched roof with its receding side
        A.poly(ctx, [x + 400, y, x + 412, y, x + 438, y - 17, x + 226, y - 67, x + 200, y - 50]); A.fillStroke(ctx, A.tone('#2c5a80', -0.3), C.ol, 2.5);
        A.poly(ctx, [x - 12, y, x + 200, y - 50, x + 412, y]); A.fillStroke(ctx, '#2c5a80', C.ol, 2.5);
        for (let k = 1; k < 6; k++) A.line(ctx, x - 12 + k * 70, y - (k <= 3 ? k * 70 : (6 - k) * 70) * 50 / 212, x - 12 + k * 70, y, A.tone('#2c5a80', -0.2), 1.5);
        // open bay showing the compressors
        A.rect(ctx, x + 30, y + 50, 340, 180, '#8ea3b2', C.ol, 2);
        A.rect(ctx, x + 30, y + 50, 340, 14, '#f2b705', C.ol, 1.5);                                             // roller-door head
        A.stripes(ctx, x + 32, y + 52, 336, 10, C.yellow, '#222', 10);
        for (let k = 0; k < 2; k++) {
          const cx = x + 50 + k * 170;
          A.box3d(ctx, cx + 10, G - 20, 120, 20, '#7d93a3', C.ol, 2, 10);
          A.rrect(ctx, cx, G - 92, 140, 72, 16, '#2a64a8', C.ol, 2.5);
          for (let j = 0; j < 4; j++) A.line(ctx, cx + 30, G - 80 + j * 14, cx + 110, G - 80 + j * 14, '#1d4c85', 2);
          A.circle(ctx, cx + 18, G - 56, 12, '#c3ccd2', C.ol, 2);
          A.rect(ctx, cx + 50, G - 134, 20, 42, '#b8c6cf', C.ol, 2);
          A.rect(ctx, cx + 46, G - 138, 28, 6, '#8aa0b0', C.ol, 1.5);
          A.circle(ctx, cx + 120, G - 106, 9, '#fff', C.ol, 1.5);                                                // pressure gauge
          A.line(ctx, cx + 120, G - 106, cx + 120 + Math.cos(t * 3 + k) * 6, G - 106 + Math.sin(t * 3 + k) * 6 - 2, C.red, 1.5);
          A.line(ctx, cx + 120, G - 97, cx + 120, G - 92, '#8aa0b0', 3);
        }
        // wall louvres
        for (let k = 0; k < 6; k++) A.line(ctx, x + 300, y + 14 + k * 5, x + 360, y + 14 + k * 5, '#9aa8b2', 2);
        A.rect(ctx, x + 130, y + 12, 140, 26, '#fff', C.ol, 2);
        A.text(ctx, 'COMPRESSOR HOUSE K-1', x + 200, y + 25, { size: 11, color: C.ol });
        break;
      }
      case 'tankBig': {
        const y = G - 230;
        A.rect(ctx, x - 60, y, 300, 230, '#f2f6f9', C.ol, 2.5);
        A.rect(ctx, x + 160, y, 80, 230, 'rgba(140,170,190,0.3)');
        A.poly(ctx, [x - 66, y, x + 90, y - 34, x + 246, y]); A.fillStroke(ctx, '#e0e9ef', C.ol, 2.5);
        A.rect(ctx, x - 60, y + 30, 300, 20, '#2e6ea6');
        A.text(ctx, 'TK-301 SOLVENT', x + 90, y + 41, { size: 12, color: '#fff' });
        A.line(ctx, x - 50, G - 100, x + 150, y + 4, C.yellowDeep, 4);
        break;
      }
      case 'drum': {
        A.ellipse(ctx, x + 34, G - 2, 46, 7, '#3a3f44');
        for (const [dx, col] of [[40, '#e2412f'], [0, '#2a64a8']]) {
          A.rect(ctx, x + dx, G - 54, 36, 54, col, C.ol, 2.5);
          A.rect(ctx, x + dx, G - 40, 36, 4, A.tone(col, -0.3)); A.rect(ctx, x + dx, G - 20, 36, 4, A.tone(col, -0.3));
          A.ellipse(ctx, x + dx + 18, G - 54, 18, 5, A.tone(col, 0.3), C.ol, 2);          // lid
          A.circle(ctx, x + dx + 26, G - 55, 2.2, '#c3ccd2', C.ol, 1);                      // bung
        }
        A.warnTriangle(ctx, x + 18, G - 30, 6, C.orange);
        break;
      }
      case 'controlRoom': {
        const y = G - 190;
        A.shadow(ctx, x + 150, G + 2, 165, 9);
        A.box3d(ctx, x, y, 300, 190, '#2c5a80', C.ol, 2.5, 26);
        A.box3d(ctx, x - 8, y - 14, 316, 16, '#e8eef2', C.ol, 2.5, 28);
        // roof kit: AC units, antenna mast with a blinking light
        A.box3d(ctx, x + 40, y - 34, 50, 20, '#c3ccd2', C.ol, 1.5, 12);
        A.box3d(ctx, x + 110, y - 34, 50, 20, '#c3ccd2', C.ol, 1.5, 12);
        A.line(ctx, x + 250, y - 14, x + 250, y - 80, '#5f7889', 3);
        A.circle(ctx, x + 250, y - 82, 4, Math.floor(t * 2) % 2 ? '#ff5a3c' : '#7a2a20', C.ol, 1);
        // lit windows with operators' screens
        for (let k = 0; k < 5; k++) {
          const wx = x + 18 + k * 56;
          A.rect(ctx, wx, y + 30, 40, 34, '#a9e1ff', C.ol, 1.5);
          A.rect(ctx, wx + 6, y + 46, 12, 10, '#1e2f3d'); A.rect(ctx, wx + 22, y + 46, 12, 10, '#1e2f3d');
          A.rect(ctx, wx + 8, y + 48, 8, 5, k % 2 ? '#6ee7a5' : '#ffd43b');
          A.poly(ctx, [wx + 4, y + 32, wx + 14, y + 32, wx + 6, y + 62, wx + 2, y + 62]); A.fillStroke(ctx, 'rgba(255,255,255,0.45)');
        }
        A.box3d(ctx, x + 62, G - 94, 68, 8, '#e8eef2', C.ol, 1.5, 12);                       // door canopy
        A.rect(ctx, x + 70, G - 80, 52, 80, '#e8eef2', C.ol, 2.5);
        A.rect(ctx, x + 78, G - 72, 36, 26, '#a9e1ff', C.ol, 1.5);
        A.rect(ctx, x + 150, y + 90, 130, 30, C.yellow, C.ol, 2);
        A.text(ctx, 'CONTROL ROOM', x + 215, y + 105, { size: 13, color: C.ol });
        break;
      }
    }
  };

  A.drawFire = function (ctx, x, y, t, s) {
    for (let k = 0; k < 3; k++) {
      const f = 1 + Math.sin(t * 12 + k * 2) * 0.15;
      const ox = (k - 1) * 14 * s;
      ctx.beginPath();
      ctx.moveTo(x + ox - 16 * s, y);
      ctx.quadraticCurveTo(x + ox - 14 * s, y - 40 * s * f, x + ox + Math.sin(t * 7 + k) * 6, y - 70 * s * f);
      ctx.quadraticCurveTo(x + ox + 16 * s, y - 36 * s * f, x + ox + 16 * s, y);
      ctx.closePath();
      A.fillStroke(ctx, '#ff7a1a', '#d94b10', 2);
      ctx.beginPath();
      ctx.moveTo(x + ox - 8 * s, y);
      ctx.quadraticCurveTo(x + ox - 6 * s, y - 24 * s * f, x + ox, y - 40 * s * f);
      ctx.quadraticCurveTo(x + ox + 8 * s, y - 22 * s * f, x + ox + 8 * s, y);
      ctx.closePath(); A.fillStroke(ctx, '#ffd84a');
    }
    // smoke puffs (opaque light grey, drawn crisp)
    for (let k = 0; k < 3; k++) {
      const p = ((t * 0.5 + k / 3) % 1);
      A.circle(ctx, x + Math.sin(p * 6 + k) * 10, y - 80 * s - p * 90, (10 + p * 18) * s, 'rgba(120,130,140,' + (0.55 * (1 - p)) + ')');
    }
  };
})(window.HSE);
