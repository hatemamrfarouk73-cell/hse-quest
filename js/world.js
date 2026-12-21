// HSE Quest — level runtime: builds solids/platforms/objects from level data and advances them.
(function (H) {
  'use strict';
  const G = H.CFG.GROUND;

  function smooth(p) { return p * p * (3 - 2 * p); }

  class Mover {
    constructor(d) {
      Object.assign(this, d);
      this.x0 = d.x; this.y0 = d.y;
      this.topY = d.axis === 'y' ? Math.min(d.y, d.y + d.dist) : d.y;
      this.cycle = 2 * (d.move + d.wait);
      this.prevX = d.x; this.prevY = d.y; this.dx = 0; this.dy = 0;
      this.h = 12; this.oneway = true; this.isMover = true;
      this.warning = false; this.moving = false;
    }
    update(time) {
      const p = time % this.cycle, w = this.wait, m = this.move;
      let f, warnLeft = Infinity;
      if (p < w) { f = 0; warnLeft = w - p; this.moving = false; }
      else if (p < w + m) { f = smooth((p - w) / m); this.moving = true; }
      else if (p < 2 * w + m) { f = 1; warnLeft = 2 * w + m - p; this.moving = false; }
      else { f = 1 - smooth((p - 2 * w - m) / m); this.moving = true; }
      this.warning = warnLeft < 0.6;
      this.prevX = this.x; this.prevY = this.y;
      if (this.axis === 'y') this.y = this.y0 + this.dist * f;
      else this.x = this.x0 + this.dist * f;
      this.dx = this.x - this.prevX; this.dy = this.y - this.prevY;
    }
  }

  H.World = class World {
    constructor(level, state) {
      this.level = level;
      this.width = level.width;
      this.time = 0;
      this.popups = [];
      this.sparkles = [];

      // Ground segments between gaps.
      const gaps = (level.groundGaps || []).slice().sort((a, b) => a.x0 - b.x0);
      this.gaps = gaps;
      this.groundSegs = [];
      let x = -400;
      for (const g of gaps) { this.groundSegs.push([x, g.x0]); x = g.x1; }
      this.groundSegs.push([x, level.width + 400]);
      this.staticSolids = this.groundSegs.map(([a, b]) => ({ x: a, y: G, w: b - a, h: 400, kind: 'ground' }));
      for (const s of level.solids) this.staticSolids.push(Object.assign({}, s));
      // invisible world bounds
      this.staticSolids.push({ x: -100, y: -1000, w: 100, h: 2000, kind: 'wall' });
      this.staticSolids.push({ x: level.width, y: -1000, w: 100, h: 2000, kind: 'wall' });

      this.catwalks = level.catwalks.map((c) => ({ x: c.x, y: c.y, w: c.w, h: 12, oneway: true, walkway: !!c.walkway }));
      this.movers = level.movers.map((m) => new Mover(m));

      this.hazards = level.hazards.map((h) => {
        const rec = state.hazards[h.id] || {};
        const hz = Object.assign({}, h, { controlled: !!rec.controlled, pending: !!rec.pending });
        // Interaction zone (where "E — REPORT" appears) and incident core.
        const pad = h.blocking ? 230 : 70;
        hz.zone = { x: h.x - pad, y: G - 320, w: h.w + pad * 2, h: 330 };
        if (h.type === 'spill') hz.core = { x: h.x + 6, y: G - 24, w: h.w - 12, h: 26 };
        else if (h.type === 'electrical') hz.core = { x: h.x, y: G - 250, w: h.w, h: 252 };
        else if (h.type === 'suspended_load') hz.core = { x: h.x, y: -200, w: h.w, h: G + 202 };
        else hz.core = null;
        return hz;
      });
      this.tasks = level.tasks.map((t) => Object.assign({}, t, {
        done: !!(state.tasks[t.id] && state.tasks[t.id].done),
        zone: { x: t.x - 80, y: G - 220, w: 160, h: 222 }, reminded: false
      }));
      this.gates = level.gates.map((g) => Object.assign({}, g, { open: state.tasks[g.requires] && state.tasks[g.requires].done ? 1 : 0 }));
      this.checkpoints = level.checkpoints.map((c, i) => ({ x: c.x, i, reached: state.cpsReached.includes(i) }));
      this.ppe = level.ppe.filter((p) => !state.ppe.has(p.id)).map((p) => Object.assign({}, p));
      this.bonuses = level.bonuses.filter((b) => !state.bonuses.includes(b.id)).map((b) => Object.assign({}, b));
      this.vents = (level.vents || []).map((v) => Object.assign({ state: 'off' }, v, {
        core: { x: v.x, y: G - 250, w: v.w, h: 252 }
      }));
      this.finish = Object.assign({}, level.finish, { zone: { x: level.finish.x - 10, y: G - 220, w: 120, h: 222 } });
      const got = new Set(state.tokens || []);
      this.tokensTotal = (level.tokens || []).length;
      this.tokens = (level.tokens || []).map((t, i) => ({ x: t.x, y: t.y, i })).filter((t) => !got.has(t.i));
      // ?calm=1 turns the moving hazards off (used by the scripted regression tests).
      this.dyn = new H.Dynamics(/[?&]calm=1/.test(location.search) ? {} : level);
      this.fx = null; // set by the game (particle effects)
    }

    update(dt) {
      this.time += dt;
      for (const m of this.movers) m.update(this.time);
      this.dyn.update(dt, this, this.fx);
      for (const g of this.gates) {
        if (g.target === 1 && g.open < 1) g.open = Math.min(1, g.open + dt * 0.9);
      }
      for (const v of this.vents) {
        const cyc = v.on + v.off, p = (this.time + v.offset) % cyc;
        v.state = p < v.on ? 'on' : (p > cyc - v.warn ? 'warn' : 'off');
      }
      for (const p of this.popups) p.t += dt;
      this.popups = this.popups.filter((p) => p.t < 1.4);
      for (const s of this.sparkles) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 300 * dt; }
      this.sparkles = this.sparkles.filter((s) => s.t < 0.7);
    }

    // Blocking geometry for collision.
    solids() {
      const out = this.staticSolids.slice();
      for (const g of this.gates) if (g.open < 0.85) out.push({ x: g.x - 2, y: G - 240, w: 34, h: 240, kind: 'gate' });
      for (const b of this.bridges()) out.push(b);
      return out;
    }
    oneways() { return this.catwalks.concat(this.movers); }
    bridges() {
      const out = [];
      for (const hz of this.hazards) {
        if (hz.type === 'excavation' && hz.controlled) out.push({ x: hz.x - 4, y: G, w: hz.w + 8, h: 14, kind: 'bridge' });
      }
      return out;
    }
    openGatesFor(taskId) {
      for (const g of this.gates) if (g.requires === taskId) g.target = 1;
    }
    popup(x, y, text, color) { this.popups.push({ x, y, text, color: color || '#fff', t: 0 }); }
    burst(x, y, color, n) {
      for (let i = 0; i < (n || 12); i++) {
        const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 160;
        this.sparkles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, t: 0, c: color || '#ffd43b' });
      }
    }
    zoneAt(x) {
      const zs = this.level.zones;
      for (let i = 0; i < zs.length; i++) if (x >= zs[i].x0 && x < zs[i].x1) return i;
      return zs.length - 1;
    }
  };
})(window.HSE);
