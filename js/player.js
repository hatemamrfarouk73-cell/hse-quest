// HSE Quest — player controller + platform physics (delta-time, AABB, one-way and moving platforms).
(function (H) {
  'use strict';
  const CFG = H.CFG;

  H.Player = class Player {
    constructor(x) {
      this.w = CFG.PLAYER_W; this.h = CFG.PLAYER_H;
      this.reset(x);
      this.walk = 0; this.facing = 1; this.blinkT = 2;
      this.sqx = 1; this.sqy = 1; this.shadowY = CFG.GROUND;
    }
    reset(x, y) {
      this.x = x - this.w / 2;
      this.y = (y === undefined ? CFG.GROUND : y) - this.h;
      this.vx = 0; this.vy = 0;
      this.onGround = true; this.standing = null;
      this.coyote = 0; this.jumpBuf = 0; this.invuln = 0; this.stun = 0;
    }
    // Knock-back after a near miss: pushed away from the source, short loss of control.
    knock(dir) {
      this.vx = (dir || -this.facing) * 320; this.vy = -420;
      this.onGround = false; this.standing = null;
      this.stun = 0.35; this.invuln = 1.4;
    }
    get cx() { return this.x + this.w / 2; }
    get bottom() { return this.y + this.h; }
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

    update(dt, world, input, frozen) {
      this.stun = Math.max(0, this.stun - dt);
      if (this.stun > 0) frozen = true;
      const left = !frozen && input.isDown('left'), right = !frozen && input.isDown('right');
      const sprint = input.isDown('sprint');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      const maxV = sprint ? CFG.SPRINT : CFG.MOVE;
      const accel = this.onGround ? CFG.ACCEL_GROUND : CFG.ACCEL_AIR;
      const target = dir * maxV;
      if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
      else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);
      if (dir) this.facing = dir;

      // jump buffering + coyote time
      if (!frozen && input.wasPressed('jump')) this.jumpBuf = CFG.JUMP_BUFFER;
      else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
      this.coyote = this.onGround ? CFG.COYOTE : Math.max(0, this.coyote - dt);
      let jumped = false;
      if (this.jumpBuf > 0 && this.coyote > 0) {
        this.vy = -CFG.JUMP_V; this.jumpBuf = 0; this.coyote = 0;
        this.onGround = false; this.standing = null; jumped = true;
        this.sqx = 0.82; this.sqy = 1.2;
      }
      // variable jump height
      if (this.vy < 0 && !input.isDown('jump')) this.vy += CFG.GRAVITY * 1.4 * dt;
      this.vy = Math.min(this.vy + CFG.GRAVITY * dt, 1500);

      // ride moving platforms
      if (this.standing && this.standing.isMover) {
        this.x += this.standing.dx;
        this.y = this.standing.y - this.h;
      }

      const solids = world.solids();
      // ---- X axis ----
      this.x += this.vx * dt;
      for (const s of solids) {
        if (H.util.overlap(this, s)) {
          if (this.vx > 0 || (this.vx === 0 && this.cx < s.x + s.w / 2)) this.x = s.x - this.w;
          else this.x = s.x + s.w;
          this.vx = 0;
        }
      }
      // ---- Y axis ----
      const prevBottom = this.bottom, prevTop = this.y, fallV = this.vy;
      this.y += this.vy * dt;
      const wasGround = this.onGround;
      this.onGround = false; this.standing = null;
      for (const s of solids) {
        if (!H.util.overlap(this, s)) continue;
        if (this.vy >= 0 && prevBottom <= s.y + 1) {
          this.y = s.y - this.h; this.vy = 0; this.onGround = true; this.standing = s;
        } else if (this.vy < 0 && prevTop >= s.y + s.h - 1) {
          this.y = s.y + s.h; this.vy = 0;
        } else {
          // embedded (e.g. a gate closed on us): push out horizontally
          if (this.cx < s.x + s.w / 2) this.x = s.x - this.w; else this.x = s.x + s.w;
        }
      }
      if (this.vy >= 0) {
        for (const p of world.oneways()) {
          const top = p.y, prevTopP = p.isMover ? p.prevY : p.y;
          if (this.x + this.w <= p.x + 2 || this.x >= p.x + p.w - 2) continue;
          if (prevBottom <= Math.max(prevTopP, top) + 2 && this.bottom >= top) {
            this.y = top - this.h; this.vy = 0; this.onGround = true; this.standing = p;
          }
        }
      }
      const landed = !wasGround && this.onGround;
      this.landT = Math.max(0, (this.landT || 0) - dt);
      if (landed) {
        this.landT = 0.12;
        const k = Math.min(1, fallV / 1100);
        this.sqx = 1 + 0.28 * k; this.sqy = 1 - 0.26 * k;
      }
      // squash & stretch eases back to 1
      const ease = Math.min(1, dt * 12);
      this.sqx += (1 - this.sqx) * ease; this.sqy += (1 - this.sqy) * ease;
      // ground below (for the drop shadow while airborne)
      if (this.onGround) this.shadowY = this.bottom;
      else {
        let gy = 2000;
        for (const s of solids.concat(world.oneways())) {
          if (this.x + this.w > s.x && this.x < s.x + s.w && s.y >= this.bottom - 2 && s.y < gy) gy = s.y;
        }
        this.shadowY = gy;
      }
      // animation
      if (this.onGround) this.walk += Math.abs(this.vx) * dt * 0.055;
      this.invuln = Math.max(0, this.invuln - dt);
      this.happyT = Math.max(0, (this.happyT || 0) - dt);
      this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 2.5;
      return { jumped, landed, impact: landed ? fallV : 0 };
    }

    draw(ctx, ppe, time) {
      const hurt = this.invuln > 0 && Math.floor(time * 12) % 2 === 0;
      if (!this.onGround && this.shadowY < 1500) {
        const hgt = this.shadowY - this.bottom, k = Math.max(0.25, 1 - hgt / 320);
        H.art.shadow(ctx, this.cx, this.shadowY + 1, 20 * k, 4 * k);
      }
      ctx.save();
      ctx.translate(this.cx, this.bottom); ctx.scale(this.sqx, this.sqy); ctx.translate(-this.cx, -this.bottom);
      H.art.drawPlayer(ctx, this.cx, this.bottom, {
        facing: this.facing, walk: this.walk, air: !this.onGround, vy: this.vy, land: this.landT,
        speed: Math.abs(this.vx), ppe, time, blink: this.blinkT < 0, hurt, work: this.working,
        mood: this.stun > 0 || this.invuln > 0.6 ? 'scared' : this.happyT > 0 ? 'happy' : ''
      });
      ctx.restore();
    }
  };

  H.Camera = class Camera {
    constructor() { this.x = 0; this.look = 0; }
    follow(player, worldW, dt, snap) {
      const VW = CFG.VIEW_W;
      this.look = H.util.lerp(this.look, player.facing * 130, Math.min(1, dt * 2.5));
      const target = H.util.clamp(player.cx + this.look - VW * 0.45, 0, worldW - VW);
      this.x = snap ? target : H.util.lerp(this.x, target, Math.min(1, dt * 6));
      this.x = H.util.clamp(this.x, 0, worldW - VW);
    }
  };
})(window.HSE);
