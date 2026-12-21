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

  A.poly = function (ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
  };
  A.fillStroke = function (ctx, fill, stroke, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  };
  A.rect = function (ctx, x, y, w, h, fill, stroke, lw) {
    ctx.beginPath(); ctx.rect(x, y, w, h); A.fillStroke(ctx, fill, stroke, lw);
  };
  A.rrect = function (ctx, x, y, w, h, r, fill, stroke, lw) {
    H.util.roundRect(ctx, x, y, w, h, r); A.fillStroke(ctx, fill, stroke, lw);
  };
  A.circle = function (ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); A.fillStroke(ctx, fill, stroke, lw);
  };
  A.ellipse = function (ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); A.fillStroke(ctx, fill, stroke, lw);
  };
  A.line = function (ctx, x1, y1, x2, y2, color, lw) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 2; ctx.stroke();
  };
  A.shadow = function (ctx, x, y, rx, ry) {
    A.ellipse(ctx, x, y, rx, ry || rx * 0.18, 'rgba(20,40,60,0.22)');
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
    ctx.font = (opts.weight || '800') + ' ' + (opts.size || 14) + 'px system-ui, "Segoe UI", sans-serif';
    ctx.textAlign = opts.align || 'center';
    ctx.textBaseline = opts.base || 'middle';
    if (opts.stroke) { ctx.lineWidth = opts.strokeW || 4; ctx.strokeStyle = opts.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = opts.color || '#fff';
    ctx.fillText(str, x, y);
  };
  // Label pill above objects (hazard = amber, task = green, done = green check).
  A.pill = function (ctx, str, x, y, bg, fg, border) {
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
