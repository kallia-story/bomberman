/* window.BOMBER_DEBUG — PLAN.md debug contract (plus additive state getter
   and key(code,down) simulator required by the developer skill). */
'use strict';
window.BOMBER_DEBUG = { version: 1, assetsReady: false };
function snapshot(S) {
  const grid = [];
  for (let r = 0; r < C.ROWS; r++) {
    let line = '';
    for (let c = 0; c < C.COLS; c++) {
      line += S.grid[r][c] === 1 ? '#' : S.grid[r][c] === 2 ? 'X' : '.';
    }
    grid.push(line.split(''));
  }
  function put(col, row, ch) {
    if (row >= 0 && row < C.ROWS && col >= 0 && col < C.COLS) grid[row][col] = ch;
  }
  if (S.door.revealed) put(S.door.col, S.door.row, 'D');
  S.powers.forEach(function (p) { put(p.col, p.row, 'o'); });
  S.fires.forEach(function (f) { put(f.col, f.row, '*'); });
  S.bombs.forEach(function (b) { put(b.col, b.row, 'B'); });
  S.enemies.forEach(function (e) {
    if (e.alive) { const t = tileOf(e); put(t.col, t.row, 'E'); }
  });
  if (S.player.alive) { const t = tileOf(S.player); put(t.col, t.row, 'P'); }
  const pt = tileOf(S.player);
  return {
    phase: S.phase,
    timeLeft: Math.round(S.timeLeftMs / 100) / 10,
    score: S.score, lives: S.lives,
    player: {
      col: pt.col, row: pt.row,
      px: Math.round(S.player.px * 10) / 10, py: Math.round(S.player.py * 10) / 10,
      facing: S.player.facing, alive: S.player.alive,
      blast: S.player.blast, invulnMs: Math.round(S.player.invulnMs)
    },
    bombs: S.bombs.map(function (b) {
      return { col: b.col, row: b.row, fuseLeft: Math.round(b.fuseMs) };
    }),
    fires: S.fires.map(function (f) {
      return { col: f.col, row: f.row, ttl: Math.round(f.ttl) };
    }),
    enemies: S.enemies.map(function (e) {
      const t = tileOf(e);
      return { id: e.id, col: t.col, row: t.row, alive: e.alive };
    }),
    bricks: countBricks(S),
    powers: S.powers.map(function (p) { return { col: p.col, row: p.row }; }),
    door: {
      col: S.door.col, row: S.door.row,
      revealed: S.door.revealed, open: S.door.open
    },
    grid: grid.map(function (row) { return row.join(''); })
  };
}
function installDebug() {
  const D = window.BOMBER_DEBUG;
  D.assetsReady = true;
  D.getState = function () { return snapshot(World.S); };
  D.press = Input.press;
  D.release = Input.release;
  D.bomb = Actions.bomb;
  D.start = Actions.start;
  D.pause = Actions.pause;
  D.resume = Actions.resume;
  D.restart = Actions.restart;
  D.key = function (code, down) { handleKey(code, down); };
  D.fastForward = function (ms) {
    const steps = Math.floor(ms / C.DT_MS);
    for (let i = 0; i < steps; i++) {
      if (World.S.phase !== 'playing') break;
      update(World.S, C.DT_MS, Input.held);
    }
  };
  Object.defineProperty(D, 'state', { get: function () { return D.getState(); } });
}