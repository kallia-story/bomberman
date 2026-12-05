/* Keyboard + touch input into one shared held-state object. */
'use strict';
const Input = {
  held: { up: false, down: false, left: false, right: false, last: null },
  press: function (d) { Input.held[d] = true; Input.held.last = d; },
  release: function (d) { Input.held[d] = false; }
};
const KEY_DIR = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
};
const PREVENT = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
function handleKey(code, down) {
  if (KEY_DIR[code]) {
    if (down) Input.press(KEY_DIR[code]); else Input.release(KEY_DIR[code]);
    return;
  }
  if (!down) return;
  if (code === 'Space' || code === 'KeyX') Actions.bomb();
  else if (code === 'KeyP' || code === 'Escape') Actions.togglePause();
  else if (code === 'KeyH') Actions.toggleHelp();
  else if (code === 'Enter') Actions.enter();
}
function bindInput() {
  window.addEventListener('keydown', function (ev) {
    if (PREVENT.indexOf(ev.code) >= 0) ev.preventDefault();
    if (ev.repeat && !KEY_DIR[ev.code]) return;
    handleKey(ev.code, true);
  });
  window.addEventListener('keyup', function (ev) { handleKey(ev.code, false); });
  [['touch-up', 'up'], ['touch-down', 'down'],
   ['touch-left', 'left'], ['touch-right', 'right']].forEach(function (pair) {
    const el = document.getElementById(pair[0]);
    el.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); Input.press(pair[1]);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evt) {
      el.addEventListener(evt, function () { Input.release(pair[1]); });
    });
  });
  document.getElementById('touch-bomb').addEventListener('pointerdown', function (ev) {
    ev.preventDefault(); Actions.bomb();
  });
  document.getElementById('btn-play').addEventListener('click', Actions.start);
  document.getElementById('btn-menu-help').addEventListener('click', Actions.toggleHelp);
  document.getElementById('btn-pause').addEventListener('click', Actions.togglePause);
  document.getElementById('btn-help').addEventListener('click', Actions.toggleHelp);
  document.getElementById('btn-resume').addEventListener('click', Actions.resume);
  document.getElementById('btn-restart-p').addEventListener('click', function () { Actions.restart(); });
  document.getElementById('btn-close-help').addEventListener('click', Actions.toggleHelp);
  document.getElementById('btn-again').addEventListener('click', function () { Actions.restart(); });
  document.getElementById('btn-retry').addEventListener('click', function () { Actions.restart(); });
}