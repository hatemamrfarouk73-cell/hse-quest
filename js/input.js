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
  const padDown = {}, padPrev = {};
  const visibleButtons = (root) => Array.from(root.querySelectorAll('button')).filter((b) => !b.disabled && b.offsetParent !== null);
  const key = (code) => document.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));

  const I = H.input = {
    enabled: true,
    isDown(a) { return !!down[a] || !!touchDown[a] || !!padDown[a]; },
    // Gamepad (standard mapping): stick/D-pad move, A jump, X/B interact, RB/RT/LB sprint, Start pause, Select sound.
    // When a menu or dialog is open: D-pad/stick move focus, A selects, B goes back, Start resumes.
    poll() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let gp = null;
      for (const p of pads) if (p && p.connected) { gp = p; break; }
      for (const k in padDown) padDown[k] = false;
      if (!gp) return;
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const cur = {
        left: ax < -0.4 || b(14), right: ax > 0.4 || b(15), up: ay < -0.5 || b(12), down: ay > 0.5 || b(13),
        jump: b(0), back: b(1), interact: b(2) || b(3) || b(1), sprint: b(4) || b(5) || b(6) || b(7), pause: b(9), mute: b(8)
      };
      const edge = (k) => cur[k] && !padPrev[k];
      const ov = document.getElementById('overlay');
      if (ov && !ov.classList.contains('hidden')) {
        const list = visibleButtons(ov);
        const move = (d) => {
          if (!list.length) return;
          let i = list.indexOf(document.activeElement);
          i = i < 0 ? 0 : (i + d + list.length) % list.length;
          list.forEach((x) => x.classList.remove('pad-focus'));
          list[i].focus({ preventScroll: false }); list[i].classList.add('pad-focus');
        };
        if (edge('up') || edge('left')) move(-1);
        if (edge('down') || edge('right')) move(1);
        if (edge('jump')) {
          const a = document.activeElement;
          if (a && a.tagName === 'BUTTON' && ov.contains(a) && !a.disabled) a.click(); else key('Enter');
        }
        if (edge('back')) key('Escape');
        if (edge('pause')) key('Escape');
      } else {
        for (const k of ['left', 'right', 'jump', 'sprint', 'interact']) padDown[k] = cur[k];
        for (const k of ['jump', 'interact', 'pause', 'mute']) if (edge(k)) pressed[k] = true;
      }
      Object.assign(padPrev, cur);
    },
    wasPressed(a) { return !!pressed[a]; },
    endFrame() { for (const k in pressed) delete pressed[k]; },
    clear() {
      for (const k in down) delete down[k];
      for (const k in touchDown) delete touchDown[k];
      for (const k in padDown) delete padDown[k];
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
      // Ghost-click guard: a tap on E can open a dialog under the finger, and the phone then sends a
      // click to that spot (e.g. "Step back"). Ignore clicks that arrive right after a touch-button press.
      I.lastTouch = -1e9;
      document.addEventListener('click', (e) => {
        if (performance.now() - I.lastTouch < 450 && !(e.target.closest && e.target.closest('[data-act]'))) { e.preventDefault(); e.stopPropagation(); }
      }, true);

      // On-screen touch buttons: <button data-act="left"> etc.
      document.querySelectorAll('[data-act]').forEach((btn) => {
        const a = btn.dataset.act;
        const on = (e) => { e.preventDefault(); I.lastTouch = performance.now(); if (!touchDown[a]) pressed[a] = true; touchDown[a] = true; btn.classList.add('on'); };
        const off = (e) => { e.preventDefault(); I.lastTouch = performance.now(); touchDown[a] = false; btn.classList.remove('on'); };
        btn.addEventListener('pointerdown', on);
        btn.addEventListener('pointerup', off);
        btn.addEventListener('pointercancel', off);
        btn.addEventListener('pointerleave', off);
      });
    }
  };
})(window.HSE);
