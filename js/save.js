// HSE Quest — progression + checkpoint saves in localStorage (no backend).
(function (H) {
  'use strict';
  const KEY = 'hseQuest.profile.v1';
  const DEFAULT = () => ({ unlocked: 1, medals: {}, best: {}, records: {}, ppeOwned: [], checkpoint: null, muted: false });

  const S = H.save = {
    profile: DEFAULT(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) S.profile = Object.assign(DEFAULT(), JSON.parse(raw));
      } catch (e) { S.profile = DEFAULT(); }
      return S.profile;
    },
    store() {
      try { localStorage.setItem(KEY, JSON.stringify(S.profile)); } catch (e) { /* storage blocked: play on without saving */ }
    },
    saveCheckpoint(level, cpIndex, snapshot) {
      S.profile.checkpoint = { level, cp: cpIndex, snapshot, at: Date.now() };
      S.store();
    },
    clearCheckpoint() { S.profile.checkpoint = null; S.store(); },
    completeLevel(level, medal, score, ppeOwned, extra) {
      const p = S.profile;
      const rank = { none: 0, bronze: 1, silver: 2, gold: 3 };
      if (!p.medals[level] || rank[medal] > rank[p.medals[level]]) p.medals[level] = medal;
      p.best[level] = Math.max(p.best[level] || 0, score);
      if (extra) {
        p.records = p.records || {};
        const r = p.records[level] || {};
        r.tokens = Math.max(r.tokens || 0, extra.tokens || 0);
        r.time = r.time ? Math.min(r.time, extra.time) : extra.time;
        p.records[level] = r;
      }
      p.unlocked = Math.max(p.unlocked, Math.min(level + 1, H.LEVELS.length - 1));
      p.ppeOwned = Array.from(new Set([...(p.ppeOwned || []), ...ppeOwned]));
      p.checkpoint = null;
      S.store();
    },
    reset() { S.profile = DEFAULT(); S.store(); }
  };
})(window.HSE);
