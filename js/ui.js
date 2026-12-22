// HSE Quest — DOM HUD, prompts, toasts, decision dialogs, briefing/pause/debrief overlays.
(function (H) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const T = (s) => H.tr(s), F = (...a) => H.tf(...a);   // translated text / template
  const medalName = (m) => T({ gold: 'GOLD', silver: 'SILVER', bronze: 'BRONZE', none: 'NO MEDAL' }[m]);
  const TE = (s) => esc(T(s));

  let keyHandler = null;
  function setKeys(fn) {
    if (keyHandler) document.removeEventListener('keydown', keyHandler, true);
    keyHandler = fn;
    if (fn) document.addEventListener('keydown', fn, true);
  }

  const UI = H.ui = {
    init() {
      // PPE icon slots in the HUD, drawn with the same art as the world pickups.
      const wrap = $('#ppeSlots');
      wrap.innerHTML = '';
      for (const id of H.PPE_ORDER) {
        const c = document.createElement('canvas');
        c.width = 56; c.height = 56; c.className = 'ppe-slot'; c.dataset.id = id;
        c.title = H.PPE[id].name;
        const g = c.getContext('2d');
        g.scale(2, 2);
        H.art.drawPPEIcon(g, id, 14, 14, 0.6);
        wrap.appendChild(c);
      }
    },
    // Score counts up smoothly towards its real value.
    tick(dt) {
      if (UI._shown === undefined || UI._target === undefined) return;
      if (UI._shown !== UI._target) {
        const d = UI._target - UI._shown, step = Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 8)));
        UI._shown = Math.abs(d) <= step ? UI._target : UI._shown + Math.sign(d) * step;
        $('#score').textContent = UI._shown;
      }
    },
    hud(state, world, level) {
      const req = level.requiredPPE;
      const have = req.filter((p) => state.ppe.has(p)).length;
      if (UI._level !== level.id || UI._shown === undefined || state.score < UI._target - 600 && state.time < 0.2) UI._shown = state.score;
      UI._level = level.id;
      if (state.score > (UI._target || 0) && UI._target !== undefined) {
        const el = $('#score'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
      }
      UI._target = state.score;
      $('#score').textContent = UI._shown;
      $('#tokens').textContent = (state.tokens ? state.tokens.length : 0) + '/' + world.tokensTotal;
      const mult = H.Mission.streakMult(state.streak || 0);
      $('#streakStat').classList.toggle('hidden', mult <= 1);
      $('#streak').textContent = '×' + mult;
      $('#xp').textContent = state.xp;
      $('#ppe').textContent = have + '/' + req.length + (state.ppe.has('hearing') && !req.includes('hearing') ? ' +1' : '');
      const hz = world.hazards.filter((h) => h.controlled).length;
      $('#hazards').textContent = hz + '/' + world.hazards.length;
      $('#tasks').textContent = world.tasks.filter((t) => t.done).length + '/' + world.tasks.length;
      $('#level').textContent = level.id;
      $('#lives').textContent = '♥'.repeat(Math.max(0, state.lives)) + '♡'.repeat(Math.max(0, H.CFG.LIVES - state.lives));
      const r = H.Mission.rating(state, world, false);
      const sEl = $('#safety');
      sEl.textContent = r + '%';
      sEl.className = r >= 90 ? 'good' : r >= 75 ? 'ok' : 'bad';
      $('#time').textContent = H.util.fmtTime(state.time);
      document.querySelectorAll('.ppe-slot').forEach((c) => {
        const id = c.dataset.id;
        c.classList.toggle('have', state.ppe.has(id));
        c.classList.toggle('req', req.includes(id));
      });
      // live objectives panel
      const tasksLeft = world.tasks.filter((t) => !t.done).length;
      const fin = state.finished;
      const rows = [
        [have === req.length, F('Collect required PPE ({0}/{1})', have, req.length)],
        [hz === world.hazards.length, F('Report & control hazards ({0}/{1})', hz, world.hazards.length)],
        [tasksLeft === 0, F('Complete task stations ({0}/{1})', world.tasks.length - tasksLeft, world.tasks.length)],
        [state.cpsReached.length >= level.checkpoints.length, F('Reach checkpoints ({0}/{1})', state.cpsReached.length - 1, level.checkpoints.length - 1)],
        [!!fin, T(level.finish.kind === 'muster' ? 'Evacuate to the muster point' : 'Reach the control room')]
      ];
      $('#objectives').innerHTML = rows.map(([ok, t]) => '<div class="obj ' + (ok ? 'done' : '') + '">' + (ok ? '☑' : '☐') + ' ' + esc(t) + '</div>').join('');
    },
    zone(level, i) {
      const z = level.zones[i];
      $('#missionTitle').textContent = F('{0} · ZONE {1} — {2}', T(level.code), i + 1, T(z.name).toUpperCase());
      $('#missionText').textContent = T(z.hint);
    },
    prompt(text, kind) {
      const p = $('#prompt');
      if (!text) { p.classList.add('hidden'); return; }
      p.classList.remove('hidden');
      p.className = 'prompt ' + (kind || '');
      p.textContent = T(text);
    },
    toast(text, kind, dur) {
      const box = $('#toasts');
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || '');
      el.textContent = T(text);
      box.appendChild(el);
      while (box.children.length > 2) box.removeChild(box.firstChild);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, dur || 3200);
    },
    timer(sec, label) {
      const t = $('#timer');
      if (sec === null) { t.classList.add('hidden'); return; }
      t.classList.remove('hidden');
      t.innerHTML = '⏱ ' + TE(label) + ' <b>' + Math.ceil(sec) + 's</b>';
      t.classList.toggle('urgent', sec < 10);
    },
    banner(text, sub) {
      const b = $('#banner');
      if (!text) { b.classList.add('hidden'); return; }
      b.innerHTML = '<div class="b-title">' + TE(text) + '</div>' + (sub ? '<div class="b-sub">' + TE(sub) + '</div>' : '');
      b.classList.remove('hidden');
    },

    // ---------------- overlay helper ----------------
    overlay(html, cls) {
      const o = $('#overlay');
      o.className = 'overlay ' + (cls || '');
      o.innerHTML = html;
      o.classList.remove('hidden');
      return o;
    },
    // Phones: try fullscreen + landscape lock (works on Android; iPhone Safari ignores it, layout still fits).
    goFullscreen() {
      if (!H.isTouch) return;
      try {
        const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
        if (rq && !document.fullscreenElement) {
          const p = rq.call(el, { navigationUI: 'hide' });
          if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
        }
      } catch (e) { /* not allowed here: play on without fullscreen */ }
    },
    closeOverlay() { $('#overlay').classList.add('hidden'); $('#overlay').innerHTML = ''; setKeys(null); },

    // Mission start: four picture tiles instead of paragraphs (details are in "How to play" and the zone hints).
    briefing(level, opts, onStart) {
      const p = H.save.profile;
      const btns = opts.resume
        ? '<button class="btn primary" data-go="resume">' + F('▶ Resume from checkpoint {0}', opts.resume.cp) + '</button>' +
          '<button class="btn" data-go="restart">' + T('↺ Restart mission') + '</button>'
        : '<button class="btn primary" data-go="start">' + T('▶ Start mission') + '</button>';
      const rec = (p.records || {})[level.id];
      const best = p.best[level.id] ? '<div class="records"><span>' + T('🏆 Best') + ' <b>' + p.best[level.id] + '</b></span>' +
        (p.medals[level.id] ? '<span>' + T('Medal') + ' <b>' + medalName(p.medals[level.id]) + '</b></span>' : '') +
        (rec ? '<span>' + T('Fastest') + ' <b>' + H.util.fmtTime(rec.time) + '</b></span>' : '') + '</div>' : '';
      const tile = (icon, text, key) => '<div class="tile ' + icon + '"><canvas width="144" height="112" data-icon="' + icon + '" aria-hidden="true"></canvas>' +
        '<b>' + T(text) + '</b>' + (key ? '<kbd>E</kbd>' : '') + '</div>';
      const o = UI.overlay(
        '<div class="card brief">' +
        '<div class="kicker">' + T(level.code) + '</div>' +
        '<h2>' + TE(level.name) + '</h2>' +
        '<div class="tiles">' + tile('ppe', 'Wear your PPE') + tile('hazard', 'Report hazards', true) + tile('task', 'Complete tasks', true) +
        tile('finish', level.finish.kind === 'muster' ? 'Reach the muster point' : 'Reach the control room') + '</div>' +
        best +
        (H.isIOS && !H.isStandalone() ? '<p class="ios-tip">' + T('📱 Full screen: <b>Share</b> → <b>Add to Home Screen</b>') + '</p>' : '') +
        '<div class="btns">' + btns + '<button class="btn ghost" data-go="title">' + T('⌂ Main menu') + '</button></div>' +
        '</div>', 'dim');
      o.querySelectorAll('.tile canvas').forEach((c) => {
        const g = c.getContext('2d'), A = H.art; g.scale(2, 2);
        const k = c.dataset.icon;
        if (k === 'ppe') { A.drawPPEIcon(g, 'hardhat', 20, 28, 1); A.drawPPEIcon(g, 'vest', 52, 28, 1); }
        else if (k === 'hazard') A.warnTriangle(g, 36, 31, 21, A.C.amber);
        else if (k === 'task') { A.circle(g, 36, 28, 22, A.C.green, A.C.ol, 3); A.rrect(g, 32, 15, 8, 26, 2, '#fff'); A.rrect(g, 23, 24, 26, 8, 2, '#fff'); }
        else { A.rect(g, 22, 6, 5, 46, '#d9e3ea', A.C.ol, 2); A.poly(g, [27, 8, 56, 18, 27, 29]); A.fillStroke(g, A.C.green, A.C.ol, 2.5); }
      });
      const go = (v) => { H.audio.ensure(); UI.goFullscreen(); UI.closeOverlay(); onStart(v); };
      o.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
      setKeys((e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(opts.resume ? 'resume' : 'start'); } });
      o.querySelector('.btn.primary').focus();
    },

    // ---------------- animated title screen ----------------
    // The level scenery pans behind it (game.js); this draws the logo, menu and a waving engineer.
    title(onAction) {
      const p = H.save.profile;
      const o = UI.overlay(
        '<div class="title-screen">' +
        '<div class="t-panel">' +
        '<div class="logo"><span class="l1">HSE</span><span class="l2">QUEST</span></div>' +
        '<div class="tagline">' + T('Oil &amp; gas site safety platformer') + '</div>' +
        '<div class="t-body"></div>' +
        '</div>' +
        '<button class="btn lang-btn" lang="' + (H.isAr() ? 'en' : 'ar') + '">🌐 ' + (H.isAr() ? 'English' : 'العربية') + '</button>' +
        '<canvas class="t-hero" width="440" height="520" aria-hidden="true"></canvas>' +
        '</div>', 'title');
      const body = o.querySelector('.t-body');
      const medalIcon = { gold: '🥇', silver: '🥈', bronze: '🥉', none: '—' };
      const views = {
        main() {
          body.innerHTML =
            '<div class="btns col">' +
            '<button class="btn primary big" data-t="play">' + T('▶ PLAY') + '</button>' +
            '<button class="btn" data-t="levels">' + T('🗺 Level select') + '</button>' +
            '<button class="btn" data-t="how">' + T('❓ How to play') + '</button>' +
            '<button class="btn" data-t="sound">' + T(H.audio.muted ? '🔈 Sound: off' : '🔊 Sound: on') + '</button>' +
            '</div>';
        },
        levels() {
          body.innerHTML = '<div class="lvl-list">' + H.LEVELS.slice(1).map((l) => {
            const locked = l.id > p.unlocked, m = p.medals[l.id], rec = (p.records || {})[l.id];
            return '<button class="lvl' + (locked ? ' locked' : '') + '" data-t="level' + l.id + '"' + (locked ? ' disabled' : '') + '>' +
              '<span class="lv-code">' + T(l.code) + '</span><span class="lv-name">' + TE(l.name) + '</span>' +
              '<span class="lv-meta">' + (locked ? T('🔒 Finish the previous mission to unlock') :
                (m ? medalIcon[m] + ' ' + medalName(m) + ' · ' + T('best') + ' ' + (p.best[l.id] || 0) + (rec ? ' · ' + rec.tokens + '/' + (l.tokens || []).length + ' ' + T('tokens') : '') : T('Not played yet'))) + '</span></button>';
          }).join('') + '</div><div class="btns"><button class="btn" data-t="back">' + T('← Back') + '</button></div>';
        },
        how() {
          body.innerHTML = '<ul class="how">' +
            '<li>' + T('<b>Move</b> A/D or ←/→ · <b>Jump</b> Space/W/↑ · <b>Sprint</b> Shift') + '</li>' +
            '<li>' + T('<b>E</b> report an <span class="chip amber">AMBER ⚠ HAZARD</span> or use a <span class="chip green">GREEN ✚ TASK</span>') + '</li>' +
            '<li>' + T('Collect your <b>PPE</b> — it appears on the engineer') + '</li>' +
            '<li>' + T('Dodge <b>moving hazards</b>: drums, dropped tools, forklifts') + '</li>' +
            '<li>' + T('Grab gold <b>safety tokens</b>; right answers in a row build a <b>streak</b>') + '</li>' +
            '<li>' + T('Phones: on-screen buttons · 🎮 gamepads supported') + '</li>' +
            '</ul><div class="btns"><button class="btn" data-t="back">' + T('← Back') + '</button></div>';
        }
      };
      let view = 'main';
      const show = (v) => { view = v; views[v](); const f = body.querySelector('.btn.primary, .lvl:not(.locked), .btn'); if (f) f.focus({ preventScroll: true }); };
      body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
        const a = b.dataset.t;
        H.audio.ensure(); H.audio.play('click');
        if (a === 'levels' || a === 'how') show(a);
        else if (a === 'back') show('main');
        else if (a === 'sound') { onAction('sound'); show('main'); }
        else { UI.closeTitle(); onAction(a); }
      });
      o.querySelector('.lang-btn').addEventListener('click', () => {
        H.audio.ensure(); H.audio.play('click');
        UI.closeTitle(); H.setLang(H.isAr() ? 'en' : 'ar'); UI.title(onAction);
      });
      setKeys((e) => {
        if (e.code === 'Escape' && view !== 'main') { e.preventDefault(); show('main'); }
        else if ((e.code === 'Enter' || e.code === 'Space') && view === 'main' && (!document.activeElement || !document.activeElement.closest('.t-body, .lang-btn'))) {
          e.preventDefault(); H.audio.ensure(); UI.closeTitle(); onAction('play');
        }
      });
      show('main');
      // waving engineer, drawn with the in-game art at large scale
      const cv = o.querySelector('.t-hero'), g = cv.getContext('2d');
      const ppe = new Set(H.PPE_ORDER);
      let t0 = performance.now();
      const loop = (now) => {
        if (!cv.isConnected) return;
        const t = (now - t0) / 1000;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
        // podium
        H.art.box3d(g, 90, 440, 240, 40, '#ffd43b', H.art.C.ol, 3, 26);
        H.art.stripes(g, 92, 462, 236, 14, '#ffd43b', '#222', 14);
        g.save(); g.translate(205, 440); g.scale(4.2, 4.2);
        H.art.drawPlayer(g, 0, 0, { facing: 1, walk: 0, air: false, vy: 0, speed: 0, ppe, time: t, blink: (t % 3.2) > 3.05, hurt: false, mood: '' });
        g.restore();
        // orbiting token
        const a = t * 1.6;
        H.art.drawToken(g, { x: 220 + Math.cos(a) * 150, y: 150 + Math.sin(a) * 40 }, t);
        UI._heroRaf = requestAnimationFrame(loop);
      };
      UI._heroRaf = requestAnimationFrame(loop);
    },
    closeTitle() { if (UI._heroRaf) cancelAnimationFrame(UI._heroRaf); UI.closeOverlay(); },

    pause(onAction) {
      const o = UI.overlay(
        '<div class="card small-card"><h2>' + T('Paused') + '</h2>' +
        '<div class="btns col">' +
        '<button class="btn primary" data-a="resume">' + T('▶ Resume (P)') + '</button>' +
        '<button class="btn" data-a="checkpoint">' + T('↺ Restart from last checkpoint') + '</button>' +
        '<button class="btn" data-a="restart">' + T('⟲ Restart level') + '</button>' +
        '<button class="btn" data-a="mute">' + T(H.audio.muted ? '🔈 Sound on' : '🔇 Sound off') + ' (M)</button>' +
        '<button class="btn" data-a="lang" lang="' + (H.isAr() ? 'en' : 'ar') + '">🌐 ' + (H.isAr() ? 'English' : 'العربية') + '</button>' +
        '<button class="btn" data-a="menu">' + T('☰ Mission briefing / level select') + '</button>' +
        '</div></div>', 'dim');
      o.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => onAction(b.dataset.a)));
      setKeys((e) => {
        if (['KeyP', 'Escape', 'Enter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); onAction('resume'); }
      });
    },

    stopWork(onRetry) {
      const o = UI.overlay(
        '<div class="card small-card stop"><div class="kicker red">' + T('STOP WORK') + '</div><h2>' + T('Safety stand-down') + '</h2>' +
        '<p>' + F('You have had {0} incidents. Your supervisor has stopped the job so the team can review what went wrong.', H.CFG.LIVES) + '</p>' +
        '<p class="muted">' + T('Every incident stays on your record and lowers your safety rating. Control hazards <b>before</b> you pass them.') + '</p>' +
        '<div class="btns"><button class="btn primary">' + T('Review complete — continue from checkpoint') + '</button></div></div>', 'dim');
      const go = () => { UI.closeOverlay(); onRetry(); };
      o.querySelector('button').addEventListener('click', go);
      setKeys((e) => { if (e.code === 'Enter') { e.preventDefault(); go(); } });
    },

    // ---------------- decision dialog engine ----------------
    // cfg: {kind:'hazard'|'task', title, subtitle, stages, startStage, onStage(i, wrongPicks), onDone(), onCancel()}
    dialog(cfg) {
      let i = cfg.startStage || 0;
      const o = UI.overlay('', 'dialog-wrap');
      const render = () => {
        const st = cfg.stages[i];
        const wrong = [];
        let solved = false;
        o.innerHTML =
          '<div class="card dialog ' + cfg.kind + '">' +
          '<div class="kicker">' + T(cfg.kind === 'hazard' ? '⚠ HAZARD REPORT' : '✚ TASK STATION') +
          (cfg.stages.length > 1 ? F(' · STEP {0} OF {1}', i + 1, cfg.stages.length) : '') + '</div>' +
          '<h2>' + TE(cfg.title) + '</h2>' +
          '<p class="q">' + TE(st.q) + '</p>' +
          '<div class="dstage"></div>' +
          '<div class="feedback hidden"></div>' +
          '<div class="btns"><button class="btn ghost" data-x="cancel">' + T('Step back') + '<span class="kh"> (Esc)</span></button><button class="btn primary hidden" data-x="next">' + T('Continue ▶') + '<span class="kh"> (Enter)</span></button></div>' +
          '</div>';
        const box = o.querySelector('.dstage'), fb = o.querySelector('.feedback');
        const next = o.querySelector('[data-x="next"]'), cancel = o.querySelector('[data-x="cancel"]');
        const say = (ok, text) => {
          fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
          fb.textContent = (ok ? '✔ ' : '✘ ') + T(text);
        };
        const solve = (text) => {
          solved = true;
          H.audio.play('correct');
          say(true, text);
          next.classList.remove('hidden'); next.focus({ preventScroll: true });
          cancel.classList.add('hidden');
          cfg.onStage(i, wrong);
        };
        const miss = (pick, text) => {
          wrong.push(pick);
          H.audio.play('wrong');
          say(false, text);
          if (cfg.onWrong) cfg.onWrong();
        };

        if (st.kind === 'choice') {
          const opts = H.util.shuffle(st.options);
          box.innerHTML = opts.map((op, k) => '<button class="opt" data-k="' + k + '"><span class="num">' + (k + 1) + '</span>' + TE(op.t) + '</button>').join('');
          box.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
            if (solved || b.disabled) return;
            const op = opts[+b.dataset.k];
            if (op.ok) { b.classList.add('right'); box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; }); solve(op.why || st.why || 'Correct.'); }
            else { b.classList.add('wrong'); b.disabled = true; miss(op, op.why || 'That is not a safe choice.'); }
          }));
        } else if (st.kind === 'sequence') {
          const order = [];
          const pool = H.util.shuffle(st.steps.map((t, k) => ({ t, k })));
          box.innerHTML = '<div class="seq-cols"><div><div class="sub">' + T('Steps (click in order)') + '</div><div class="pool"></div></div>' +
            '<div><div class="sub">' + T('Your order') + '</div><ol class="order"></ol></div></div>';
          const poolEl = box.querySelector('.pool'), ordEl = box.querySelector('.order');
          pool.forEach((p, n) => {
            const b = document.createElement('button');
            b.className = 'opt'; b.innerHTML = '<span class="num">' + (n + 1) + '</span>' + TE(p.t);
            b.addEventListener('click', () => {
              if (solved || b.disabled) return;
              if (p.k === order.length) {
                order.push(p.k); b.disabled = true; b.classList.add('used');
                const li = document.createElement('li'); li.textContent = T(p.t); ordEl.appendChild(li);
                H.audio.play('click');
                fb.className = 'feedback hidden';
                if (order.length === st.steps.length) solve(st.why);
              } else {
                b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400);
                miss({ t: F('{0} (out of order)', T(p.t)), why: st.why }, F('Not next. Think about what must happen before “{0}”.', T(p.t)));
              }
            });
            poolEl.appendChild(b);
          });
        } else if (st.kind === 'checklist') {
          const opts = H.util.shuffle(st.options);
          const sel = new Set();
          box.innerHTML = opts.map((op, k) => '<button class="opt check" data-k="' + k + '"><span class="num">' + (k + 1) + '</span><span class="tick">☐</span>' + TE(op.t) + '</button>').join('') +
            '<button class="btn submit">' + T('Submit checklist') + '</button>';
          const btns = box.querySelectorAll('.opt');
          btns.forEach((b) => b.addEventListener('click', () => {
            if (solved) return;
            const k = +b.dataset.k;
            if (sel.has(k)) sel.delete(k); else sel.add(k);
            b.classList.toggle('on', sel.has(k));
            b.querySelector('.tick').textContent = sel.has(k) ? '☑' : '☐';
            b.classList.remove('wrong', 'missed');
            H.audio.play('click');
          }));
          box.querySelector('.submit').addEventListener('click', () => {
            if (solved) return;
            let ok = true; const bad = [];
            opts.forEach((op, k) => {
              const b = btns[k];
              b.classList.remove('wrong', 'missed');
              if (sel.has(k) && !op.ok) { ok = false; b.classList.add('wrong'); bad.push(F('selected “{0}”', T(op.t))); }
              if (!sel.has(k) && op.ok) { ok = false; b.classList.add('missed'); bad.push(F('missed “{0}”', T(op.t))); }
            });
            if (ok) { btns.forEach((b) => { b.disabled = true; }); solve(st.why); }
            else miss({ t: bad.join('; ') }, F('Not quite: {0} item(s) wrong (red = should not be ticked, amber = missing). {1}', bad.length, T(st.why)));
          });
          box.querySelector('.submit').dataset.submit = '1';
        }
        next.addEventListener('click', () => {
          i += 1;
          if (i < cfg.stages.length) render();
          else { UI.closeOverlay(); cfg.onDone(); }
        });
        cancel.addEventListener('click', () => { UI.closeOverlay(); cfg.onCancel(i); });
        setKeys((e) => {
          if (e.code === 'Escape' && !solved) { e.preventDefault(); e.stopPropagation(); cancel.click(); return; }
          if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            e.preventDefault(); e.stopPropagation();
            if (solved) next.click();
            else { const s = o.querySelector('.submit'); if (s) s.click(); }
            return;
          }
          const m = /^(Digit|Numpad)([1-9])$/.exec(e.code);
          if (m) {
            e.preventDefault(); e.stopPropagation();
            const list = o.querySelectorAll('.dstage .opt');
            const b = list[+m[2] - 1]; if (b) b.click();
          }
          if (['Space', 'KeyE', 'KeyP'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); }
        });
      };
      render();
    },

    // ---------------- debrief ----------------
    debrief(r, hasNext, onAction) {
      const medalCol = { gold: '#f5c542', silver: '#c9d3da', bronze: '#d08a4c', none: '#7d93a3' }[r.medal];
      const medalTxt = medalName(r.medal);
      const row = (k, v) => '<tr><td>' + TE(k) + '</td><td><b>' + esc(H.isAr() ? String(v).replace(/(\d+) \/ (\d+)/g, '$1/$2') : v) + '</b></td></tr>';
      let lists = '';
      if (r.missed.length) lists += '<h3>' + T('Missed hazards') + '</h3><ul class="dlist">' + r.missed.map((m) => '<li><b>' + TE(m.name) + '</b> (' + TE(m.zone) + ') — ' + TE(m.lesson) + '</li>').join('') + '</ul>';
      if (r.wrong.length) lists += '<h3>' + T('Incorrect decisions') + '</h3><ul class="dlist">' + r.wrong.map((w) => '<li><b>' + TE(w.context) + ':</b> ' + esc(F('your answer — {0}.', T(w.chosen))) + '<br><span class="good-ans">' + esc(F('Correct: {0}', T(w.correct))) + '</span>' + (w.why ? '<br><span class="muted">' + TE(w.why) + '</span>' : '') + '</li>').join('') + '</ul>';
      if (r.nearMisses.length) {
        const by = {};
        for (const n of r.nearMisses) by[n.type] = (by[n.type] || 0) + 1;
        lists += '<h3>' + T('Near misses') + '</h3><ul class="dlist">' + Object.keys(by).map((k) => '<li><b>' + TE(H.DYN_INFO[k].cause) + '</b>' + (by[k] > 1 ? ' ×' + by[k] : '') + ' — ' + TE(H.DYN_INFO[k].lesson) + '</li>').join('') + '</ul>';
      }
      if (r.incidents.length) lists += '<h3>' + T('Incidents') + '</h3><ul class="dlist">' + r.incidents.map((i) => '<li><b>' + TE(i.cause) + '</b> (' + TE(i.zone) + ') — ' + TE(i.lesson) + '</li>').join('') + '</ul>';
      if (!lists) lists = '<p class="good-ans">' + T('✔ Perfect walk: every hazard controlled, every decision right first time, no incidents or near misses.') + '</p>';
      const timedTxt = r.timed.done ? T(r.timed.success ? 'Completed in time (+bonus)' : 'Missed the time limit (no bonus)') : '—';
      const o = UI.overlay(
        '<div class="card debrief">' +
        '<div class="kicker">' + F('{0} COMPLETE — MISSION DEBRIEF', T(r.level.code)) + '</div>' +
        '<h2>' + TE(r.level.name) + '</h2>' +
        '<div class="debrief-top"><div class="medal" style="--m:' + medalCol + '"><div class="medal-disc">' + (r.medal === 'none' ? '—' : '★') + '</div><div>' + medalTxt + '</div></div>' +
        '<div class="rating"><div class="big">' + r.rating + '%</div><div>' + T('SAFETY RATING') + '</div><div class="muted small">' + T('Medals are based on safety performance: Gold ≥ 90% with no incidents, Silver ≥ 75%, Bronze ≥ 55%.') + '</div></div>' +
        '<table class="stats">' +
        row('Score', r.score) + row('XP', r.xp) +
        row('Hazards reported & controlled', r.reported + ' / ' + r.hazardsTotal) +
        row('Tasks completed', r.tasksDone + ' / ' + r.tasksTotal) +
        row('Decision accuracy (first try)', r.accuracy + '% (' + r.decisions.firstTry + '/' + r.decisions.total + ')') +
        row('Required PPE', r.ppe + ' / ' + r.ppeTotal + (r.bonusPPE ? T(' + bonus hearing protection') : '')) +
        row('Checkpoints', r.checkpoints + ' / ' + r.checkpointsTotal) +
        row('Incidents', r.incidents.length) +
        row('Inspection notes found', r.notes + ' / ' + r.notesTotal) +
        row('Safety tokens', r.tokens + ' / ' + r.tokensTotal) +
        row('Near misses (moving hazards)', r.nearMisses.length) +
        row('Best safe-decision streak', r.bestStreak) +
        row('Timed challenge', timedTxt) +
        row('Time', F('{0} (time bonus +{1}, capped)', H.util.fmtTime(r.time), r.timeBonus)) +
        '</table></div>' +
        '<div class="lists">' + lists + '</div>' +
        '<div class="btns">' +
        (hasNext ? '<button class="btn primary" data-a="next">' + F('Continue to Level {0} ▶ (Enter)', r.level.id + 1) + '</button>' : '<div class="kicker green">' + T('ALL MISSIONS COMPLETE — great safety leadership!') + '</div>') +
        '<button class="btn" data-a="replay">' + F('↺ Replay Level {0}', r.level.id) + '</button>' +
        (!hasNext ? '<button class="btn primary" data-a="first">' + T('Play from Level 1') + '</button>' : '') +
        '</div>' +
        (hasNext ? '<p class="unlock">' + F('🔓 Level {0} unlocked and saved.', r.level.id + 1) + '</p>' : '') +
        '</div>', 'dim scroll');
      o.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { UI.closeOverlay(); onAction(b.dataset.a); }));
      setKeys((e) => {
        if (e.code === 'Enter') { e.preventDefault(); UI.closeOverlay(); onAction(hasNext ? 'next' : 'first'); }
      });
      const p = o.querySelector('.btn.primary'); if (p) p.focus({ preventScroll: true });
      o.scrollTop = 0;
    }
  };
})(window.HSE);
