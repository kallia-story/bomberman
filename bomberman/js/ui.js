/* DOM HUD + overlay sync. Reads state only. */
'use strict';
const UI = { livesShown: -1 };
function uiSync(S) {
  document.getElementById('menu').hidden = S.phase !== 'menu';
  document.getElementById('game').hidden = S.phase === 'menu';
  document.getElementById('hud-time').textContent = Math.ceil(S.timeLeftMs / 1000);
  document.getElementById('hud-score').textContent = S.score;
  document.getElementById('hud-bombs').textContent = '×' + (C.MAX_BOMBS - S.bombs.length);
  document.getElementById('hud-blast').textContent = '×' + S.player.blast;
  if (UI.livesShown !== S.lives) {
    UI.livesShown = S.lives;
    const box = document.getElementById('hud-lives');
    box.innerHTML = '';
    for (let i = 0; i < S.lives; i++) {
      const im = document.createElement('img');
      im.className = 'pix'; im.src = 'materials/player_front1.png';
      im.width = 27; im.height = 36; im.alt = '';
      box.appendChild(im);
    }
  }
  const helpHost = S.phase === 'menu'
    ? document.getElementById('menu') : document.getElementById('stage');
  const ovHelp = document.getElementById('ov-help');
  if (ovHelp.parentNode !== helpHost) helpHost.appendChild(ovHelp);
  document.getElementById('ov-pause').classList.toggle('show',
    S.phase === 'paused' && !S.helpOpen);
  document.getElementById('ov-help').classList.toggle('show', S.helpOpen);
  document.getElementById('ov-win').classList.toggle('show', S.phase === 'win');
  document.getElementById('ov-lose').classList.toggle('show', S.phase === 'gameover');
  if (S.phase === 'win') {
    const stars = document.getElementById('win-stars').children;
    for (let i = 0; i < stars.length; i++) stars[i].classList.toggle('off', i >= S.stars);
    document.getElementById('win-score').textContent = 'SCORE ' + S.score;
  }
  if (S.phase === 'gameover') {
    document.getElementById('lose-score').textContent = 'SCORE ' + S.score;
  }
}