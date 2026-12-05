/* Constants, level generation, state factory, pure grid helpers. */
'use strict';
const C = {
  TILE: 36, COLS: 15, ROWS: 13,
  CANVAS_W: 570, CANVAS_H: 484, BOARD_X: 15, BOARD_Y: 8,
  PLAYER_SPEED: 144, ENEMY_SPEED: 72,
  FUSE_MS: 2500, FIRE_MS: 500, BURN_MS: 500, DEATH_MS: 600,
  INVULN_MS: 1500, TIME_LIMIT_S: 200, LIVES: 3, ENEMIES: 5,
  BLAST_BASE: 2, BLAST_MAX: 6, MAX_BOMBS: 1, SNAP_PX: 8,
  BRICK_DENSITY: 0.55, POWER_COUNT: 3,
  PLAYER_HALF: 14, DT_MS: 16, MAX_STEPS_PER_FRAME: 5, FRAME_CLAMP_MS: 100,
  SCORE_BRICK: 10, SCORE_ENEMY: 100, SCORE_POWER: 50, WIN_TIME_BONUS: 5,
  STAR2_SCORE: 600, STAR3_SCORE: 900,
  WALK_FRAME_MS: 120, ENEMY_FRAME_MS: 150, BOMB_FRAME_MS: 250,
  FIRE_FRAME_MS: 125, BURN_FRAME_MS: 100, DEAD_FRAME_MS: 100,
  ENEMY_DEAD_FRAME_MS: 150, BLINK_MS: 100, GLOW_MS: 500,
  MIN_COMPONENT: 60, MIN_BRICKS: 40,
  SPAWN: { col: 1, row: 1 },
  CORNERS: [[1, 1], [13, 1], [1, 11], [13, 11]],
  ENEMY_MIN_DIST: 8
};
const World = { S: null };

function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randomSeed() { return (Math.random() * 0xFFFFFFFF) >>> 0; }

function colOf(px) { return Math.floor((px - C.BOARD_X) / C.TILE); }
function rowOf(py) { return Math.floor((py - C.BOARD_Y) / C.TILE); }
function centerX(col) { return C.BOARD_X + col * C.TILE + C.TILE / 2; }
function centerY(row) { return C.BOARD_Y + row * C.TILE + C.TILE / 2; }
function inBounds(col, row) {
  return col >= 0 && row >= 0 && col < C.COLS && row < C.ROWS;
}
function tileOf(ent) { return { col: colOf(ent.px), row: rowOf(ent.py) }; }

function generateLevel(seed) {
  const rng = makeRng(seed);
  const grid = [];
  for (let r = 0; r < C.ROWS; r++) {
    const row = [];
    for (let c = 0; c < C.COLS; c++) {
      if (r === 0 || c === 0 || r === C.ROWS - 1 || c === C.COLS - 1) row.push(1);
      else if (r % 2 === 0 && c % 2 === 0) row.push(1);
      else row.push(rng() < C.BRICK_DENSITY ? 2 : 0);
    }
    grid.push(row);
  }
  C.CORNERS.forEach(function (cn) {
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      const c = cn[0] + d[0], r = cn[1] + d[1];
      if (inBounds(c, r) && grid[r][c] !== 1) grid[r][c] = 0;
    });
  });
  // open component reachable from the player spawn (no digging needed);
  // grow it by clearing adjacent bricks so enemies/door stay reachable
  function computeComp() {
    const set = new Set([C.SPAWN.col + ',' + C.SPAWN.row]);
    const q = [[C.SPAWN.col, C.SPAWN.row]];
    while (q.length) {
      const cn0 = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        const c = cn0[0] + d[0], r = cn0[1] + d[1], k = c + ',' + r;
        if (!inBounds(c, r) || set.has(k) || grid[r][c] !== 0) return;
        set.add(k); q.push([c, r]);
      });
    }
    return set;
  }
  let comp = computeComp();
  let guard = 0;
  while (comp.size < C.MIN_COMPONENT && countBricksGrid(grid) > C.MIN_BRICKS && guard++ < C.COLS * C.ROWS) {
    const edge = [];
    for (let r = 1; r < C.ROWS - 1; r++) for (let c = 1; c < C.COLS - 1; c++) {
      if (grid[r][c] !== 2) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) {
        return comp.has((c + d[0]) + ',' + (r + d[1]));
      })) edge.push([c, r]);
    }
    if (!edge.length) break;
    const pick = edge[Math.floor(rng() * edge.length)];
    grid[pick[1]][pick[0]] = 0;
    comp = computeComp();
  }
  // enemy spawns: mobile tiles inside the spawn component, far from player
  const candidates = [];
  for (let r = 1; r < C.ROWS - 1; r++) for (let c = 1; c < C.COLS - 1; c++) {
    if (grid[r][c] === 1 || !comp.has(c + ',' + r)) continue;
    if (Math.abs(c - C.SPAWN.col) + Math.abs(r - C.SPAWN.row) < C.ENEMY_MIN_DIST) continue;
    candidates.push([c, r]);
  }
  const spawns = [];
  function openCount(cn) {
    let open = 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      if (grid[cn[1] + d[1]] && grid[cn[1] + d[1]][cn[0] + d[0]] === 0) open++;
    });
    return open;
  }
  // tier 1: mobile tiles; tier 2: any component tile; tier 3: any floor tile
  const tiers = [
    function (cn) { return openCount(cn) >= 2; },
    function () { return true; },
    function () { return true; }
  ];
  for (let tier = 0; tier < tiers.length && spawns.length < C.ENEMIES; tier++) {
    const pool = tier < 2 ? candidates.slice() : allFloorTiles(grid);
    while (spawns.length < C.ENEMIES && pool.length) {
      const i = Math.floor(rng() * pool.length);
      const cn = pool.splice(i, 1)[0];
      if (spawns.some(function (sp) { return sp[0] === cn[0] && sp[1] === cn[1]; })) continue;
      if (tier === 0 && !tiers[0](cn)) continue;
      if (tier === 1 && !comp.has(cn[0] + ',' + cn[1])) continue;
      if (Math.abs(cn[0] - C.SPAWN.col) + Math.abs(cn[1] - C.SPAWN.row) < C.ENEMY_MIN_DIST) continue;
      // tier-3 fallback may clear bricks, but never below the PLAN minimum
      if (grid[cn[1]][cn[0]] === 2 && countBricksGrid(grid) <= C.MIN_BRICKS) continue;
      grid[cn[1]][cn[0]] = 0;
      spawns.push(cn);
    }
  }
  // hidden door + powers under distinct bricks
  const bricks = [];
  for (let r = 1; r < C.ROWS - 1; r++) for (let c = 1; c < C.COLS - 1; c++) {
    if (grid[r][c] === 2) bricks.push([c, r]);
  }
  for (let i = bricks.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = bricks[i]; bricks[i] = bricks[j]; bricks[j] = t;
  }
  const hidden = [];
  for (let r = 0; r < C.ROWS; r++) hidden.push(new Array(C.COLS).fill(null));
  // door under a brick touching the spawn component so it is revealable
  let doorIdx = 0;
  for (let i = 0; i < bricks.length; i++) {
    const b = bricks[i];
    const touch = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) {
      return comp.has((b[0] + d[0]) + ',' + (b[1] + d[1]));
    });
    if (touch) { doorIdx = i; break; }
  }
  const doorAt = bricks[doorIdx];
  bricks.splice(doorIdx, 1);
  hidden[doorAt[1]][doorAt[0]] = 'door';
  for (let i = 0; i < C.POWER_COUNT; i++) {
    const p = bricks[i];
    hidden[p[1]][p[0]] = 'power';
  }
  return {
    grid: grid, hidden: hidden, spawns: spawns,
    door: { col: doorAt[0], row: doorAt[1], revealed: false, open: false }
  };
}

function newGame(seed) {
  const lvl = generateLevel(seed);
  return {
    phase: 'playing', seed: seed, clock: 0,
    grid: lvl.grid, hidden: lvl.hidden, door: lvl.door,
    powers: [], bombs: [], fires: [], burns: [],
    enemies: lvl.spawns.map(function (cn, i) {
      return {
        id: i, px: centerX(cn[0]), py: centerY(cn[1]),
        dir: null, from: { col: cn[0], row: cn[1] }, target: null,
        alive: true, deathMs: 0, animMs: 0
      };
    }),
    player: {
      px: centerX(C.SPAWN.col), py: centerY(C.SPAWN.row),
      facing: 'down', alive: true, deathMs: 0, invulnMs: 0,
      blast: C.BLAST_BASE, animMs: 0, moving: false
    },
    lives: C.LIVES, score: 0, timeLeftMs: C.TIME_LIMIT_S * 1000,
    stars: 0, helpOpen: false, prevPhase: null
  };
}

function bombAt(S, col, row) {
  return S.bombs.find(function (b) { return b.col === col && b.row === row; }) || null;
}
function fireAt(S, col, row) {
  return S.fires.find(function (f) { return f.col === col && f.row === row; }) || null;
}
function floorAt(S, col, row) { return inBounds(col, row) && S.grid[row][col] === 0; }
function playerSolid(S, col, row) {
  if (!inBounds(col, row) || S.grid[row][col] !== 0) return true;
  const b = bombAt(S, col, row);
  return !!b && !b.ownerPass;
}
function enemySolid(S, col, row) {
  return !inBounds(col, row) || S.grid[row][col] !== 0 || !!bombAt(S, col, row);
}
/* Pure cross-shape blast footprint: walls stop, first brick included then stops. */
function crossTiles(grid, col, row, blast) {
  const out = [{ col: col, row: row }];
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
    for (let i = 1; i <= blast; i++) {
      const c = col + d[0] * i, r = row + d[1] * i;
      if (!inBounds(c, r) || grid[r][c] === 1) break;
      out.push({ col: c, row: r });
      if (grid[r][c] === 2) break;
    }
  });
  return out;
}
function allFloorTiles(grid) {
  const out = [];
  for (let r = 1; r < C.ROWS - 1; r++) for (let c = 1; c < C.COLS - 1; c++) {
    if (grid[r][c] !== 1) out.push([c, r]);
  }
  return out;
}
function countBricksGrid(grid) {
  let n = 0;
  for (let r = 0; r < C.ROWS; r++) for (let c = 0; c < C.COLS; c++) {
    if (grid[r][c] === 2) n++;
  }
  return n;
}
function countBricks(S) {
  let n = 0;
  for (let r = 0; r < C.ROWS; r++) for (let c = 0; c < C.COLS; c++) {
    if (S.grid[r][c] === 2) n++;
  }
  return n;
}