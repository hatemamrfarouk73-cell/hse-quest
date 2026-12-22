// HSE Quest — mission state, scoring, safety rating, medals, debrief and checkpoint snapshots.
// Scoring rewards safe decisions and thorough inspection; time is a small capped bonus only.
(function (H) {
  'use strict';

  const PTS = {
    ppe: [50, 10], ppeBonus: [100, 25], bonusNote: [150, 0],
    identifyFirst: [100, 20], controlFirst: [150, 30], stageRetry: [25, 5],
    task: [250, 60], checkpoint: [50, 10], timed: [200, 50], complete: [500, 100],
    token: [10, 1], allTokens: [300, 50]
  };
  const PENALTY = { wrong: 5, incident: 15, missedHazard: 8, nearMiss: 3 };
  // Safe-decision streak: consecutive first-try answers multiply decision points.
  const streakMult = (n) => (n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1.5 : 1);
  H.PTS = PTS;

  const M = H.Mission = {
    newState(level, profile) {
      const ppe = new Set();
      if (level.carryPPE && profile) (profile.ppeOwned || []).forEach((p) => ppe.add(p));
      return {
        levelId: level.id, score: 0, xp: 0, lives: H.CFG.LIVES, time: 0,
        ppe, carried: Array.from(ppe), hazards: {}, tasks: {}, bonuses: [], cpsReached: [0], cpIndex: 0,
        decisions: { total: 0, firstTry: 0 }, wrongLog: [], incidents: [], penalty: 0,
        fireStarted: false, timed: { active: false, left: 0, done: false, success: false },
        tokens: [], nearMisses: [], streak: 0, bestStreak: 0
      };
    },
    add(state, pair, world, x, y, label) {
      state.score += pair[0]; state.xp += pair[1];
      if (world && label !== false) world.popup(x, y, '+' + pair[0] + (label ? ' ' + H.tr(label) : ''), '#ffd43b');
    },
    // A decision stage was resolved. wrongPicks = wrong options chosen before the right one.
    recordStage(state, context, stage, wrongPicks) {
      state.decisions.total += 1;
      if (!wrongPicks.length) state.decisions.firstTry += 1;
      for (const w of wrongPicks) {
        state.penalty += PENALTY.wrong;
        state.wrongLog.push({ context, q: stage.q, chosen: w.t, correct: M.correctText(stage), why: w.why || stage.why || '' });
      }
    },
    correctText(stage) {
      if (stage.kind === 'choice') return stage.options.find((o) => o.ok).t;
      if (stage.kind === 'sequence') return stage.steps.map(H.tr).join(H.isAr() ? ' ← ' : ' → ');
      return stage.options.filter((o) => o.ok).map((o) => H.tr(o.t)).join('; ');
    },
    streakMult,
    // Update the streak after a decision stage; returns the multiplier earned by this stage.
    bumpStreak(state, firstTry) {
      if (!firstTry) { state.streak = 0; return 1; }
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      return streakMult(state.streak);
    },
    recordNearMiss(state, type, zone) {
      state.penalty += PENALTY.nearMiss;
      state.nearMisses.push({ type, zone });
      state.score = Math.max(0, state.score - 50);
    },
    recordIncident(state, cause, lesson, zone) {
      state.penalty += PENALTY.incident;
      state.incidents.push({ cause, lesson, zone });
      state.score = Math.max(0, state.score - 100);
      state.streak = 0;
    },
    accuracy(state) {
      return state.decisions.total ? Math.round(100 * state.decisions.firstTry / state.decisions.total) : 100;
    },
    rating(state, world, final) {
      let p = state.penalty;
      if (final) p += M.missedHazards(state, world).length * PENALTY.missedHazard;
      return Math.max(0, Math.min(100, 100 - p));
    },
    missedHazards(state, world) {
      return world.hazards.filter((h) => !(state.hazards[h.id] && state.hazards[h.id].controlled));
    },
    medal(rating, state) {
      if (rating >= 90 && state.incidents.length === 0) return 'gold';
      if (rating >= 75) return 'silver';
      if (rating >= 55) return 'bronze';
      return 'none';
    },
    finalize(state, world, level) {
      M.add(state, PTS.complete, null);
      const timeBonus = Math.max(0, Math.min(200, Math.round(200 - (state.time - 240) / 2)));
      state.score += timeBonus;
      const rating = M.rating(state, world, true);
      const medal = M.medal(rating, state);
      const missed = M.missedHazards(state, world).map((h) => ({
        name: H.HAZARDS[h.type].name, zone: level.zones[world.zoneAt(h.x)].name, lesson: H.HAZARDS[h.type].lesson
      }));
      const reported = world.hazards.length - missed.length;
      return {
        level, rating, medal, timeBonus, missed, reported,
        hazardsTotal: world.hazards.length,
        tasksDone: world.tasks.filter((t) => t.done).length, tasksTotal: world.tasks.length,
        ppe: level.requiredPPE.filter((p) => state.ppe.has(p)).length, ppeTotal: level.requiredPPE.length,
        bonusPPE: state.ppe.has('hearing') && !level.requiredPPE.includes('hearing'),
        accuracy: M.accuracy(state), decisions: state.decisions,
        wrong: state.wrongLog, incidents: state.incidents,
        checkpoints: state.cpsReached.length - 1, checkpointsTotal: level.checkpoints.length - 1,
        time: state.time, score: state.score, xp: state.xp, timed: state.timed,
        notes: state.bonuses.length, notesTotal: level.bonuses.length,
        tokens: state.tokens.length, tokensTotal: (level.tokens || []).length,
        nearMisses: state.nearMisses, bestStreak: state.bestStreak
      };
    },
    snapshot(state, cpIndex) {
      const s = JSON.parse(JSON.stringify(Object.assign({}, state, { ppe: Array.from(state.ppe) })));
      s.cpIndex = cpIndex;
      s.timed = { active: false, left: 0, done: state.timed.done, success: state.timed.success };
      return s;
    },
    restore(snap) {
      const s = JSON.parse(JSON.stringify(snap));
      s.ppe = new Set(s.ppe);
      s.tokens = s.tokens || []; s.nearMisses = s.nearMisses || [];
      s.streak = s.streak || 0; s.bestStreak = s.bestStreak || 0;
      return s;
    }
  };
})(window.HSE);
