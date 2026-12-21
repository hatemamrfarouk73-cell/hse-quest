// HSE Quest — DOM HUD, prompts, toasts, decision dialogs, briefing/pause/debrief overlays.
(function (H) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
        [have === req.length, 'Collect required PPE (' + have + '/' + req.length + ')'],
        [hz === world.hazards.length, 'Report & control hazards (' + hz + '/' + world.hazards.length + ')'],
        [tasksLeft === 0, 'Complete task stations (' + (world.tasks.length - tasksLeft) + '/' + world.tasks.length + ')'],
        [state.cpsReached.length >= level.checkpoints.length, 'Reach checkpoints (' + (state.cpsReached.length - 1) + '/' + (level.checkpoints.length - 1) + ')'],
        [!!fin, level.finish.kind === 'muster' ? 'Evacuate to the muster point' : 'Reach the control room']
      ];
      $('#objectives').innerHTML = rows.map(([ok, t]) => '<div class="obj ' + (ok ? 'done' : '') + '">' + (ok ? '☑' : '☐') + ' ' + esc(t) + '</div>').join('');
    },
    zone(level, i) {
      const z = level.zones[i];
      $('#missionTitle').textContent = level.code + ' · ZONE ' + (i + 1) + ' — ' + z.name.toUpperCase();
      $('#missionText').textContent = z.hint;
    },
    prompt(text, kind) {
      const p = $('#prompt');
      if (!text) { p.classList.add('hidden'); return; }
      p.classList.remove('hidden');
      p.className = 'prompt ' + (kind || '');
      p.textContent = text;
    },
    toast(text, kind, dur) {
      const box = $('#toasts');
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || '');
      el.textContent = text;
      box.appendChild(el);
      while (box.children.length > 2) box.removeChild(box.firstChild);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, dur || 3200);
    },
    timer(sec, label) {
      const t = $('#timer');
      if (sec === null) { t.classList.add('hidden'); return; }
      t.classList.remove('hidden');
      t.innerHTML = '⏱ ' + esc(label) + ' <b>' + Math.ceil(sec) + 's</b>';
      t.classList.toggle('urgent', sec < 10);
    },
    banner(text, sub) {
      const b = $('#banner');
      if (!text) { b.classList.add('hidden'); return; }
      b.innerHTML = '<div class="b-title">' + esc(text) + '</div>' + (sub ? '<div class="b-sub">' + esc(sub) + '</div>' : '');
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

    briefing(level, opts, onStart) {
      const p = H.save.profile;
      let btns = '';
      if (opts.resume) {
        btns += '<button class="btn primary" data-go="resume">▶ Resume from checkpoint ' + opts.resume.cp + '</button>';
        btns += '<button class="btn" data-go="restart">↺ Restart mission</button>';
      } else {
        btns += '<button class="btn primary" data-go="start">▶ Start mission</button>';
      }
      const lv = H.LEVELS.slice(1).filter((l) => l.id !== level.id && l.id <= p.unlocked);
      for (const l of lv) btns += '<button class="btn" data-go="level' + l.id + '">' + l.code + ': ' + esc(l.name) + '</button>';
      const medals = Object.keys(p.medals).map((k) => 'Level ' + k + ': ' + p.medals[k].toUpperCase()).join(' · ');
      const rec = (p.records || {})[level.id];
      const best = p.best[level.id] ? '<div class="records"><span>🏆 Best score <b>' + p.best[level.id] + '</b></span>' +
        (p.medals[level.id] ? '<span>Medal <b>' + esc(p.medals[level.id].toUpperCase()) + '</b></span>' : '') +
        (rec ? '<span>Tokens <b>' + rec.tokens + '/' + (level.tokens || []).length + '</b></span><span>Fastest <b>' + H.util.fmtTime(rec.time) + '</b></span>' : '') + '</div>' : '';
      const o = UI.overlay(
        '<div class="card brief">' +
        '<div class="kicker">' + level.code + ' — MISSION BRIEFING</div>' +
        '<h2>' + esc(level.name) + '</h2>' +
        '<p>' + esc(level.briefing.text) + '</p>' +
        '<ul class="objs">' + level.briefing.objectives.map((o) => '<li>' + esc(o) + '</li>').join('') + '</ul>' +
        '<p class="tip">💡 ' + esc(level.briefing.tip) + '</p>' +
        '<p class="tip new">✨ Collect gold <b>safety tokens</b>, dodge <b>moving hazards</b> (drums, dropped tools, forklifts — reporting the linked hazard stops them) and chain right answers for a <b>streak multiplier</b>.</p>' +
        best +
        (H.isIOS && !H.isStandalone() ? '<p class="ios-tip">📱 <b>Full screen on iPhone:</b> tap <b>Share</b> <span class="share-ico">⬆</span> → <b>Add to Home Screen</b>, then open HSE Quest from your home screen.</p>' : '') +
        '<div class="legend"><span class="chip amber">AMBER ⚠ = HAZARD · E — REPORT</span><span class="chip green">GREEN ✚ = TASK · E — INTERACT</span></div>' +
        '<div class="btns">' + btns + '</div>' +
        (medals ? '<div class="muted small">Best medals — ' + esc(medals) + '</div>' : '') +
        '</div>', 'dim');
      const go = (v) => { H.audio.ensure(); UI.goFullscreen(); UI.closeOverlay(); onStart(v); };
      o.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
      setKeys((e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(opts.resume ? 'resume' : 'start'); } });
      o.querySelector('.btn.primary').focus();
    },

    pause(onAction) {
      const o = UI.overlay(
        '<div class="card small-card"><h2>Paused</h2>' +
        '<div class="btns col">' +
        '<button class="btn primary" data-a="resume">▶ Resume (P)</button>' +
        '<button class="btn" data-a="checkpoint">↺ Restart from last checkpoint</button>' +
        '<button class="btn" data-a="restart">⟲ Restart level</button>' +
        '<button class="btn" data-a="mute">' + (H.audio.muted ? '🔈 Sound on' : '🔇 Sound off') + ' (M)</button>' +
        '<button class="btn" data-a="menu">☰ Mission briefing / level select</button>' +
        '</div><p class="muted small">A/D or ←/→ move · Space/W/↑ jump · Shift sprint · E interact/report · P/Esc pause</p></div>', 'dim');
      o.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => onAction(b.dataset.a)));
      setKeys((e) => {
        if (['KeyP', 'Escape', 'Enter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); onAction('resume'); }
      });
    },

    stopWork(onRetry) {
      const o = UI.overlay(
        '<div class="card small-card stop"><div class="kicker red">STOP WORK</div><h2>Safety stand-down</h2>' +
        '<p>You have had ' + H.CFG.LIVES + ' incidents. Your supervisor has stopped the job so the team can review what went wrong.</p>' +
        '<p class="muted">Every incident stays on your record and lowers your safety rating. Control hazards <b>before</b> you pass them.</p>' +
        '<div class="btns"><button class="btn primary">Review complete — continue from checkpoint</button></div></div>', 'dim');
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
          '<div class="kicker">' + (cfg.kind === 'hazard' ? '⚠ HAZARD REPORT' : '✚ TASK STATION') +
          (cfg.stages.length > 1 ? ' · STEP ' + (i + 1) + ' OF ' + cfg.stages.length : '') + '</div>' +
          '<h2>' + esc(cfg.title) + '</h2>' +
          '<p class="q">' + esc(st.q) + '</p>' +
          '<div class="dstage"></div>' +
          '<div class="feedback hidden"></div>' +
          '<div class="btns"><button class="btn ghost" data-x="cancel">Step back<span class="kh"> (Esc)</span></button><button class="btn primary hidden" data-x="next">Continue ▶<span class="kh"> (Enter)</span></button></div>' +
          '</div>';
        const box = o.querySelector('.dstage'), fb = o.querySelector('.feedback');
        const next = o.querySelector('[data-x="next"]'), cancel = o.querySelector('[data-x="cancel"]');
        const say = (ok, text) => {
          fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
          fb.textContent = (ok ? '✔ ' : '✘ ') + text;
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
          box.innerHTML = opts.map((op, k) => '<button class="opt" data-k="' + k + '"><span class="num">' + (k + 1) + '</span>' + esc(op.t) + '</button>').join('');
          box.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
            if (solved || b.disabled) return;
            const op = opts[+b.dataset.k];
            if (op.ok) { b.classList.add('right'); box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; }); solve(op.why || st.why || 'Correct.'); }
            else { b.classList.add('wrong'); b.disabled = true; miss(op, op.why || 'That is not a safe choice.'); }
          }));
        } else if (st.kind === 'sequence') {
          const order = [];
          const pool = H.util.shuffle(st.steps.map((t, k) => ({ t, k })));
          box.innerHTML = '<div class="seq-cols"><div><div class="sub">Steps (click in order)</div><div class="pool"></div></div>' +
            '<div><div class="sub">Your order</div><ol class="order"></ol></div></div>';
          const poolEl = box.querySelector('.pool'), ordEl = box.querySelector('.order');
          pool.forEach((p, n) => {
            const b = document.createElement('button');
            b.className = 'opt'; b.innerHTML = '<span class="num">' + (n + 1) + '</span>' + esc(p.t);
            b.addEventListener('click', () => {
              if (solved || b.disabled) return;
              if (p.k === order.length) {
                order.push(p.k); b.disabled = true; b.classList.add('used');
                const li = document.createElement('li'); li.textContent = p.t; ordEl.appendChild(li);
                H.audio.play('click');
                fb.className = 'feedback hidden';
                if (order.length === st.steps.length) solve(st.why);
              } else {
                b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400);
                miss({ t: p.t + ' (out of order)', why: st.why }, 'Not next. Think about what must happen before “' + p.t + '”.');
              }
            });
            poolEl.appendChild(b);
          });
        } else if (st.kind === 'checklist') {
          const opts = H.util.shuffle(st.options);
          const sel = new Set();
          box.innerHTML = opts.map((op, k) => '<button class="opt check" data-k="' + k + '"><span class="num">' + (k + 1) + '</span><span class="tick">☐</span>' + esc(op.t) + '</button>').join('') +
            '<button class="btn submit">Submit checklist</button>';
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
              if (sel.has(k) && !op.ok) { ok = false; b.classList.add('wrong'); bad.push('selected “' + op.t + '”'); }
              if (!sel.has(k) && op.ok) { ok = false; b.classList.add('missed'); bad.push('missed “' + op.t + '”'); }
            });
            if (ok) { btns.forEach((b) => { b.disabled = true; }); solve(st.why); }
            else miss({ t: bad.join('; ') }, 'Not quite: ' + bad.length + ' item(s) wrong (red = should not be ticked, amber = missing). ' + st.why);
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
      const medalTxt = { gold: 'GOLD', silver: 'SILVER', bronze: 'BRONZE', none: 'NO MEDAL' }[r.medal];
      const row = (k, v) => '<tr><td>' + esc(k) + '</td><td><b>' + esc(v) + '</b></td></tr>';
      let lists = '';
      if (r.missed.length) lists += '<h3>Missed hazards</h3><ul class="dlist">' + r.missed.map((m) => '<li><b>' + esc(m.name) + '</b> (' + esc(m.zone) + ') — ' + esc(m.lesson) + '</li>').join('') + '</ul>';
      if (r.wrong.length) lists += '<h3>Incorrect decisions</h3><ul class="dlist">' + r.wrong.map((w) => '<li><b>' + esc(w.context) + ':</b> your answer — ' + esc(w.chosen) + '.<br><span class="good-ans">Correct: ' + esc(w.correct) + '</span>' + (w.why ? '<br><span class="muted">' + esc(w.why) + '</span>' : '') + '</li>').join('') + '</ul>';
      if (r.nearMisses.length) {
        const by = {};
        for (const n of r.nearMisses) by[n.type] = (by[n.type] || 0) + 1;
        lists += '<h3>Near misses</h3><ul class="dlist">' + Object.keys(by).map((k) => '<li><b>' + esc(H.DYN_INFO[k].cause) + '</b>' + (by[k] > 1 ? ' ×' + by[k] : '') + ' — ' + esc(H.DYN_INFO[k].lesson) + '</li>').join('') + '</ul>';
      }
      if (r.incidents.length) lists += '<h3>Incidents</h3><ul class="dlist">' + r.incidents.map((i) => '<li><b>' + esc(i.cause) + '</b> (' + esc(i.zone) + ') — ' + esc(i.lesson) + '</li>').join('') + '</ul>';
      if (!lists) lists = '<p class="good-ans">✔ Perfect walk: every hazard controlled, every decision right first time, no incidents or near misses.</p>';
      const timedTxt = r.timed.done ? (r.timed.success ? 'Completed in time (+bonus)' : 'Missed the time limit (no bonus)') : '—';
      const o = UI.overlay(
        '<div class="card debrief">' +
        '<div class="kicker">' + r.level.code + ' COMPLETE — MISSION DEBRIEF</div>' +
        '<h2>' + esc(r.level.name) + '</h2>' +
        '<div class="debrief-top"><div class="medal" style="--m:' + medalCol + '"><div class="medal-disc">' + (r.medal === 'none' ? '—' : '★') + '</div><div>' + medalTxt + '</div></div>' +
        '<div class="rating"><div class="big">' + r.rating + '%</div><div>SAFETY RATING</div><div class="muted small">Medals are based on safety performance: Gold ≥ 90% with no incidents, Silver ≥ 75%, Bronze ≥ 55%.</div></div>' +
        '<table class="stats">' +
        row('Score', r.score) + row('XP', r.xp) +
        row('Hazards reported & controlled', r.reported + ' / ' + r.hazardsTotal) +
        row('Tasks completed', r.tasksDone + ' / ' + r.tasksTotal) +
        row('Decision accuracy (first try)', r.accuracy + '% (' + r.decisions.firstTry + '/' + r.decisions.total + ')') +
        row('Required PPE', r.ppe + ' / ' + r.ppeTotal + (r.bonusPPE ? ' + bonus hearing protection' : '')) +
        row('Checkpoints', r.checkpoints + ' / ' + r.checkpointsTotal) +
        row('Incidents', r.incidents.length) +
        row('Inspection notes found', r.notes + ' / ' + r.notesTotal) +
        row('Safety tokens', r.tokens + ' / ' + r.tokensTotal) +
        row('Near misses (moving hazards)', r.nearMisses.length) +
        row('Best safe-decision streak', r.bestStreak) +
        row('Timed challenge', timedTxt) +
        row('Time', H.util.fmtTime(r.time) + ' (time bonus +' + r.timeBonus + ', capped)') +
        '</table></div>' +
        '<div class="lists">' + lists + '</div>' +
        '<div class="btns">' +
        (hasNext ? '<button class="btn primary" data-a="next">Continue to Level ' + (r.level.id + 1) + ' ▶ (Enter)</button>' : '<div class="kicker green">ALL MISSIONS COMPLETE — great safety leadership!</div>') +
        '<button class="btn" data-a="replay">↺ Replay Level ' + r.level.id + '</button>' +
        (!hasNext ? '<button class="btn primary" data-a="first">Play from Level 1</button>' : '') +
        '</div>' +
        (hasNext ? '<p class="unlock">🔓 Level ' + (r.level.id + 1) + ' unlocked and saved.</p>' : '') +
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
