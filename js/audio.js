// HSE Quest — tiny synthesized sound effects (no audio files needed). M toggles mute.
(function (H) {
  'use strict';
  let ac = null;
  const A = H.audio = {
    muted: false,
    ensure() {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (C) ac = new C();
      }
      if (ac && ac.state === 'suspended') ac.resume();
    },
    tone(freq, dur, type = 'square', vol = 0.06, slide = 0, delay = 0) {
      if (A.muted || !ac) return;
      const t0 = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },
    play(name) {
      switch (name) {
        case 'jump': A.tone(380, 0.12, 'square', 0.04, 260); break;
        case 'pickup': A.tone(880, 0.08, 'square', 0.05); A.tone(1320, 0.12, 'square', 0.05, 0, 0.07); break;
        case 'correct': A.tone(660, 0.1, 'triangle', 0.08); A.tone(990, 0.18, 'triangle', 0.08, 0, 0.09); break;
        case 'wrong': A.tone(220, 0.25, 'sawtooth', 0.05, -80); break;
        case 'checkpoint': [523, 659, 784].forEach((f, i) => A.tone(f, 0.12, 'triangle', 0.07, 0, i * 0.09)); break;
        case 'incident': A.tone(300, 0.45, 'sawtooth', 0.07, -220); break;
        case 'alarm': for (let i = 0; i < 4; i++) A.tone(i % 2 ? 620 : 880, 0.22, 'square', 0.04, 0, i * 0.24); break;
        case 'complete': [523, 659, 784, 1046].forEach((f, i) => A.tone(f, 0.2, 'triangle', 0.08, 0, i * 0.13)); break;
        case 'click': A.tone(520, 0.04, 'square', 0.03); break;
        case 'gate': A.tone(160, 0.4, 'triangle', 0.07, 120); break;
        case 'coin': A.tone(1180, 0.05, 'square', 0.035); A.tone(1760, 0.09, 'square', 0.035, 0, 0.05); break;
        case 'nearmiss': A.tone(140, 0.18, 'square', 0.07, -60); A.tone(520, 0.12, 'sawtooth', 0.04, -200, 0.05); break;
        case 'land': A.tone(90, 0.08, 'triangle', 0.08, -30); break;
        case 'beep': A.tone(1250, 0.08, 'square', 0.02); break;
        case 'clang': A.tone(1900, 0.07, 'square', 0.03, -600); A.tone(950, 0.16, 'triangle', 0.04, -300, 0.03); break;
        case 'streak': [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, 0.08, 'square', 0.04, 0, i * 0.05)); break;
      }
    },
    toggle() { A.muted = !A.muted; return A.muted; }
  };
})(window.HSE);
