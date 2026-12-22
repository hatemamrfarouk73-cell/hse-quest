// HSE Quest — main game: state machine, update loop (requestAnimationFrame + delta time), rendering.
(function (H) {
  'use strict';
  const CFG = H.CFG, A = H.art, U = H.util, M = H.Mission, UI = H.ui;
  const G = CFG.GROUND;

  const game = H.game = {
    mode: 'menu', // menu | play | dialog | paused | incident | stopwork | complete
    level: null, world: null, state: null, player: null, cam: new H.Camera(),
    scenery: null, t: 0, zoneIdx: -1, near: null, toastCooldown: {}, incidentT: 0,
    fx: new H.FX(), runDust: 0, beepT: 0,

    init() {
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d');
      H.save.load();
      H.audio.muted = !!H.save.profile.muted;
      H.input.init();
      UI.init();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
      document.addEventListener('contextmenu', (e) => { if (H.isTouch) e.preventDefault(); });
      this.showTitle();
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        this.tick(dt);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      window.addEventListener('gamepadconnected', () => UI.toast('🎮 Gamepad connected — A jump · X interact · RB sprint · Start pause', 'info', 4000));
    },
    resize() {
      const r = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(r.width * dpr));
      this.canvas.width = w;
      this.canvas.height = Math.round(w * CFG.VIEW_H / CFG.VIEW_W);
      this.scale = w / CFG.VIEW_W;
    },

    // ---------------- flow ----------------
    // Title screen: the furthest unlocked level pans slowly behind the logo and menu.
    showTitle() {
      const p = H.save.profile;
      this.loadLevel(Math.min(p.unlocked, H.LEVELS.length - 1), null, true);
      this.mode = 'title'; this.titleT = 10;
      document.body.classList.remove('brief-mode');
      document.body.classList.add('title-mode');
      UI.title((a) => {
        if (a === 'sound') { H.save.profile.muted = H.audio.toggle(); H.save.store(); return; }
        document.body.classList.remove('title-mode');
        if (a.startsWith('level')) this.showMenu(+a.slice(5));
        else this.showMenu();
      });
    },
    showMenu(levelId) {
      document.body.classList.add('brief-mode');
      const p = H.save.profile;
      const cp = p.checkpoint;
      const id = levelId || (cp ? cp.level : Math.min(p.unlocked, H.LEVELS.length - 1));
      this.loadLevel(id, null, true);
      this.mode = 'menu';
      UI.briefing(this.level, { resume: cp && cp.level === id ? { cp: cp.cp } : null }, (v) => {
        if (v === 'title') { this.showTitle(); return; }
        if (v === 'resume') this.loadLevel(id, cp.snapshot);
        else if (v.startsWith('level')) { this.showMenu(+v.slice(5)); return; }
        else { if (v === 'restart') H.save.clearCheckpoint(); this.loadLevel(id, null); }
        document.body.classList.remove('brief-mode');
        this.mode = 'play';
        H.input.clear();
        if (v === 'resume') this.fx.title(H.tf('CHECKPOINT {0}', this.state.cpIndex), this.level.name, { dur: 2 });
        else this.fx.title(this.level.code, this.level.name);
      });
    },
    loadLevel(id, snapshot, preview) {
      const level = H.LEVELS[id];
      this.level = level;
      this.state = snapshot ? M.restore(snapshot) : M.newState(level, H.save.profile);
      this.world = new H.World(level, this.state);
      this.fx = new H.FX();
      this.world.fx = this.fx;
      this.world.onClang = (x) => { if (Math.abs(x - this.player.cx) < 700) H.audio.play('clang'); this.fx.shake(2, 0.15); };
      this.scenery = A.buildScenery(level);
      const cp = level.checkpoints[this.state.cpIndex || 0];
      this.player = new H.Player(cp.x + 40);
      this.cam.follow(this.player, level.width, 0, true);
      this.zoneIdx = -1; this.near = null; this.toastCooldown = {};
      UI.timer(null); UI.banner(null); UI.prompt(null);
      if (!snapshot && !preview) {
        if (level.carryPPE && this.state.carried.length) UI.toast(H.tf('PPE carried over from Level {0}: {1}', id - 1, this.state.carried.map((p) => H.tr(H.PPE[p].name)).join(', ')), 'info', 4500);
      }
      if (snapshot && !preview) UI.toast(H.tf('Resumed from checkpoint {0}', this.state.cpIndex), 'good');
      UI.hud(this.state, this.world, level);
    },
    restartFromCheckpoint() {
      const snap = H.save.profile.checkpoint;
      if (snap && snap.level === this.level.id) this.loadLevel(this.level.id, snap.snapshot);
      else this.loadLevel(this.level.id, null);
      this.mode = 'play';
    },

    // ---------------- main tick ----------------
    tick(dt) {
      this.t += dt;
      const inp = H.input;
      inp.poll();
      const upright = H.isPortraitPhone();
      document.body.classList.toggle('portrait-block', upright);
      if (upright) { this.render(); inp.endFrame(); return; }
      if (inp.wasPressed('mute')) {
        H.save.profile.muted = H.audio.toggle(); H.save.store();
        UI.toast(H.audio.muted ? 'Sound off' : 'Sound on', 'info', 1200);
      }
      if (this.mode === 'play') {
        if (inp.wasPressed('pause')) this.pause();
        else this.update(dt);
      } else if (this.mode === 'incident') {
        this.world.update(dt);
        this.player.update(dt, this.world, inp, true);
        this.incidentT -= dt;
        if (this.incidentT <= 0) this.afterIncident();
      } else if (this.mode === 'menu' || this.mode === 'complete') {
        this.world.update(dt);
      } else if (this.mode === 'title') {
        // smooth back-and-forth pan across the whole level
        this.world.update(dt);
        this.titleT += dt;
        const span = this.world.width - CFG.VIEW_W, per = span / 55;
        this.cam.x = span * (0.5 - 0.5 * Math.cos(Math.PI * this.titleT / per));
      }
      if (this.mode !== 'paused' && this.mode !== 'dialog' && this.mode !== 'stopwork') { this.fx.update(dt); this.ambient(dt); }
      UI.tick(dt);
      if (this.mode !== 'menu' && this.mode !== 'complete' && this.mode !== 'paused' && this.mode !== 'title') this.cam.follow(this.player, this.world.width, dt);
      this.render();
      inp.endFrame();
    },

    update(dt) {
      const st = this.state, w = this.world, p = this.player, lv = this.level, inp = H.input;
      st.time += dt;
      w.update(dt);
      const res = p.update(dt, w, inp, false);
      if (res.jumped) { H.audio.play('jump'); this.fx.dust(p.cx, p.bottom, 4, 0, 0.6); }
      if (res.landed) {
        const k = Math.min(1.6, res.impact / 700);
        this.fx.dust(p.cx, p.bottom, 3 + Math.round(k * 5), 0, k);
        if (res.impact > 950) { this.fx.shake(3, 0.18); H.audio.play('land'); }
      }
      if (p.onGround && Math.abs(p.vx) > CFG.MOVE + 40) {
        this.runDust -= dt;
        if (this.runDust <= 0) { this.runDust = 0.07; this.fx.dust(p.cx - p.facing * 12, p.bottom, 1, -p.facing, 0.7); }
      }
      const pr = p.rect();

      // safety tokens
      for (const tk of w.tokens) {
        if (tk.taken) continue;
        if (Math.abs(p.cx - tk.x) < 30 && tk.y > p.y - 16 && tk.y < p.bottom + 14) {
          tk.taken = true; st.tokens.push(tk.i);
          M.add(st, H.PTS.token, w, 0, 0, false);
          this.fx.ring(tk.x, tk.y, '#ffd43b', 26); this.fx.stars(tk.x, tk.y, 3);
          H.audio.play('coin');
          if (st.tokens.length === w.tokensTotal) {
            M.add(st, H.PTS.allTokens, w, tk.x, tk.y - 40, 'ALL TOKENS!');
            this.fx.confetti(tk.x - 200, tk.x + 200, tk.y, 60);
            UI.toast(H.tf('★ Every safety token collected — sharp eyes! +{0}', H.PTS.allTokens[0]), 'good', 3500);
          }
        }
      }
      w.tokens = w.tokens.filter((tk) => !tk.taken);

      // zone banner
      const zi = w.zoneAt(p.cx);
      if (zi !== this.zoneIdx) { this.zoneIdx = zi; UI.zone(lv, zi); if (st.time > 0.5) UI.toast(H.tf('Zone {0}: {1}', zi + 1, H.tr(lv.zones[zi].name)), 'info', 2200); }

      // PPE pickups
      for (const item of w.ppe) {
        if (item.taken) continue;
        if (U.overlap(pr, { x: item.x - 24, y: item.y - 24, w: 48, h: 48 })) {
          item.taken = true; st.ppe.add(item.id);
          p.happyT = 1.2;
          const bonus = item.bonus || !lv.requiredPPE.includes(item.id);
          M.add(st, bonus ? H.PTS.ppeBonus : H.PTS.ppe, w, item.x, item.y - 30);
          w.burst(item.x, item.y, '#ffd43b', 14);
          this.fx.ring(item.x, item.y, '#ffd43b', 60); this.fx.stars(item.x, item.y, 8);
          H.audio.play('pickup');
          UI.toast(H.tf(bonus ? 'BONUS PPE: {0} — {1}' : 'PPE collected: {0} — {1}', H.tr(H.PPE[item.id].name), H.tr(H.PPE[item.id].desc)), 'good', 3000);
        }
      }
      w.ppe = w.ppe.filter((i) => !i.taken);
      // bonus inspection notes
      for (const b of w.bonuses) {
        if (b.taken) continue;
        if (U.overlap(pr, { x: b.x - 22, y: b.y - 24, w: 44, h: 48 })) {
          b.taken = true; st.bonuses.push(b.id);
          M.add(st, [H.PTS.bonusNote[0], b.xp], w, b.x, b.y - 30);
          w.burst(b.x, b.y, '#6ee7a5', 12);
          H.audio.play('pickup');
          UI.toast(H.FACTS[b.fact], 'info', 5500);
        }
      }
      w.bonuses = w.bonuses.filter((b) => !b.taken);

      // checkpoints
      for (const cp of w.checkpoints) {
        if (cp.reached || cp.i === 0) continue;
        if (Math.abs(p.cx - cp.x) < 40 && p.bottom > G - 200) {
          cp.reached = true;
          st.cpsReached.push(cp.i); st.cpIndex = cp.i;
          M.add(st, H.PTS.checkpoint, w, cp.x, G - 170, 'CHECKPOINT');
          H.audio.play('checkpoint');
          w.burst(cp.x + 30, G - 130, '#2fbf71', 16);
          this.fx.confetti(cp.x - 40, cp.x + 100, G - 160, 26); this.fx.ring(cp.x + 30, G - 130, '#2fbf71', 70);
          H.save.saveCheckpoint(lv.id, cp.i, M.snapshot(st, cp.i));
          UI.toast(H.tf('Checkpoint {0} reached — progress saved.', cp.i), 'good', 2400);
        }
      }

      // emergency trigger (Level 1 fire)
      if (lv.fireTriggerX && !st.fireStarted && p.cx > lv.fireTriggerX) {
        st.fireStarted = true;
        H.audio.play('alarm');
        UI.toast('🔥 FIRE at pump P-101! Go to the green FIRE POINT ahead and respond.', 'bad', 5000);
      }

      // timed challenge countdown
      if (st.timed.active) {
        st.timed.left -= dt;
        UI.timer(st.timed.left, lv.timed.label);
        if (Math.floor(st.timed.left * 2) % 6 === 0 && Math.floor((st.timed.left + dt) * 2) % 6 !== 0) H.audio.play('alarm');
        if (st.timed.left <= 0) {
          st.timed.active = false; st.timed.done = true; st.timed.success = false;
          UI.timer(null);
          UI.toast('Muster time passed — no bonus. Keep going safely to the muster point.', 'warn', 4000);
        }
      }

      // incidents: blocking hazards, vents, falls
      if (p.invuln <= 0) {
        const hit = w.dyn.hit(pr);
        if (hit) this.nearMiss(hit);
      }
      if (p.invuln <= 0) {
        for (const hz of w.hazards) {
          if (hz.controlled || !hz.core) continue;
          if (U.overlap(pr, hz.core)) { this.incident(H.HAZARDS[hz.type].incident, H.HAZARDS[hz.type].lesson); return; }
        }
        for (const v of w.vents) {
          if (v.state === 'on' && U.overlap(pr, v.core)) { this.incident('You walked into the hot steam vent.', 'Watch warning lights and wait for the safe (green) signal before passing.'); return; }
        }
      }
      if (p.y > CFG.FALL_LIMIT) {
        const gap = w.gaps.find((g) => p.cx > g.x0 - 40 && p.cx < g.x1 + 40);
        if (gap && gap.kind === 'trench') this.incident(H.HAZARDS.excavation.incident, H.HAZARDS.excavation.lesson);
        else this.incident('You fell into the open sump.', 'Use the guarded trolley bridge only when its light is green, or take the upper pipe bridge.');
        return;
      }

      // gates: tell the player what is needed
      for (const g of w.gates) {
        if (g.open < 1 && Math.abs(p.cx - g.x) < 70) this.once('gate' + g.id, () => UI.toast('⛔ ' + H.tr(g.label), 'warn', 2600), 5);
      }
      // reminders for skipped mandatory tasks
      for (const tk of w.tasks) {
        if (!tk.done && tk.mandatory && !tk.reminded && p.cx > tk.x + 450) {
          tk.reminded = true;
          UI.toast(H.tf('Reminder: you skipped the {0} task (green ring behind you). It is required to finish.', H.tr(H.TASKS[tk.type].name)), 'warn', 4500);
        }
      }

      // finish
      if (U.overlap(pr, w.finish.zone)) this.tryFinish();

      // nearest interactable
      this.near = null;
      let best = Infinity;
      for (const hz of w.hazards) {
        if (hz.controlled || hz.pending) continue;
        if (U.overlap(pr, hz.zone)) {
          const d = Math.abs(p.cx - (hz.x + hz.w / 2)) - (hz.blocking ? 100 : 0);
          if (d < best) { best = d; this.near = { kind: 'hazard', obj: hz }; }
        }
      }
      for (const tk of w.tasks) {
        if (tk.done) continue;
        if (U.overlap(pr, tk.zone)) {
          const d = Math.abs(p.cx - tk.x) - 150;
          if (d < best) { best = d; this.near = { kind: 'task', obj: tk }; }
        }
      }
      if (this.near) {
        UI.prompt(this.near.kind === 'hazard' ? 'E — REPORT HAZARD' : H.tf('E — INTERACT: {0}', H.tr(H.TASKS[this.near.obj.type].name)), this.near.kind);
        if (inp.wasPressed('interact')) this.interact(this.near);
      } else UI.prompt(null);

      UI.hud(st, w, lv);
    },
    // Moving hazard touched: knock-back + small penalty (not a full incident).
    nearMiss(hit) {
      const st = this.state, p = this.player, d = hit.dyn, info = H.DYN_INFO[d.type];
      M.recordNearMiss(st, d.type, this.level.zones[this.world.zoneAt(p.cx)].name);
      const dir = p.cx < hit.box.x + hit.box.w / 2 ? -1 : 1;
      p.knock(dir);
      this.fx.shake(7, 0.35); this.fx.stars(p.cx, p.y + 20, 8, '#ff6b5b');
      this.world.popup(p.cx, p.y - 20, 'NEAR MISS −50', '#ff8a7a');
      H.audio.play('nearmiss');
      this.once('nm' + d.type, () => UI.toast('⚠ ' + H.tr(info.cause) + ' ' + H.tr(info.lesson), 'bad', 4500), 8);
      UI.hud(st, this.world, this.level);
    },
    // Ambient effects: sparking live cable, fire embers and smoke, forklift reversing beeper.
    ambient(dt) {
      const w = this.world, st = this.state, cam = this.cam, VW = CFG.VIEW_W;
      const vis = (x) => x > cam.x - 100 && x < cam.x + VW + 100;
      for (const hz of w.hazards) {
        if (hz.type === 'electrical' && !hz.controlled && vis(hz.x) && Math.random() < dt * 2.2) {
          this.fx.sparks(hz.x + hz.w * (0.3 + Math.random() * 0.4), G - 8, 7, Math.random() < 0.5 ? '#ffe066' : '#9fe8ff');
        }
      }
      if (st.fireStarted && !st.finished && !(st.tasks.t_fire && st.tasks.t_fire.done)) {
        const f = this.level.decor.find((d) => d.fire);
        if (f && vis(f.x + 60)) {
          if (Math.random() < dt * 14) this.fx.embers(f.x + 60, G - 80, 1);
          if (Math.random() < dt * 3) this.fx.smoke(f.x + 60, G - 120, 1, true);
        }
      }
      if (this.mode === 'play') {
        this.beepT -= dt;
        for (const d of w.dyn.list) {
          if (d.type === 'forklift' && d.wait <= 0 && Math.abs(d.fx + d.w / 2 - this.player.cx) < 520 && this.beepT <= 0) { this.beepT = 0.6; H.audio.play('beep'); }
        }
      }
    },
    once(key, fn, cooldown) {
      const now = this.state.time;
      if (this.toastCooldown[key] && now - this.toastCooldown[key] < cooldown) return;
      this.toastCooldown[key] = now; fn();
    },

    // ---------------- interactions ----------------
    interact(n) {
      if (n.kind === 'hazard') this.openHazard(n.obj);
      else this.openTask(n.obj);
    },
    openHazard(hz) {
      const st = this.state, def = H.HAZARDS[hz.type];
      const rec = st.hazards[hz.id] = st.hazards[hz.id] || { mistakes: 0, stage: 0 };
      const others = U.shuffle(H.HAZARD_ORDER.filter((k) => k !== hz.type)).slice(0, 2);
      const identify = {
        kind: 'choice', q: 'Look closely. What hazard have you found here?',
        options: [{ t: def.name, ok: true, why: H.tf('Correctly identified: {0}.', H.tr(def.name)) }]
          .concat(others.map((k) => ({ t: H.HAZARDS[k].name, ok: false, why: 'Look again — that is not what is in front of you.' })))
      };
      const stages = [identify, Object.assign({ kind: 'choice' }, def.control)];
      this.mode = 'dialog'; UI.prompt(null);
      UI.dialog({
        kind: 'hazard', title: 'Inspect & report', stages, startStage: rec.stage || 0,
        onStage: (i, wrong) => {
          rec.mistakes += wrong.length;
          M.recordStage(st, H.tf(i === 0 ? 'Hazard — {0} (identification)' : 'Hazard — {0} (control)', H.tr(def.name)), stages[i], wrong);
          const base = i === 0 ? H.PTS.identifyFirst : H.PTS.controlFirst;
          const mult = this.streak(!wrong.length);
          M.add(st, wrong.length ? H.PTS.stageRetry : [Math.round(base[0] * mult), base[1]], this.world, hz.x + hz.w / 2, G - 160, mult > 1 ? '×' + mult : '');
          rec.stage = i + 1;
        },
        onDone: () => {
          rec.reported = true;
          if (hz.requiresTask && !(st.tasks[hz.requiresTask] && st.tasks[hz.requiresTask].done)) {
            rec.pending = true; hz.pending = true;
            UI.toast(H.tf('Control agreed. Complete the {0} task to put it in place.', H.tr(H.TASKS[this.world.tasks.find((t) => t.id === hz.requiresTask).type].name)), 'warn', 4500);
          } else this.controlHazard(hz);
          this.resume();
        },
        onCancel: () => this.resume()
      });
    },
    controlHazard(hz) {
      const st = this.state;
      const rec = st.hazards[hz.id];
      rec.controlled = true; rec.pending = false;
      this.player.happyT = 1.6;
      hz.controlled = true; hz.pending = false;
      H.audio.play('correct');
      this.world.burst(hz.x + hz.w / 2, G - 60, '#6ee7a5', 18);
      UI.toast(H.tf('✔ Hazard controlled: {0}', H.tr(H.HAZARDS[hz.type].name)), 'good', 2600);
    },
    openTask(tk) {
      const st = this.state, def = H.TASKS[tk.type];
      const missing = (def.needsPPE || []).filter((p) => !st.ppe.has(p));
      if (missing.length) {
        UI.toast(H.tf('This station needs: {0}. Find the PPE first.', missing.map((p) => H.tr(H.PPE[p].name)).join(', ')), 'warn', 3500);
        H.audio.play('wrong');
        return;
      }
      if (tk.type === 'fire_response') st.fireStarted = true;
      const rec = st.tasks[tk.id] = st.tasks[tk.id] || { mistakes: 0, stage: 0 };
      this.mode = 'dialog'; UI.prompt(null);
      UI.dialog({
        kind: 'task', title: def.title, stages: def.stages, startStage: rec.stage || 0,
        onStage: (i, wrong) => {
          rec.mistakes += wrong.length;
          M.recordStage(st, def.title, def.stages[i], wrong);
          this.streak(!wrong.length);
          rec.stage = i + 1;
        },
        onDone: () => {
          rec.done = true; tk.done = true;
          this.player.happyT = 1.6;
          const mult = M.streakMult(st.streak);
          M.add(st, rec.mistakes ? [Math.round(H.PTS.task[0] * 0.6), H.PTS.task[1]] : [Math.round(H.PTS.task[0] * mult), H.PTS.task[1]], this.world, tk.x, G - 180, H.tr('TASK') + (mult > 1 && !rec.mistakes ? ' ×' + mult : ''));
          this.fx.confetti(tk.x - 60, tk.x + 60, G - 160, 30);
          H.audio.play('complete');
          this.world.burst(tk.x, G - 120, '#2fbf71', 22);
          UI.toast(H.tf('✔ Task complete: {0}', H.tr(def.name)), 'good', 2600);
          if (this.world.gates.some((g) => g.requires === tk.id)) {
            this.world.openGatesFor(tk.id); H.audio.play('gate');
            UI.toast('Gate opening — access granted.', 'good', 2400);
          }
          for (const hz of this.world.hazards) if (hz.pending && hz.requiresTask === tk.id) this.controlHazard(hz);
          if (this.level.timed && this.level.timed.task === tk.id && !st.timed.done) {
            st.timed.active = true; st.timed.left = this.level.timed.seconds;
            H.audio.play('alarm');
            UI.toast(H.tf('🚨 Site alarm! {0} — follow the escape route and wait for the steam vent light.', H.tr(this.level.timed.label)), 'bad', 5000);
          }
          this.resume();
        },
        onCancel: () => this.resume()
      });
    },
    // Safe-decision streak (consecutive first-try answers). Returns the points multiplier.
    streak(firstTry) {
      const st = this.state, before = M.streakMult(st.streak);
      const mult = M.bumpStreak(st, firstTry);
      if (mult > before) { UI.toast(H.tf('🔥 Safe-decision streak ×{0} — decision points multiplied!', mult), 'good', 2600); H.audio.play('streak'); }
      else if (!firstTry && before > 1) UI.toast('Streak lost — take your time and think it through.', 'warn', 2400);
      return mult;
    },
    resume() { this.mode = 'play'; H.input.clear(); UI.hud(this.state, this.world, this.level); },

    tryFinish() {
      const st = this.state, lv = this.level, w = this.world;
      const missingPPE = lv.requiredPPE.filter((p) => !st.ppe.has(p));
      const missingTasks = lv.finish.requires.filter((id) => !(st.tasks[id] && st.tasks[id].done));
      if (missingPPE.length || missingTasks.length) {
        const parts = [];
        if (missingPPE.length) parts.push(H.tf('PPE: {0}', missingPPE.map((p) => H.tr(H.PPE[p].name)).join(', ')));
        if (missingTasks.length) parts.push(H.tf('tasks: {0}', missingTasks.map((id) => H.tr(H.TASKS[w.tasks.find((t) => t.id === id).type].name)).join(', ')));
        this.once('finish', () => UI.toast(H.tf('Not yet — still needed: {0}', parts.join(' · ')), 'warn', 4000), 4);
        return;
      }
      this.completeLevel();
    },
    completeLevel() {
      const st = this.state, lv = this.level;
      if (st.timed.active) {
        st.timed.active = false; st.timed.done = true; st.timed.success = true;
        M.add(st, H.PTS.timed, this.world, this.player.cx, G - 120, 'ON TIME');
        UI.timer(null);
      }
      st.finished = true;
      this.mode = 'complete';
      UI.prompt(null);
      H.audio.play('complete');
      const result = M.finalize(st, this.world, lv);
      H.save.completeLevel(lv.id, result.medal, result.score, Array.from(st.ppe), { tokens: result.tokens, time: result.time });
      UI.hud(st, this.world, lv);
      const hasNext = !!H.LEVELS[lv.id + 1];
      this.fx.title('MISSION COMPLETE', H.tf('{0} — safety rating {1}%', H.tr(lv.name), result.rating), { dur: 2.2, color: '#6ee7a5' });
      this.fx.confetti(this.cam.x, this.cam.x + CFG.VIEW_W, 120, 160);
      setTimeout(() => UI.debrief(result, hasNext, (a) => {
        if (a === 'next') this.startFresh(lv.id + 1);
        else if (a === 'replay') this.startFresh(lv.id);
        else if (a === 'first') this.startFresh(1);
      }), 2000);
    },
    startFresh(id) {
      H.save.clearCheckpoint();
      this.showMenu(id);
    },

    // ---------------- incidents ----------------
    incident(cause, lesson) {
      const st = this.state;
      M.recordIncident(st, cause, lesson, this.level.zones[this.world.zoneAt(this.player.cx)].name);
      st.lives -= 1;
      this.mode = 'incident'; this.incidentT = 2.2;
      this.player.stun = 2.2;
      this.fx.shake(11, 0.55); this.fx.puff(this.player.cx, this.player.y + 30, 12, '#ffffff');
      UI.prompt(null);
      H.audio.play('incident');
      UI.banner(H.tf('INCIDENT — {0}', H.tr(cause)), lesson);
      UI.hud(st, this.world, this.level);
    },
    afterIncident() {
      UI.banner(null);
      const st = this.state;
      if (st.lives <= 0) {
        this.mode = 'stopwork';
        UI.stopWork(() => { st.lives = CFG.LIVES; this.respawn(); this.mode = 'play'; H.input.clear(); });
        return;
      }
      this.respawn();
      this.mode = 'play';
    },
    respawn() {
      const cp = this.level.checkpoints[this.state.cpIndex];
      this.player.reset(cp.x + 40);
      this.player.invuln = 1.5;
      this.cam.follow(this.player, this.world.width, 0, true);
      UI.hud(this.state, this.world, this.level);
    },

    pause() {
      this.mode = 'paused';
      UI.prompt(null);
      UI.pause((a) => {
        if (a === 'mute') { H.save.profile.muted = H.audio.toggle(); H.save.store(); UI.closeOverlay(); this.pause(); return; }
        if (a === 'lang') { UI.closeOverlay(); H.setLang(H.isAr() ? 'en' : 'ar'); UI.hud(this.state, this.world, this.level); UI.zone(this.level, Math.max(0, this.zoneIdx)); this.pause(); return; }
        UI.closeOverlay();
        if (a === 'resume') this.resume();
        else if (a === 'checkpoint') { this.restartFromCheckpoint(); H.input.clear(); }
        else if (a === 'restart') { H.save.clearCheckpoint(); this.loadLevel(this.level.id, null); this.mode = 'play'; H.input.clear(); }
        else if (a === 'menu') this.showMenu(this.level.id);
      });
    },

    // ---------------- render ----------------
    render() {
      const ctx = this.ctx, w = this.world, st = this.state, t = this.t;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      ctx.lineJoin = 'round';
      const cam = this.cam;
      A.drawBackground(ctx, this.scenery, cam, t);

      const sh = this.fx.offset(t);
      ctx.save();
      ctx.translate(-Math.round(cam.x * this.scale) / this.scale + sh.x, sh.y);
      const vis = (x, wd) => x + (wd || 0) > cam.x - 300 && x < cam.x + CFG.VIEW_W + 300;
      const fireState = { fireActive: st.fireStarted && !st.finished, alarm: st.timed.active };

      for (const d of this.level.decor) if (vis(d.x, 420)) A.drawDecor(ctx, d, t, fireState);
      for (const g of w.gaps) if (vis(g.x0, g.x1 - g.x0)) A.drawGap(ctx, g, cam);
      for (const [a, b] of w.groundSegs) A.drawGround(ctx, a, b, cam);
      const words = this.mode !== 'title' && this.mode !== 'menu';   // no signs or labels behind the start screens
      if (words) for (const s of this.level.signs) if (vis(s.x - 120, 240)) A.drawSign(ctx, s);
      for (const c of w.catwalks) if (vis(c.x, c.w)) A.drawCatwalk(ctx, c);
      for (const m of w.movers) if (vis(m.x - 220, m.w + 440)) A.drawMover(ctx, m, t);
      for (const s of w.staticSolids) if (s.kind !== 'ground' && s.kind !== 'wall' && vis(s.x, s.w)) A.drawSolid(ctx, s);
      for (const hz of w.hazards) if (vis(hz.x - 260, hz.w + 1100)) A.drawHazard(ctx, hz, t);
      for (const b of w.bridges()) A.drawSolid(ctx, b);
      for (const tk of w.tasks) if (vis(tk.x - 100, 200)) A.drawTask(ctx, tk, t);
      for (const cp of w.checkpoints) if (cp.i > 0 && vis(cp.x - 20, 100)) A.drawCheckpoint(ctx, cp, t);
      if (vis(w.finish.x - 120, 300)) A.drawFinish(ctx, w.finish, t, this.finishReady());
      for (const g of w.gates) if (vis(g.x - 40, 100)) A.drawGate(ctx, g, t);
      for (const item of w.ppe) if (vis(item.x - 40, 80)) A.drawPPEPickup(ctx, item, t);
      for (const b of w.bonuses) if (vis(b.x - 40, 80)) A.drawBonusNote(ctx, b, t);
      for (const tk of w.tokens) if (vis(tk.x - 20, 40)) A.drawToken(ctx, tk, t);
      w.dyn.draw(ctx, t, vis);

      this.player.working = this.mode === 'dialog';
      if (this.mode !== 'title') this.player.draw(ctx, st.ppe, t);

      for (const v of w.vents) if (vis(v.x - 160, v.w + 320)) A.drawVent(ctx, v, t);
      // labels on top
      const near = this.near && this.near.obj;
      if (words) for (const hz of w.hazards) if (vis(hz.x - 200, hz.w + 400)) A.drawHazardLabel(ctx, hz, t, near === hz);
      if (words) for (const tk of w.tasks) if (vis(tk.x - 150, 300)) A.drawTaskLabel(ctx, tk, t, near === tk);
      if (words) for (const g of w.gates) if (vis(g.x - 200, 400)) A.drawGateLabel(ctx, g);
      for (const s of w.sparkles) A.circle(ctx, s.x, s.y, 4 * (1 - s.t / 0.7) + 1, s.c, '#fff', 1);
      this.fx.draw(ctx, cam, CFG.VIEW_W);
      for (const p of w.popups) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / 1.4);
        const pop = p.t < 0.15 ? 0.6 + p.t / 0.15 * 0.6 : Math.max(1, 1.2 - (p.t - 0.15) * 1.5);
        ctx.save(); ctx.translate(p.x, p.y - p.t * 50); ctx.scale(pop, pop);
        A.text(ctx, p.text, 0, 0, { size: 18, color: p.color, stroke: '#16304a', strokeW: 5 });
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      A.drawForeground(ctx, this.scenery, cam);
      this.fx.drawCard(ctx, CFG.VIEW_W, CFG.VIEW_H);
    },
    finishReady() {
      const st = this.state, lv = this.level;
      return lv.requiredPPE.every((p) => st.ppe.has(p)) && lv.finish.requires.every((id) => st.tasks[id] && st.tasks[id].done);
    }
  };

  // Developer/test hook (only with ?debug=1): teleport and inspect state.
  if (/[?&]debug=1/.test(location.search)) {
    H.debug = {
      tp(x, y) { game.player.reset(x, y); game.cam.follow(game.player, game.world.width, 0, true); },
      get state() { return game.state; }, get world() { return game.world; }, get player() { return game.player; },
      get mode() { return game.mode; }, game
    };
  }

  window.addEventListener('load', () => game.init());
})(window.HSE);
