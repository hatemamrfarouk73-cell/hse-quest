// HSE Quest — visual effects: particles (dust, sparks, embers, smoke, steam, confetti, rings, stars),
// camera shake and canvas title cards. All shapes are crisp (no blur filters, no screen darkening).
(function (H) {
  'use strict';
  const A = H.art, C = A.C;
  const CONFETTI = ['#ffd43b', '#2fbf71', '#2a64a8', '#e2412f', '#f28a1e', '#6ee7a5', '#ffffff'];
  const MAX = 700;

  H.FX = class FX {
    constructor() {
      this.parts = [];
      this.shakeT = 0; this.shakeAmp = 0; this.shakeDur = 1;
      this.card = null;
    }
    // ---------- emitters ----------
    add(p) {
      if (this.parts.length >= MAX) this.parts.shift();
      p.t = 0; p.rot = p.rot || 0; p.vr = p.vr || 0;
      this.parts.push(p);
      return p;
    }
    dust(x, y, n, dir, strength) {
      strength = strength || 1;
      for (let i = 0; i < n; i++) {
        this.add({ k: 'dust', x: x + (Math.random() - 0.5) * 20, y: y - 2,
          vx: (dir || (Math.random() - 0.5) * 2) * (30 + Math.random() * 70) * strength, vy: -20 - Math.random() * 50 * strength,
          r: 4 + Math.random() * 5 * strength, life: 0.45 + Math.random() * 0.35, g: 40 });
      }
    }
    sparks(x, y, n, color) {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, s = 160 + Math.random() * 260;
        this.add({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.35, g: 900, c: color || '#ffe066' });
      }
    }
    embers(x, y, n) {
      for (let i = 0; i < n; i++) {
        this.add({ k: 'ember', x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90,
          life: 0.8 + Math.random() * 0.9, g: -10, r: 2 + Math.random() * 2.5, ph: Math.random() * 6 });
      }
    }
    smoke(x, y, n, dark) {
      for (let i = 0; i < n; i++) {
        this.add({ k: 'smoke', x: x + (Math.random() - 0.5) * 30, y, vx: 14 + Math.random() * 18, vy: -40 - Math.random() * 30,
          r: 10 + Math.random() * 8, grow: 22, life: 1.6 + Math.random() * 1.0, g: 0, dark: !!dark });
      }
    }
    puff(x, y, n, color) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 90;
        this.add({ k: 'dust', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: 5 + Math.random() * 6, life: 0.5 + Math.random() * 0.3, g: 0, c: color });
      }
    }
    confetti(x0, x1, y, n) {
      for (let i = 0; i < n; i++) {
        this.add({ k: 'confetti', x: x0 + Math.random() * (x1 - x0), y: y - Math.random() * 120, vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 380,
          life: 2.6 + Math.random() * 1.4, g: 520, drag: 1.6, c: CONFETTI[i % CONFETTI.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
          w: 6 + Math.random() * 6, h: 4 + Math.random() * 4 });
      }
    }
    ring(x, y, color, maxR) { this.add({ k: 'ring', x, y, vx: 0, vy: 0, life: 0.45, g: 0, c: color || '#ffd43b', R: maxR || 46 }); }
    stars(x, y, n, color) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 150;
        this.add({ k: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.55 + Math.random() * 0.3, g: 260, c: color || '#ffd43b',
          r: 4 + Math.random() * 4, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 10 });
      }
    }
    shake(amp, dur) {
      if (amp >= this.shakeAmp * (this.shakeT / this.shakeDur)) { this.shakeAmp = amp; this.shakeDur = dur || 0.35; this.shakeT = this.shakeDur; }
    }
    title(title, sub, opts) { this.card = Object.assign({ title, sub, t: 0, dur: 2.6, color: C.yellow }, opts || {}); }

    // ---------- simulation ----------
    update(dt) {
      for (const p of this.parts) {
        p.t += dt;
        if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; if (p.vy > 0) p.vy *= Math.max(0, 1 - p.drag * 0.6 * dt); }
        p.vy += (p.g || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.k === 'dust') { p.vx *= Math.max(0, 1 - 3 * dt); }
      }
      this.parts = this.parts.filter((p) => p.t < p.life);
      if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
      if (this.card) { this.card.t += dt; if (this.card.t > this.card.dur) this.card = null; }
    }
    offset(t) {
      if (this.shakeT <= 0) return { x: 0, y: 0 };
      const a = this.shakeAmp * (this.shakeT / this.shakeDur);
      return { x: Math.sin(t * 91) * a, y: Math.cos(t * 77) * a * 0.6 };
    }

    // ---------- drawing (world space) ----------
    draw(ctx, cam, VW) {
      const x0 = cam.x - 80, x1 = cam.x + VW + 80;
      for (const p of this.parts) {
        if (p.x < x0 || p.x > x1) continue;
        const f = p.t / p.life, a = 1 - f;
        switch (p.k) {
          case 'dust':
            ctx.globalAlpha = 0.55 * a;
            A.circle(ctx, p.x, p.y, p.r * (1 + f * 0.9), p.c || '#d8cbb4', 'rgba(140,120,95,0.55)', 1.2);
            break;
          case 'smoke':
            ctx.globalAlpha = 0.6 * a;
            A.circle(ctx, p.x, p.y, p.r + p.grow * f, p.dark ? '#6f7b86' : '#e9eef2', p.dark ? '#56626c' : '#c3cfd8', 1.5);
            break;
          case 'spark':
            ctx.globalAlpha = a;
            A.line(ctx, p.x, p.y, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.c, 2.5);
            break;
          case 'ember': {
            ctx.globalAlpha = a;
            const fl = 0.6 + 0.4 * Math.sin(p.t * 20 + p.ph);
            A.circle(ctx, p.x + Math.sin(p.t * 5 + p.ph) * 6, p.y, p.r * fl + 0.6, f < 0.4 ? '#ffe37a' : '#ff8a1e');
            break;
          }
          case 'confetti':
            ctx.globalAlpha = Math.min(1, a * 2.5);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) + 0.15);
            ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
            break;
          case 'ring':
            ctx.globalAlpha = a;
            ctx.beginPath(); ctx.arc(p.x, p.y, 8 + p.R * Math.sqrt(f), 0, Math.PI * 2);
            ctx.strokeStyle = p.c; ctx.lineWidth = 4 * a + 1; ctx.stroke();
            break;
          case 'star': {
            ctx.globalAlpha = a;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            const r = p.r * (1 - f * 0.4);
            ctx.beginPath();
            for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.38 : r; const an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
            ctx.closePath(); A.fillStroke(ctx, p.c, '#fff', 1);
            ctx.restore();
            break;
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // ---------- title card (screen space) ----------
    drawCard(ctx, VW, VH) {
      const c = this.card;
      if (!c) return;
      const t = c.t, d = c.dur;
      const ease = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
      const inP = ease(t / 0.45), outP = ease((t - (d - 0.45)) / 0.45);
      const slide = (1 - inP) * -VW + outP * VW;
      const y = VH * 0.36, h = c.sub ? 112 : 84;
      ctx.save();
      ctx.translate(slide, 0);
      A.stripes(ctx, 0, y - 10, VW, 10, C.yellow, '#1b2a38', 14);
      A.stripes(ctx, 0, y + h, VW, 10, C.yellow, '#1b2a38', 14);
      ctx.fillStyle = 'rgba(16,40,61,0.92)'; ctx.fillRect(0, y, VW, h);
      A.text(ctx, c.title, VW / 2, y + (c.sub ? 46 : 52), { size: 44, color: c.color, stroke: '#0b1c2b', strokeW: 6, weight: '900' });
      if (c.sub) A.text(ctx, c.sub, VW / 2, y + 88, { size: 22, color: '#ffffff', weight: '700' });
      ctx.restore();
    }
  };
})(window.HSE);
