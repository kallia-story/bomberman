/* CLI QA suite — drives the game through window.BOMBER_DEBUG (PLAN.md contract).
   Run: npm test  (node --test tests/)
   Black-box tests use only the debug contract; tests marked WHITE-BOX inject
   scenarios via the global World object (documented in TEST_PLAN.md). */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const CHROME = process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SEED = 20261201;

let server, browser, page;
const pageErrors = [];
const consoleErrors = [];

before(async () => {
  server = await startServer();
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,900']
  });
  page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  await page.goto(server.url, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady === true', { timeout: 15000 });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await server.close();
});

/* Run a synchronous scenario inside the page (no rAF drift mid-scenario). */
const sim = (fn, ...args) => page.evaluate(fn, ...args);
const state = () => sim(() => window.BOMBER_DEBUG.getState());
/* Let the rAF loop paint DOM (uiSync) after a real click. */
const settle = (ms = 150) => new Promise((r) => setTimeout(r, ms));

/* ---------- M1: boot, assets, board ---------- */

test('T1.1 assets loaded, every sprite has pixels', async () => {
  const bad = await sim(() => Object.entries(IMG)
    .filter(([, im]) => !(im.naturalWidth > 0)).map(([n]) => n));
  assert.deepEqual(bad, []);
});

test('T1.2 grid 13x15, border walls, even/even pillars', async () => {
  await sim((s) => window.BOMBER_DEBUG.restart(s), SEED);
  const g = (await state()).grid;
  assert.equal(g.length, 13);
  for (const row of g) assert.equal(row.length, 15);
  for (let c = 0; c < 15; c++) { assert.equal(g[0][c], '#'); assert.equal(g[12][c], '#'); }
  for (let r = 0; r < 13; r++) { assert.equal(g[r][0], '#'); assert.equal(g[r][14], '#'); }
  for (let r = 2; r < 12; r += 2) for (let c = 2; c < 14; c += 2) assert.equal(g[r][c], '#');
});

test('T1.3 brick count within 40..80 across 25 seeds, spawn cleared', async () => {
  const counts = await sim(() => {
    const out = [];
    for (let s = 1; s <= 25; s++) {
      window.BOMBER_DEBUG.restart(s);
      const st = window.BOMBER_DEBUG.getState();
      out.push({ seed: s, bricks: st.bricks, spawn: [st.grid[1][1], st.grid[1][2], st.grid[2][1]] });
    }
    return out;
  });
  for (const c of counts) {
    assert.ok(c.bricks >= 40 && c.bricks <= 80, `seed ${c.seed}: bricks=${c.bricks}`);
    assert.ok(c.spawn[0] === '.' || c.spawn[0] === 'P'); // 'P' = player overlay at spawn
    assert.deepEqual(c.spawn.slice(1), ['.', '.']);
  }
});

test('T1.4 canvas backing store is exactly 570x484', async () => {
  const dim = await sim(() => {
    const cv = document.getElementById('board');
    return { w: cv.width, h: cv.height };
  });
  assert.deepEqual(dim, { w: 570, h: 484 });
});

/* ---------- M2: movement & collision ---------- */

test('T2.1 right 500ms moves ~72px, release stops motion', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const x0 = D.getState().player.px;
    D.press('right'); D.fastForward(500);
    const x1 = D.getState().player.px;
    const facing = D.getState().player.facing;
    D.release('right'); D.fastForward(200);
    const x2 = D.getState().player.px;
    return { dx: x1 - x0, facing, drift: Math.abs(x2 - x1) };
  }, SEED);
  assert.ok(Math.abs(r.dx - 72) <= 4, `dx=${r.dx}`);
  assert.equal(r.facing, 'right');
  assert.ok(r.drift < 0.5, `drift=${r.drift}`);
});

test('T2.2 border blocks: 2000ms up never leaves row>=1 or enters solid', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    D.press('up');
    let minRow = 99, solid = 0;
    for (let i = 0; i < 125; i++) {
      D.fastForward(16);
      const st = D.getState();
      minRow = Math.min(minRow, st.player.row);
      const ch = st.grid[st.player.row][st.player.col];
      if (ch === '#' || ch === 'X') solid++;
    }
    D.release('up');
    return { minRow, solid };
  }, SEED);
  assert.ok(r.minRow >= 1);
  assert.equal(r.solid, 0);
});

test('T2.3 WHITE-BOX walking into a brick never enters it or destroys it', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const st = D.getState();
    // find a floor tile with a brick to its right, teleport player there
    let spot = null;
    for (let row = 1; row < 12 && !spot; row++)
      for (let col = 1; col < 13 && !spot; col++)
        if (st.grid[row][col] === '.' && st.grid[row][col + 1] === 'X') spot = { col, row };
    World.S.player.px = 15 + spot.col * 36 + 18;
    World.S.player.py = 8 + spot.row * 36 + 18;
    const before = D.getState().bricks;
    D.press('right'); D.fastForward(800); D.release('right');
    const after = D.getState();
    return { before, bricks: after.bricks, col: after.player.col, spotCol: spot.col, row: after.player.row, spotRow: spot.row };
  }, SEED);
  assert.equal(r.bricks, r.before);
  assert.equal(r.row, r.spotRow);
  assert.ok(r.col <= r.spotCol, `player entered brick col ${r.col} > ${r.spotCol}`);
});

test('T2.4 touch d-pad produces same displacement as keyboard', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const x0 = D.getState().player.px;
    document.getElementById('touch-right')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    D.fastForward(500);
    const x1 = D.getState().player.px;
    document.getElementById('touch-right')
      .dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    return { dx: x1 - x0 };
  }, SEED);
  assert.ok(Math.abs(r.dx - 72) <= 4, `dx=${r.dx}`);
});

/* ---------- M3: bombs, explosions, death ---------- */

test('T3.1 bomb placed at player tile; MAX_BOMBS=1 enforced', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    D.bomb();
    const a = D.getState();
    D.bomb();
    const b = D.getState();
    return { n1: a.bombs.length, at: a.bombs[0], p: { col: a.player.col, row: a.player.row }, n2: b.bombs.length };
  }, SEED);
  assert.equal(r.n1, 1);
  assert.equal(r.at.col, r.p.col);
  assert.equal(r.at.row, r.p.row);
  assert.equal(r.n2, 1);
});

test('T3.2 blast clears bricks in cross, fires expire after ~500ms', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    // move to open floor away from border for a full cross: (3,1) area
    const before = D.getState();
    D.bomb();
    const b = D.getState().bombs[0];
    // expected brick hits from pre-blast grid, walls stop, first brick included
    const g = before.grid;
    let expect = 0;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let i = 1; i <= 2; i++) {
        const c = b.col + dc * i, rr = b.row + dr * i;
        const ch = g[rr] && g[rr][c];
        if (!ch || ch === '#') break;
        if (ch === 'X') { expect++; break; }
      }
    }
    D.fastForward(2600);
    const mid = D.getState();
    const fires = mid.fires.length;
    const destroyed = before.bricks - mid.bricks;
    D.fastForward(600);
    const end = D.getState();
    return { fires, destroyed, expect, left: end.fires.length, score: mid.score };
  }, SEED);
  assert.ok(r.fires >= 3, `fires=${r.fires}`);
  assert.equal(r.destroyed, r.expect);
  assert.equal(r.left, 0);
  assert.ok(r.score >= r.expect * 10);
});

test('T3.3 WHITE-BOX chain reaction: adjacent bomb detonates in same window', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    D.bomb();
    const b = D.getState().bombs[0];
    // inject a second bomb on a neighbouring floor tile (bypasses MAX_BOMBS)
    const g = D.getState().grid;
    let spot = null;
    for (const [dc, dr] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const c = b.col + dc, rr = b.row + dr;
      if (g[rr] && g[rr][c] === '.') { spot = { col: c, row: rr }; break; }
    }
    World.S.bombs.push({ col: spot.col, row: spot.row, fuseMs: 2500, ownerPass: false });
    // step player off both tiles so we observe fires, not death
    World.S.player.px = 15 + 1 * 36 + 18; World.S.player.py = 8 + 11 * 36 + 18;
    D.fastForward(2600);
    const st = D.getState();
    const hit = (t) => st.fires.some((f) => f.col === t.col && f.row === t.row);
    return { both: hit(b) && hit(spot), n: st.fires.length };
  }, SEED);
  assert.ok(r.both, 'chain did not cover both bomb centers');
  assert.ok(r.n >= 6);
});

test('T3.4 standing in own blast: life lost, death anim, respawn with invuln', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    D.bomb();
    D.fastForward(2600);
    const dead = D.getState();
    D.fastForward(700);
    const back = D.getState();
    return {
      lives: dead.lives, alive: dead.player.alive,
      respawn: { col: back.player.col, row: back.player.row, alive: back.player.alive, invuln: back.player.invulnMs }
    };
  }, SEED);
  assert.equal(r.lives, 2);
  assert.equal(r.alive, false);
  assert.deepEqual({ col: r.respawn.col, row: r.respawn.row }, { col: 1, row: 1 });
  assert.equal(r.respawn.alive, true);
  assert.ok(r.respawn.invuln > 0);
});

/* ---------- M4: enemies ---------- */

test('T4.1 five enemies wander, never inside solid tiles', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const start = D.getState().enemies.map((e) => `${e.col},${e.row}`);
    let solid = 0;
    for (let i = 0; i < 20; i++) {
      D.fastForward(150);
      const st = D.getState();
      for (const e of st.enemies) {
        const ch = st.grid[e.row][e.col];
        if (ch === '#' || ch === 'X') solid++;
      }
    }
    const end = D.getState().enemies.map((e) => `${e.col},${e.row}`);
    const moved = end.filter((p, i) => p !== start[i]).length;
    return { n: start.length, moved, solid };
  }, SEED);
  assert.equal(r.n, 5);
  assert.ok(r.moved >= 3, `moved=${r.moved}`);
  assert.equal(r.solid, 0);
});

test('T4.2 WHITE-BOX enemy caught in fire dies, +100, removed after anim', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const e = World.S.enemies[0];
    const et = { col: Math.floor((e.px - 15) / 36), row: Math.floor((e.py - 8) / 36) };
    const g = D.getState().grid;
    let spot = null;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = et.col + dc, rr = et.row + dr;
      if (g[rr] && g[rr][c] === '.') { spot = { col: c, row: rr }; break; }
    }
    World.S.player.px = 15 + spot.col * 36 + 18;
    World.S.player.py = 8 + spot.row * 36 + 18;
    World.S.player.invulnMs = 1e9;
    const score0 = D.getState().score;
    D.bomb();
    World.S.bombs[0].fuseMs = 100; // detonate before the enemy can wander out
    D.fastForward(200);
    const mid = D.getState();
    const victim = mid.enemies.find((x) => x.id === 0);
    D.fastForward(700);
    const end = D.getState();
    return {
      dead: victim ? victim.alive : 'gone',
      gain: mid.score - score0,
      gone: !end.enemies.some((x) => x.id === 0)
    };
  }, SEED);
  assert.equal(r.dead, false);
  assert.ok(r.gain >= 100);
  assert.equal(r.gone, true);
});

test('T4.3 WHITE-BOX contact kills player once; invuln blocks second hit', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const e = World.S.enemies[0];
    const et = { col: Math.floor((e.px - 15) / 36), row: Math.floor((e.py - 8) / 36) };
    World.S.player.px = e.px; World.S.player.py = e.py;
    D.fastForward(32);
    const hit1 = D.getState().lives;
    D.fastForward(700); // respawn at spawn with invuln
    const e2 = World.S.enemies.find((x) => x.alive);
    World.S.player.px = e2.px; World.S.player.py = e2.py;
    D.fastForward(32);
    const hit2 = D.getState().lives;
    return { hit1, hit2, invuln: D.getState().player.invulnMs };
  }, SEED);
  assert.equal(r.hit1, 2);
  assert.equal(r.hit2, 2, 'invulnerability did not block second contact');
});

test('T4.4 enemies never occupy bomb or fire tiles over 10s', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    D.bomb();
    let violations = 0;
    for (let i = 0; i < 40; i++) {
      D.fastForward(250);
      const st = D.getState();
      for (const e of st.enemies) {
        if (!e.alive) continue;
        if (st.bombs.some((b) => b.col === e.col && b.row === e.row)) violations++;
        if (st.fires.some((f) => f.col === e.col && f.row === e.row)) violations++;
      }
      if (st.phase !== 'playing') break;
    }
    return { violations };
  }, SEED);
  assert.equal(r.violations, 0);
});

/* ---------- M5: power-ups, door, win & lose ---------- */

test('T5.1 WHITE-BOX revealed power-up: pickup raises blast, +50', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    World.S.powers.push({ col: 2, row: 1 });
    const before = D.getState();
    D.press('right'); D.fastForward(300); D.release('right');
    const after = D.getState();
    return {
      gone: after.powers.length === 0,
      blast0: before.player.blast, blast1: after.player.blast,
      gain: after.score - before.score
    };
  }, SEED);
  assert.equal(r.gone, true);
  assert.equal(r.blast1, r.blast0 + 1);
  assert.equal(r.gain, 50);
});

test('T5.2 WHITE-BOX door reveals under brick; stays shut while enemies live', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    const door = D.getState().door;
    const g = D.getState().grid;
    let spot = null;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = door.col + dc, rr = door.row + dr;
      if (g[rr] && g[rr][c] === '.') { spot = { col: c, row: rr }; break; }
    }
    World.S.player.px = 15 + spot.col * 36 + 18;
    World.S.player.py = 8 + spot.row * 36 + 18;
    World.S.player.invulnMs = 99999; // survive own blast for the assertion
    D.bomb();
    D.fastForward(2600);
    const st = D.getState();
    return { revealed: st.door.revealed, open: st.door.open, enemies: st.enemies.filter((e) => e.alive).length };
  }, SEED);
  assert.equal(r.revealed, true);
  assert.equal(r.open, false);
  assert.ok(r.enemies > 0);
});

test('T5.3 WHITE-BOX all enemies dead -> door opens -> stepping on it wins', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    World.S.door.revealed = true;
    World.S.enemies.forEach((e) => { e.alive = false; e.deathMs = 9999; });
    D.fastForward(32);
    const open = D.getState().door.open;
    const door = D.getState().door;
    const t0 = D.getState().timeLeft;
    const score0 = D.getState().score;
    World.S.player.px = 15 + door.col * 36 + 18;
    World.S.player.py = 8 + door.row * 36 + 18;
    D.fastForward(32);
    const st = D.getState();
    return { open, phase: st.phase, bonus: st.score - score0, expect: Math.floor(t0) * 5, stars: World.S.stars };
  }, SEED);
  assert.equal(r.open, true);
  assert.equal(r.phase, 'win');
  assert.ok(Math.abs(r.bonus - r.expect) <= 5, `bonus=${r.bonus} expect~${r.expect}`);
  assert.ok(r.stars >= 1 && r.stars <= 3);
});

test('T5.4 timeout with lives remaining -> gameover', async () => {
  const r = await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    World.S.player.invulnMs = 1e9; // isolate timeout from enemy contact
    D.fastForward(201000);
    const st = D.getState();
    return { phase: st.phase, lives: st.lives, timeLeft: st.timeLeft };
  }, SEED);
  assert.equal(r.phase, 'gameover');
  assert.equal(r.lives, 3);
  assert.equal(r.timeLeft, 0);
});

/* ---------- M6: UI shell (real clicks, real frames) ---------- */

test('T6.1 fresh load shows menu; PLAY starts the game', async () => {
  await page.goto(server.url, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady === true');
  assert.equal((await state()).phase, 'menu');
  assert.equal(await sim(() => document.getElementById('menu').hidden), false);
  await page.click('#btn-play');
  await settle();
  assert.equal((await state()).phase, 'playing');
  assert.equal(await sim(() => document.getElementById('game').hidden), false);
});

test('T6.2 HUD mirrors state: timer counts down, score/lives match', async () => {
  const t0 = await sim(() => Number(document.getElementById('hud-time').textContent));
  await new Promise((r) => setTimeout(r, 1300));
  const hud = await sim(() => ({
    time: Number(document.getElementById('hud-time').textContent),
    score: Number(document.getElementById('hud-score').textContent),
    lives: document.getElementById('hud-lives').children.length,
    st: window.BOMBER_DEBUG.getState()
  }));
  assert.ok(hud.time < t0, `timer stuck at ${t0}`);
  assert.equal(hud.score, hud.st.score);
  assert.equal(hud.lives, hud.st.lives);
});

test('T6.3 pause freezes simulation; resume restores it', async () => {
  await page.click('#btn-pause');
  await settle();
  assert.equal((await state()).phase, 'paused');
  const t0 = (await state()).timeLeft;
  await new Promise((r) => setTimeout(r, 600));
  assert.equal((await state()).timeLeft, t0);
  assert.equal(await sim(() => document.getElementById('ov-pause').classList.contains('show')), true);
  await page.click('#btn-resume');
  assert.equal((await state()).phase, 'playing');
});

test('T6.4 help overlay opens (pausing play) and closes back to playing', async () => {
  await page.click('#btn-help');
  await settle();
  const open = await sim(() => ({
    show: document.getElementById('ov-help').classList.contains('show'),
    phase: window.BOMBER_DEBUG.getState().phase,
    text: document.getElementById('ov-help').textContent
  }));
  assert.equal(open.show, true);
  assert.equal(open.phase, 'paused');
  assert.match(open.text, /HOW TO PLAY/);
  await page.click('#btn-close-help');
  await settle();
  assert.equal((await state()).phase, 'playing');
});

test('T6.5 WHITE-BOX win overlay: banner, stars, score, PLAY AGAIN resets', async () => {
  await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s); // isolate from prior UI tests (clears help/pause state)
    World.S.door.revealed = true;
    World.S.enemies.forEach((e) => { e.alive = false; e.deathMs = 9999; });
    World.S.score = 950;
    D.fastForward(32);
    const door = D.getState().door;
    World.S.player.px = 15 + door.col * 36 + 18;
    World.S.player.py = 8 + door.row * 36 + 18;
    D.fastForward(32);
  }, SEED);
  await page.waitForFunction('window.BOMBER_DEBUG.getState().phase === "win"');
  await new Promise((r) => setTimeout(r, 250)); // let uiSync paint
  const ui = await sim(() => ({
    show: document.getElementById('ov-win').classList.contains('show'),
    off: document.querySelectorAll('#win-stars img.off').length,
    stars: World.S.stars,
    score: document.getElementById('win-score').textContent,
    banner: !!document.querySelector('#ov-win img[src*="win_banner"]')
  }));
  assert.equal(ui.show, true);
  assert.equal(ui.banner, true);
  assert.equal(ui.off, 3 - ui.stars);
  assert.match(ui.score, /^SCORE \d+$/);
  await page.click('#btn-again');
  const st = await state();
  assert.equal(st.phase, 'playing');
  assert.equal(st.lives, 3);
  assert.equal(st.score, 0);
});

test('T6.6 WHITE-BOX lose overlay: banner, score, RETRY resets', async () => {
  await sim((s) => {
    const D = window.BOMBER_DEBUG;
    D.restart(s);
    World.S.player.invulnMs = 1e9;
    D.fastForward(201000);
  }, SEED);
  await settle();
  const ui = await sim(() => ({
    show: document.getElementById('ov-lose').classList.contains('show'),
    banner: !!document.querySelector('#ov-lose img[src*="lose_banner"]'),
    score: document.getElementById('lose-score').textContent
  }));
  assert.equal(ui.show, true);
  assert.equal(ui.banner, true);
  assert.match(ui.score, /^SCORE \d+$/);
  await page.click('#btn-retry');
  const st = await state();
  assert.equal(st.phase, 'playing');
  assert.equal(st.lives, 3);
});

test('T6.7 responsive: touch row + half-scale canvas on 375px, hidden on desktop', async () => {
  // toggling isMobile reloads the page in Chrome; re-enter play after each switch
  await page.setViewport({ width: 375, height: 667, isMobile: true, hasTouch: true });
  await page.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady === true');
  await sim(() => window.BOMBER_DEBUG.start());
  await new Promise((r) => setTimeout(r, 200));
  const mobile = await sim(() => ({
    touchVisible: document.getElementById('touchrow').offsetParent !== null,
    cssW: document.getElementById('board').getBoundingClientRect().width
  }));
  assert.equal(mobile.touchVisible, true);
  assert.equal(mobile.cssW, 285);
  await page.setViewport({ width: 1280, height: 900 });
  await page.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady === true');
  await sim(() => window.BOMBER_DEBUG.start());
  await new Promise((r) => setTimeout(r, 200));
  const desktop = await sim(() => ({
    touchVisible: document.getElementById('touchrow').offsetParent !== null,
    cssW: document.getElementById('board').getBoundingClientRect().width
  }));
  assert.equal(desktop.touchVisible, false);
  assert.equal(desktop.cssW, 570);
});

/* ---------- cross-cutting ---------- */

test('T0.1 zero page errors and console errors across the whole run', () => {
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(consoleErrors, []);
});