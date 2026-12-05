/* Simulation: pure-ish update step + small helpers + phase actions. */
'use strict';
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

function heldDir(held) {
  if (held.last && held[held.last]) return held.last;
  for (const d of ['up', 'down', 'left', 'right']) if (held[d]) return d;
  return null;
}

function killPlayer(S) {
  const p = S.player;
  if (!p.alive || p.invulnMs > 0) return;
  p.alive = false; p.deathMs = 0; p.moving = false;
  S.lives -= 1;
  if (S.lives <= 0) S.phase = 'gameover';
}
function killEnemy(S, e) {
  if (!e.alive) return;
  e.alive = false; e.deathMs = 0;
  S.score += C.SCORE_ENEMY;
}
function respawn(S) {
  const p = S.player;
  p.alive = true; p.deathMs = 0; p.invulnMs = C.INVULN_MS;
  p.px = centerX(C.SPAWN.col); p.py = centerY(C.SPAWN.row);
  p.facing = 'down'; p.animMs = 0;
}

function movePlayerAxis(S, p, dir, dist) {
  const h = C.PLAYER_HALF;
  if (dir === 'left' || dir === 'right') {
    const cy = centerY(rowOf(p.py));
    if (Math.abs(p.py - cy) <= C.SNAP_PX) p.py = cy;
    const sign = dir === 'right' ? 1 : -1;
    let nx = p.px + sign * dist;
    const lead = nx + sign * h;
    const c = colOf(lead);
    const r1 = rowOf(p.py - h), r2 = rowOf(p.py + h);
    if (playerSolid(S, c, r1) || playerSolid(S, c, r2)) {
      nx = dir === 'right'
        ? C.BOARD_X + c * C.TILE - h - 0.01
        : C.BOARD_X + (c + 1) * C.TILE + h + 0.01;
    }
    const moved = Math.abs(nx - p.px) > 0.01;
    p.px = nx; return moved;
  }
  const cx = centerX(colOf(p.px));
  if (Math.abs(p.px - cx) <= C.SNAP_PX) p.px = cx;
  const sign = dir === 'down' ? 1 : -1;
  let ny = p.py + sign * dist;
  const lead = ny + sign * h;
  const r = rowOf(lead);
  const c1 = colOf(p.px - h), c2 = colOf(p.px + h);
  if (playerSolid(S, c1, r) || playerSolid(S, c2, r)) {
    ny = dir === 'down'
      ? C.BOARD_Y + r * C.TILE - h - 0.01
      : C.BOARD_Y + (r + 1) * C.TILE + h + 0.01;
  }
  const moved = Math.abs(ny - p.py) > 0.01;
  p.py = ny; return moved;
}

function updatePlayer(S, dt, held) {
  const p = S.player;
  if (!p.alive) {
    p.deathMs += dt;
    if (p.deathMs >= C.DEATH_MS && S.lives > 0) respawn(S);
    return;
  }
  p.invulnMs = Math.max(0, p.invulnMs - dt);
  const dir = heldDir(held);
  if (!dir) { p.moving = false; p.animMs = 0; return; }
  p.facing = dir;
  p.moving = movePlayerAxis(S, p, dir, C.PLAYER_SPEED * dt / 1000);
  p.animMs = p.moving ? p.animMs + dt : 0;
}

function chooseEnemyDir(S, e) {
  const t = tileOf(e);
  const opts = [];
  for (const d in DIRS) {
    const c = t.col + DIRS[d][0], r = t.row + DIRS[d][1];
    if (!enemySolid(S, c, r)) opts.push(d);
  }
  if (!opts.length) return null;
  const fwd = opts.filter(function (d) { return d !== OPP[e.dir]; });
  const pool = fwd.length ? fwd : opts;
  return pool[Math.floor(Math.random() * pool.length)];
}

function updateEnemies(S, dt) {
  for (const e of S.enemies) {
    if (!e.alive) { e.deathMs += dt; continue; }
    e.animMs += dt;
    if (!e.target) {
      const d = chooseEnemyDir(S, e);
      if (!d) continue;
      const t = tileOf(e);
      e.from = t; e.dir = d;
      e.target = { col: t.col + DIRS[d][0], row: t.row + DIRS[d][1] };
    }
    // abort transit if the target became a bomb tile (never enter bombs)
    if (bombAt(S, e.target.col, e.target.row)) {
      const back = e.from;
      e.from = e.target; e.target = back;
      e.dir = OPP[e.dir] || e.dir;
    }
    const tx = centerX(e.target.col), ty = centerY(e.target.row);
    const step = C.ENEMY_SPEED * dt / 1000;
    const dx = tx - e.px, dy = ty - e.py;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist <= step) {
      e.px = tx; e.py = ty; e.target = null;
    } else if (dx) e.px += Math.sign(dx) * Math.min(step, Math.abs(dx));
    else e.py += Math.sign(dy) * Math.min(step, Math.abs(dy));
  }
  S.enemies = S.enemies.filter(function (e) {
    return e.alive || e.deathMs < C.DEATH_MS;
  });
}

function explodeBomb(S, b) {
  const tiles = crossTiles(S.grid, b.col, b.row, S.player.blast);
  for (const t of tiles) {
    if (S.grid[t.row][t.col] === 2) {
      S.grid[t.row][t.col] = 0;
      S.score += C.SCORE_BRICK;
      S.burns.push({ col: t.col, row: t.row, ms: 0 });
      const hid = S.hidden[t.row][t.col];
      if (hid === 'power') S.powers.push({ col: t.col, row: t.row });
      if (hid === 'door') S.door.revealed = true;
      S.hidden[t.row][t.col] = null;
    }
    const f = fireAt(S, t.col, t.row);
    if (f) f.ttl = C.FIRE_MS;
    else S.fires.push({ col: t.col, row: t.row, ttl: C.FIRE_MS });
    const other = bombAt(S, t.col, t.row);
    if (other && other !== b) other.fuseMs = 0; // chain reaction
  }
}

function updateBombs(S, dt) {
  for (const b of S.bombs) {
    b.fuseMs -= dt;
    if (fireAt(S, b.col, b.row)) b.fuseMs = 0;
    const t = tileOf(S.player);
    if (b.ownerPass && (t.col !== b.col || t.row !== b.row)) b.ownerPass = false;
  }
  let guard = 0;
  while (guard++ < C.COLS * C.ROWS) {
    const i = S.bombs.findIndex(function (b) { return b.fuseMs <= 0; });
    if (i < 0) break;
    const b = S.bombs.splice(i, 1)[0];
    explodeBomb(S, b);
  }
}

function updateFires(S, dt) {
  const p = S.player;
  const pt = tileOf(p);
  for (const f of S.fires) {
    f.ttl -= dt;
    if (p.alive && pt.col === f.col && pt.row === f.row) killPlayer(S);
    for (const e of S.enemies) {
      const et = tileOf(e);
      if (e.alive && et.col === f.col && et.row === f.row) killEnemy(S, e);
    }
  }
  S.fires = S.fires.filter(function (f) { return f.ttl > 0; });
}

function updateBurns(S, dt) {
  for (const b of S.burns) b.ms += dt;
  S.burns = S.burns.filter(function (b) { return b.ms < C.BURN_MS; });
}

function pickupPowers(S) {
  const t = tileOf(S.player);
  if (!S.player.alive) return;
  const i = S.powers.findIndex(function (pw) {
    return pw.col === t.col && pw.row === t.row;
  });
  if (i >= 0) {
    S.powers.splice(i, 1);
    S.player.blast = Math.min(C.BLAST_MAX, S.player.blast + 1);
    S.score += C.SCORE_POWER;
  }
}

function checkContact(S) {
  const p = S.player;
  if (!p.alive || p.invulnMs > 0) return;
  const pt = tileOf(p);
  for (const e of S.enemies) {
    const et = tileOf(e);
    if (e.alive && et.col === pt.col && et.row === pt.row) { killPlayer(S); return; }
  }
}

function checkWin(S) {
  const p = S.player;
  const t = tileOf(p);
  if (p.alive && S.door.revealed && S.door.open &&
      t.col === S.door.col && t.row === S.door.row) {
    S.score += Math.floor(S.timeLeftMs / 1000) * C.WIN_TIME_BONUS;
    S.stars = 1 + (S.score >= C.STAR2_SCORE ? 1 : 0) + (S.score >= C.STAR3_SCORE ? 1 : 0);
    S.phase = 'win';
  }
}

function update(S, dt, held) {
  if (S.phase !== 'playing') return;
  S.clock += dt;
  S.timeLeftMs -= dt;
  if (S.timeLeftMs <= 0) { S.timeLeftMs = 0; S.phase = 'gameover'; return; }
  updatePlayer(S, dt, held);
  updateEnemies(S, dt);
  updateBombs(S, dt);
  updateFires(S, dt);
  updateBurns(S, dt);
  pickupPowers(S);
  S.door.open = S.enemies.every(function (e) { return !e.alive; });
  checkContact(S);
  checkWin(S);
}

const Actions = {
  start: function () {
    if (World.S.phase === 'menu') World.S = newGame(randomSeed());
  },
  pause: function () {
    const S = World.S;
    if (S.phase === 'playing' && !S.helpOpen) S.phase = 'paused';
  },
  resume: function () {
    const S = World.S;
    if (S.phase === 'paused' && !S.helpOpen) S.phase = 'playing';
  },
  restart: function (seed) {
    const s = (typeof seed === 'number') ? seed
      : (seed && typeof seed.seed === 'number') ? seed.seed : randomSeed();
    World.S = newGame(s);
  },
  togglePause: function () {
    const S = World.S;
    if (S.helpOpen) return;
    if (S.phase === 'playing') Actions.pause();
    else if (S.phase === 'paused') Actions.resume();
  },
  toggleHelp: function () {
    const S = World.S;
    if (!S.helpOpen) {
      S.prevPhase = S.phase;
      if (S.phase === 'playing') S.phase = 'paused';
      S.helpOpen = true;
    } else {
      S.helpOpen = false;
      S.phase = S.prevPhase;
    }
  },
  bomb: function () {
    const S = World.S;
    if (S.phase !== 'playing' || !S.player.alive) return;
    if (S.bombs.length >= C.MAX_BOMBS) return;
    const t = tileOf(S.player);
    if (bombAt(S, t.col, t.row)) return;
    S.bombs.push({ col: t.col, row: t.row, fuseMs: C.FUSE_MS, ownerPass: true });
  },
  enter: function () {
    const ph = World.S.phase;
    if (ph === 'menu') Actions.start();
    else if (ph === 'win' || ph === 'gameover') Actions.restart();
  }
};