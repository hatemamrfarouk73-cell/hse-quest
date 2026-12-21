// HSE Quest — moving hazards ("dynamics"): rolling drums, dropped objects and a patrolling forklift.
// Touching one is a NEAR MISS (knock-back, small rating penalty), not a full incident.
// A dynamic linked to a hazard (linked: 'h_id') stops once that hazard is reported and controlled —
// e.g. reporting the scaffold hazard (toe boards, exclusion zone) stops tools falling from it.
(function (H) {
  'use strict';
  const G = H.CFG.GROUND;

  const INFO = {
    drums: {
      cause: 'Near miss — a loose drum rolled into you.',
      lesson: 'Drums must be stored upright, chocked or racked. Report poor housekeeping so it is secured.'
    },
    drop: {
      cause: 'Near miss — a dropped tool fell from above.',
      lesson: 'Watch for falling-object warnings. Toe boards, tool lanyards and exclusion zones stop dropped objects.'
    },
    forklift: {
      cause: 'Near miss — you stepped into the forklift’s path.',
      lesson: 'Keep pedestrians and vehicles apart. Wait for the forklift to pass and make eye contact with the driver.'
    }
  };
  H.DYN_INFO = INFO;

  class Dyn {
    constructor(d, i) {
      Object.assign(this, d);
      this.idx = i;
      this.items = [];        // drums / dropped tools in flight
      this.clock = d.offset || 0;
      this.active = true;
      if (d.type === 'forklift') {
        this.fx = d.x0; this.dir = 1; this.wait = 0; this.w = 132; this.h = 104; this.beep = 0;
      }
    }
    update(dt, world, fx) {
      const linked = this.linked && world.hazards.find((h) => h.id === this.linked);
      this.active = !(linked && linked.controlled);
      if (this.type === 'drums') this.updDrums(dt, world, fx);
      else if (this.type === 'drop') this.updDrop(dt, world, fx);
      else this.updFork(dt);
    }
    updDrums(dt, world, fx) {
      if (this.active) {
        this.clock += dt;
        if (this.clock >= this.every) {
          this.clock -= this.every;
          this.items.push({ x: this.x, y: G - 20, r: 20, rot: 0, vx: this.speed * this.dir, vy: 0, life: 0 });
        }
      }
      const end = this.x + this.dir * this.travel;
      for (const d of this.items) {
        d.life += dt;
        d.x += d.vx * dt; d.rot += (d.vx / d.r) * dt;
        const past = this.dir < 0 ? d.x < end : d.x > end;
        if (past) d.gone = true;
        if (fx && Math.random() < dt * 6) fx.dust(d.x - this.dir * 10, G, 1, -this.dir, 0.5);
      }
      this.items = this.items.filter((d) => !d.gone);
    }
    updDrop(dt, world, fx) {
      if (this.active) {
        this.clock += dt;
        if (this.clock >= this.every) {
          this.clock -= this.every;
          this.items.push({ x: this.x + (Math.random() - 0.5) * 30, y: this.topY, vy: 0, warn: this.warn, rot: 0, state: 'warn', t: 0, kind: Math.random() < 0.5 ? 'wrench' : 'bolt' });
        }
      }
      for (const o of this.items) {
        o.t += dt;
        if (o.state === 'warn') { if (o.t >= o.warn) { o.state = 'fall'; o.t = 0; } }
        else if (o.state === 'fall') {
          o.vy += 2000 * dt; o.y += o.vy * dt; o.rot += dt * 9;
          if (o.y >= G - 8) {
            o.y = G - 8; o.state = 'land'; o.t = 0;
            if (fx) { fx.sparks(o.x, G - 4, 10, '#ffe066'); fx.dust(o.x, G, 5, 0, 0.8); }
            if (world.onClang) world.onClang(o.x);
          }
        } else if (o.state === 'land' && o.t > 1.2) o.gone = true;
      }
      this.items = this.items.filter((o) => !o.gone);
    }
    updFork(dt) {
      if (this.wait > 0) { this.wait -= dt; return; }
      this.fx += this.dir * this.speed * dt;
      this.beep += dt;
      if (this.fx >= this.x1) { this.fx = this.x1; this.dir = -1; this.wait = this.pause; }
      else if (this.fx <= this.x0) { this.fx = this.x0; this.dir = 1; this.wait = this.pause; }
    }
    // Hit boxes that cause a near miss.
    hits() {
      if (this.type === 'drums') return this.items.map((d) => ({ x: d.x - d.r + 4, y: d.y - d.r + 4, w: d.r * 2 - 8, h: d.r * 2 - 4, dir: Math.sign(d.vx) }));
      if (this.type === 'drop') return this.items.filter((o) => o.state === 'fall').map((o) => ({ x: o.x - 14, y: o.y - 18, w: 28, h: 26, dir: 0 }));
      return [{ x: this.fx + 8, y: G - this.h + 10, w: this.w - 16, h: this.h - 10, dir: this.dir }];
    }
    snapshot() { return { clock: this.clock }; }
  }

  H.Dynamics = class Dynamics {
    constructor(level) { this.list = (level.dynamics || []).map((d, i) => new Dyn(d, i)); }
    update(dt, world, fx) { for (const d of this.list) d.update(dt, world, fx); }
    // Returns {dyn, box} for the first moving hazard overlapping rect r, else null.
    hit(r) {
      for (const d of this.list) for (const b of d.hits()) if (H.util.overlap(r, b)) return { dyn: d, box: b };
      return null;
    }
    draw(ctx, t, vis) {
      for (const d of this.list) {
        if (d.type === 'drums') {
          if (vis(Math.min(d.x, d.x + d.dir * d.travel) - 80, d.travel + 160)) {
            H.art.drawDrumStack(ctx, d, t);
            for (const it of d.items) H.art.drawDrum(ctx, it.x, it.y, it.r, it.rot);
          }
        } else if (d.type === 'drop') {
          if (vis(d.x - 120, 240)) {
            H.art.drawDropSource(ctx, d, t);
            for (const o of d.items) H.art.drawDropped(ctx, o, t);
          }
        } else if (vis(d.fx - 60, d.w + 120)) H.art.drawForklift(ctx, d, t);
      }
    }
  };
})(window.HSE);
