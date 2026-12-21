// HSE Quest — keyboard + touch input. Actions, not keys, are queried by the game.
(function (H) {
  'use strict';
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyE: 'interact',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
    Enter: 'confirm', NumpadEnter: 'confirm'
  };
  const down = {}, pressed = {};
  const touchDown = {};

  const I = H.input = {
    enabled: true,
    isDown(a) { return !!down[a] || !!touchDown[a]; },
    wasPressed(a) { return !!pressed[a]; },
    endFrame() { for (const k in pressed) delete pressed[k]; },
    clear() {
      for (const k in down) delete down[k];
      for (const k in touchDown) delete touchDown[k];
      I.endFrame();
    },
    press(a) { pressed[a] = true; },
    init() {
      window.addEventListener('keydown', (e) => {
        const a = KEYMAP[e.code];
        if (!a) return;
        // Keep arrows/space from scrolling the page while playing.
        if (['jump', 'left', 'right'].includes(a) || e.code === 'Space') e.preventDefault();
        if (!e.repeat) pressed[a] = true;
        down[a] = true;
      });
      window.addEventListener('keyup', (e) => {
        const a = KEYMAP[e.code];
        if (a) down[a] = false;
      });
      window.addEventListener('blur', () => I.clear());

      // On-screen touch buttons: <button data-act="left"> etc.
      document.querySelectorAll('[data-act]').forEach((btn) => {
        const a = btn.dataset.act;
        const on = (e) => { e.preventDefault(); if (!touchDown[a]) pressed[a] = true; touchDown[a] = true; btn.classList.add('on'); };
        const off = (e) => { e.preventDefault(); touchDown[a] = false; btn.classList.remove('on'); };
        btn.addEventListener('pointerdown', on);
        btn.addEventListener('pointerup', off);
        btn.addEventListener('pointercancel', off);
        btn.addEventListener('pointerleave', off);
      });
    }
  };
})(window.HSE);
