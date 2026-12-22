// HSE Quest — shared drawing helpers and palette.
// PLACEHOLDER ART: every visual is code-drawn vector art. To swap in approved artwork,
// replace the matching draw function (each one draws a single named asset).
(function (H) {
  'use strict';
  const A = H.art = H.art || {};

  A.C = {
    ol: '#16304a',            // outline navy
    navy: '#10283d', blue: '#2a64a8', blueDark: '#1d4c85',
    yellow: '#ffd43b', yellowDeep: '#f2b705', orange: '#f28a1e',
    red: '#e2412f', amber: '#ffb020', green: '#2fbf71', greenLight: '#6ee7a5',
    steel: '#8aa0b0', steelDark: '#5f7889', steelLight: '#c3d1da',
    white: '#f8fbfd', skin: '#f1c29b', skinShade: '#d99f78'
  };

  // ---------- 2.5D lighting ----------
  // Every solid-colour rect / circle / polygon is filled with a light-to-shadow gradient (sun from the
  // upper left): tall shapes shade like vertical cylinders, wide ones like horizontal pipes/slabs,
  // circles like spheres. Gradients are built once per colour in a unit square and stretched to each
  // shape's box, so this costs almost nothing per frame. Crisp edges: no blur, no screen darkening.
  A.lit = true;
  const LIGHTS = {
    morning: { id: 'm', hi: [255, 255, 255], lo: [12, 34, 64], k: 1 },
    sunset: { id: 's', hi: [255, 214, 158], lo: [64, 40, 94], k: 1.1 }
  };
  let light = LIGHTS.morning;
  A.setLight = function (name) { light = LIGHTS[name] || LIGHTS.morning; };
  const hexRgb = (h) => {
    h = h.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mix = (a, b, t) => 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
  A.tone = function (hex, amt) { // amt > 0 toward the light colour, < 0 toward the shadow colour
    if (typeof hex !== 'string' || hex[0] !== '#') return hex;
    const c = hexRgb(hex);
    return amt >= 0 ? mix(c, light.hi, amt * light.k) : mix(c, light.lo, -amt * light.k);
  };
  const cache = new Map(), scratch = document.createElement('canvas').getContext('2d');
  function unitGrad(color, mode) {
    const key = light.id + mode + color;
    let g = cache.get(key);
    if (g) return g;
    if (mode === 'r') {
      g = scratch.createRadialGradient(0.36, 0.3, 0.02, 0.5, 0.5, 0.72);
      g.addColorStop(0, A.tone(color, 0.5)); g.addColorStop(0.45, color); g.addColorStop(1, A.tone(color, -0.3));
    } else if (mode === 'v') {
      g = scratch.createLinearGradient(0, 0, 0, 1);
      g.addColorStop(0, A.tone(color, 0.32)); g.addColorStop(0.42, color); g.addColorStop(1, A.tone(color, -0.24));
    } else {
      g = scratch.createLinearGradient(0, 0, 1, 0);
      g.addColorStop(0, A.tone(color, 0.3)); g.addColorStop(0.3, A.tone(color, 0.14)); g.addColorStop(0.68, color); g.addColorStop(1, A.tone(color, -0.26));
    }
    cache.set(key, g);
    return g;
  }
  let polyBox = null;
  A.poly = function (ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    let x0 = pts[0], x1 = pts[0], y0 = pts[1], y1 = pts[1];
    for (let i = 2; i < pts.length; i += 2) {
      ctx.lineTo(pts[i], pts[i + 1]);
      if (pts[i] < x0) x0 = pts[i]; if (pts[i] > x1) x1 = pts[i];
      if (pts[i + 1] < y0) y0 = pts[i + 1]; if (pts[i + 1] > y1) y1 = pts[i + 1];
    }
    ctx.closePath();
    polyBox = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  // box = {x, y, w, h, m} where m is 'h' | 'v' | 'r'; without a box the fill is flat.
  A.fillStroke = function (ctx, fill, stroke, lw, box) {
    if (!box && polyBox) { box = polyBox; box.m = box.w > box.h * 1.6 ? 'v' : 'h'; }
    polyBox = null;
    if (fill) {
      if (A.lit && box && box.w > 5 && box.h > 5 && box.w * box.h > 260 && typeof fill === 'string' && fill[0] === '#') {
        ctx.save();
        ctx.translate(box.x, box.y); ctx.scale(box.w, box.h);
        ctx.fillStyle = unitGrad(fill, box.m); ctx.fill();
        ctx.restore();
      } else { ctx.fillStyle = fill; ctx.fill(); }
    }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  };
  const boxOf = (x, y, w, h) => ({ x, y, w, h, m: w > h * 1.6 ? 'v' : 'h' });
  A.rect = function (ctx, x, y, w, h, fill, stroke, lw) {
    polyBox = null;
    ctx.beginPath(); ctx.rect(x, y, w, h); A.fillStroke(ctx, fill, stroke, lw, boxOf(x, y, w, h));
  };
  A.rrect = function (ctx, x, y, w, h, r, fill, stroke, lw) {
    polyBox = null;
    H.util.roundRect(ctx, x, y, w, h, r); A.fillStroke(ctx, fill, stroke, lw, boxOf(x, y, w, h));
  };
  A.circle = function (ctx, x, y, r, fill, stroke, lw) {
    polyBox = null;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); A.fillStroke(ctx, fill, stroke, lw, { x: x - r, y: y - r, w: 2 * r, h: 2 * r, m: 'r' });
  };
  A.ellipse = function (ctx, x, y, rx, ry, fill, stroke, lw) {
    polyBox = null;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); A.fillStroke(ctx, fill, stroke, lw, { x: x - rx, y: y - ry, w: 2 * rx, h: 2 * ry, m: 'r' });
  };
  // Solid 3D box (oblique projection): front face + lit top face + shaded right side face.
  // The top face recedes up-right from y, so things standing on y stand on its front edge.
  A.DEPTH = { dx: 12, dy: -8 };
  A.box3d = function (ctx, x, y, w, h, color, stroke, lw, d) {
    const dx = d === undefined ? A.DEPTH.dx : d, dy = dx * A.DEPTH.dy / A.DEPTH.dx;
    lw = lw || 2;
    // side face (right, in shadow)
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w + dx, y + h + dy); ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = A.tone(color, -0.32); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    // top face (lit)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w, y); ctx.closePath();
    ctx.fillStyle = A.tone(color, 0.35); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    polyBox = null;
    // front face
    A.rect(ctx, x, y, w, h, color, stroke, lw);
  };
  A.line = function (ctx, x1, y1, x2, y2, color, lw) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.stroke();
  };
  A.shadow = function (ctx, x, y, rx, ry) {
    A.ellipse(ctx, x, y, rx, ry || rx * 0.18, 'rgba(20,40,60,0.22)');
    A.ellipse(ctx, x, y, rx * 0.6, (ry || rx * 0.18) * 0.6, 'rgba(20,40,60,0.16)');
  };
  // Yellow/black (or red/white) diagonal stripes inside a rect.
  A.stripes = function (ctx, x, y, w, h, c1, c2, step) {
    step = step || 14;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = c1; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = c2;
    for (let i = -h; i < w + h; i += step * 2) {
      ctx.beginPath();
      ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + step, y + h);
      ctx.lineTo(x + i + step + h, y); ctx.lineTo(x + i + h, y);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  A.text = function (ctx, str, x, y, opts) {
    opts = opts || {};
    str = H.tr(str);
    ctx.direction = /[\u0600-\u06FF]/.test(str) ? 'rtl' : 'ltr';
    ctx.font = (opts.weight || '800') + ' ' + (opts.size || 14) + 'px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = opts.base || 'middle';
    if (opts.stroke) { ctx.lineWidth = opts.strokeW || 4; ctx.strokeStyle = opts.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = opts.color || '#fff';
    ctx.fillText(str, x, y);
  };
  // Label pill above objects (hazard = amber, task = green, done = green check).
  A.pill = function (ctx, str, x, y, bg, fg, border) {
    str = H.tr(str);
    ctx.font = '800 13px system-ui, "Segoe UI", sans-serif';
    const w = ctx.measureText(str).width + 20;
    A.rrect(ctx, x - w / 2, y - 12, w, 24, 12, bg, border || A.C.ol, 2);
    A.text(ctx, str, x, y + 1, { size: 13, color: fg });
    return w;
  };
  A.warnTriangle = function (ctx, x, y, s, fill) {
    A.poly(ctx, [x, y - s, x + s * 1.1, y + s * 0.85, x - s * 1.1, y + s * 0.85]);
    A.fillStroke(ctx, fill || A.C.amber, A.C.ol, 2);
    A.text(ctx, '!', x, y + s * 0.25, { size: s * 1.2, color: A.C.ol, weight: '900' });
  };
  A.check = function (ctx, x, y, r, t) {
    const pulse = 1 + Math.sin((t || 0) * 5) * 0.06;
    A.circle(ctx, x, y, r * pulse, A.C.green, '#fff', 3);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x - r * 0.1, y + r * 0.38); ctx.lineTo(x + r * 0.5, y - r * 0.35);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineCap = 'butt';
  };
})(window.HSE);
