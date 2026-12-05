# Goal

A single-level browser Bomberman clone rendered on an HTML5 canvas from the
sprite assets in `materials/`, with keyboard + touch controls, enemies,
destructible bricks, flame power-ups, a hidden exit door, and win/lose flow.

# Assumptions

- `stone.png` (brick pattern) is the **destructible** brick; `block.png`
  (plain gray slab) is the **indestructible** wall. `fire_stone1..5.png`
  (burning bricks) is the brick-destruction animation. Verified visually.
- `friend.png` is a decorative captive shown on the win banner only; no
  rescue mechanic (vetoable).
- One level only; `level_wood1..3.png`, `level_bg.png` used as page/menu
  backdrop art, not as selectable levels.
- `power.png` is the only power-up type: +1 blast range (flame icon).
  `power_bg.png` is the tile backing drawn under a revealed power-up.
- Door is hidden under one random brick; it opens only when all enemies are
  dead; stepping on it while open wins the level.
- Desktop keyboard (arrows/WASD + Space/X) and on-screen touch buttons
  (`arrow_*.png`, `bomb_button.png`) are both supported; no gamepad.
- No audio assets exist, so the game is silent (no synthesized sound either).
- Fixed 570×484 canvas (matches `background.png`), scaled via CSS to fit
  small screens; internal resolution never changes.
- Vanilla HTML/CSS/JS, plain `<script>` tags, no build step, no dependencies.

# Assets

| File | Dimensions | Intended use |
|---|---|---|
| materials/background.png | 570×484 | Canvas board backdrop (wood frame) |
| materials/grass.png | 36×36 | Floor tile |
| materials/block.png | 36×36 | Indestructible wall tile |
| materials/stone.png | 36×36 | Destructible brick tile |
| materials/fire_stone1..5.png | 36×(27–36) | Brick burning animation (5 frames) |
| materials/bomb1..3.png | 24×33, 30×36, 36×36 | Bomb pulse animation (3 frames) |
| materials/fire1..4.png | 36×36 | Explosion flame animation (4 frames) |
| materials/player_front1..3.png | 27–30×36 | Player walk, facing down |
| materials/player_back1..3.png | 27–30×36 | Player walk, facing up |
| materials/player_left1..3.png | 27×33–36 | Player walk, facing left |
| materials/player_right1..3.png | 27×33–36 | Player walk, facing right |
| materials/player_dead1..6.png | 33×24–36 | Player death animation (6 frames) |
| materials/enemy1..4.png | 36×36 | Enemy walk animation (4 frames) |
| materials/enemy_dead1..4.png | 18–30×15–36 | Enemy death animation (4 frames) |
| materials/door.png | 36×36 | Exit door (revealed / open states drawn same sprite, open = full opacity + glow rect) |
| materials/power.png | 36×36 | Flame power-up (+1 blast) |
| materials/power_bg.png | 36×36 | Backing tile under revealed power-up |
| materials/friend.png | 27×36 | Decorative rescued captive on win banner |
| materials/splash.png | 2400×1080 | Menu screen backdrop (CSS, cover) |
| materials/level_bg.png | 1920×1024 | Page backdrop (CSS, cover) |
| materials/board_bg.png | 610×224 | HUD plank + overlay panel backdrop (CSS) |
| materials/blue_button.png | 225×83 | Play / Restart button skin |
| materials/bomb_button.png | 200×200 | Touch bomb button |
| materials/arrow_top/bottom/left/right.png | 198×198 | Touch d-pad buttons |
| materials/pause.png | 200×200 | Pause toggle button |
| materials/help.png | 200×200 | Help toggle button (opens text overlay) |
| materials/clock.png | 116×116 | HUD timer icon |
| materials/star.png | 136×128 | Win-screen rating stars (1–3) |
| materials/win_banner.png | 992×268 | Win overlay banner |
| materials/lose_banner.png | 287×71 | Game-over overlay banner |
| materials/level_wood1..3.png | ~860×225 | Unused (multi-level out of scope) |
| materials/ic_launcher_*.xml | n/a | Unused (Android artifacts) |

All sprites are drawn at native pixel size on the 36px grid (smaller sprites
centered in their tile); `image-rendering: pixelated` on the canvas.

# Scope

In:
- One 15×13 tile level: border + pillar walls, random bricks, 5 enemies,
  3 flame power-ups, 1 hidden door.
- Player movement with wall collision, 3-frame walk anim per direction,
  death anim, 3 lives, respawn with brief invulnerability.
- Bombs (max 1 active), 2.5s fuse, cross-shaped blast (base range 2),
  brick destruction, chain reactions, fire kills player/enemies.
- Enemy random-walk AI, death anim, contact kills player.
- Flame power-up (+1 blast, max 6), score, 200s countdown.
- Win (open door) / game over (0 lives or time out) overlays with restart;
  star rating on win.
- Menu splash, HUD (timer/score/lives/bombs), pause, help overlay,
  touch controls.
- `window.BOMBER_DEBUG` contract for automated QA.

Out:
- Multiple levels / level select, enemy varieties, additional power-up types
  (bomb count, speed, kick, punch), multiplayer, gamepad.
- Audio of any kind, backend, persistence/high-score storage, build tools,
  third-party libraries, mobile page scrolling/zoom gameplay.
- Rescue mechanic for `friend.png`, Android launcher artifacts.

# Architecture

Files to create:
- `index.html` — canvas + DOM UI: menu overlay, HUD bar, pause/help buttons,
  help overlay, win/lose overlays, touch d-pad + bomb button.
- `style.css` — page/menu backdrops, pixelated canvas scaling, overlay and
  button skins from assets, touch controls visible on `(pointer: coarse)`.
- `js/assets.js` — manifest of all used PNGs, `loadAssets(): Promise`,
  exposes `IMG` map; rejects on any load error.
- `js/state.js` — constants, level generator (seedable RNG), state factory,
  grid helpers (`tileAt`, `isSolid`, `walkable`).
- `js/game.js` — pure-ish simulation: `update(state, dt, input)`; player
  move/collide, bomb fuse/blast/chain, fire TTL, brick burn, enemy AI,
  pickups, door, deaths/respawn, timer, score, phase transitions.
- `js/render.js` — `draw(state)`: backdrop, tiles, door, powers, bombs,
  fires, enemies, player (anim frame from phase timers), all from `IMG`.
- `js/input.js` — keyboard (arrows/WASD move, Space/X bomb, P pause,
  H help) + touch button pointer events → shared `input` object.
- `js/ui.js` — DOM HUD/overlay sync from state each frame; button wiring
  (start, pause, help, restart).
- `js/debug.js` — installs `window.BOMBER_DEBUG` (see Debug contract).
- `js/main.js` — boot: load assets → build state → rAF loop with fixed
  16ms accumulator (max 5 steps/frame) → render + UI sync.

State machine phases: `menu → playing ⇄ paused → win | gameover`;
`restart()` from win/gameover/paused returns to `playing` with a fresh
level; player death is a sub-state (`player.alive=false`, death timer)
inside `playing`, not a phase.

Core constants (js/state.js):
- `TILE=36`, `COLS=15`, `ROWS=13`, canvas 570×484, board offset (15, 8).
- Walls: full border; pillars at even row AND even col (0-indexed).
- `BRICK_DENSITY=0.55` on free cells; spawn clears (1,1),(2,1),(1,2) and
  the three mirrored corners; door + 3 powers hidden under distinct bricks.
- `PLAYER_SPEED=144` px/s (4 tiles/s), `ENEMY_SPEED=72` px/s.
- `FUSE_MS=2500`, `FIRE_MS=500`, `BURN_MS=500`, `DEATH_MS=600`,
  `INVULN_MS=1500`, `TIME_LIMIT_S=200`, `LIVES=3`, `ENEMIES=5`,
  `BLAST_BASE=2`, `BLAST_MAX=6`, `MAX_BOMBS=1`, `SNAP_PX=8` (turn assist).
- Scoring: brick +10, enemy +100, power +50, win bonus `timeLeft*5`;
  stars = 1 + (score≥600) + (score≥900).
- Movement: pixel position + axis lock; turning snaps to tile center when
  within `SNAP_PX`; collision checks the two leading corner tiles.
- Enemy AI: at each tile center pick a random walkable direction (not
  reversing unless forced); never enter bomb/fire tiles; contact check
  against player tile each step.

# Milestones

M1 — Board & assets boot.
Deliverable: page loads, menu overlay visible over splash; pressing Play
shows the fully drawn board (backdrop, grass, walls, bricks) on canvas.
- AC-1: `BOMBER_DEBUG.assetsReady === true` and every manifest image
  `naturalWidth > 0`.
- AC-2: `getState().grid.length === 13`, each row 15 chars; border chars
  all `#`; pillars at even/even interior coords are `#`.
- AC-3: brick count `getState().bricks` between 40 and 80; spawn tiles
  (1,1),(2,1),(1,2) are `.`.
- AC-4: canvas pixel size is exactly 570×484.
Debug proof: `getState().grid`, `assetsReady`, `document.querySelector('canvas').width`.

M2 — Player movement & collision.
Deliverable: arrows/WASD move the player with correct facing sprites;
walls block; touch d-pad works.
- AC-1: from spawn, `press('right')` + `fastForward(500)` moves player px
  by 72±4 and `facing==='right'`; `release` stops motion (px stable over
  further 200ms).
- AC-2: `press('up')` + `fastForward(2000)` from spawn leaves player
  row ≥ 1 (border blocks) and px/py never inside a solid tile.
- AC-3: walking into a brick never changes `bricks` count and never
  enters the brick tile.
- AC-4: dispatching pointerdown on the touch right button produces the
  same displacement as keyboard (touch path wired).
Debug proof: `getState().player`, `press/release`, `fastForward`.

M3 — Bombs, explosions, bricks, chain reactions, player death.
Deliverable: Space places a pulsing bomb; blast destroys bricks in a cross
and chains adjacent bombs; fire kills the player (life lost, respawn).
- AC-1: `bomb()` then snapshot: `bombs.length===1` at player tile; second
  immediate `bomb()` adds nothing (MAX_BOMBS=1).
- AC-2: `fastForward(2600)` → `fires.length ≥ 5` (center + 4 arms at range
  2 on open floor) and `bricks` decreased by the number of brick tiles in
  the cross; `fastForward(600)` more → `fires.length===0`.
- AC-3: bomb placed adjacent to a second bomb (via debug-placed scenario
  `restart({seed})` known layout or walking) chains: both explode within
  one fuse window (fires cover both centers).
- AC-4: standing on a fire tile: `lives` decrements by 1 within 100ms,
  `player.alive===false` during death anim, then respawns at (1,1) with
  `invulnMs>0`; at `lives===0` phase becomes `gameover`.
Debug proof: `getState().bombs/fires/bricks/lives/player`, `fastForward`.

M4 — Enemies: AI, deaths, score, contact damage.
Deliverable: 5 enemies wander, die in fire with death anim, kill player on
contact; score accrues.
- AC-1: `getState().enemies.length===5` at start; after `fastForward(3000)`
  at least 3 enemy positions differ from start (they move) and none is
  inside a solid tile.
- AC-2: enemy caught in fire: `alive===false` then removed after
  `fastForward(700)`; `score` increased by 100 per kill.
- AC-3: player overlapping a live enemy tile (walk into one) → `lives`
  decrements; invulnerability prevents a second decrement within 1500ms.
- AC-4: enemies never occupy bomb or fire tiles in any snapshot taken
  every 250ms across a 10s fast-forward.
Debug proof: `getState().enemies/score/lives`, `fastForward`.

M5 — Power-ups, door, win & lose conditions.
Deliverable: flame pickup raises blast; door reveals under a brick and
opens when enemies cleared; stepping on open door wins; timeout loses.
- AC-1: walking onto a revealed power tile: `powers` loses that entry,
  `player.blast` +1 (capped 6), `score` +50.
- AC-2: destroying the door brick sets `door.revealed===true`;
  `door.open===false` while any enemy alive; after last enemy dies
  `door.open===true`.
- AC-3: with door open, moving player onto door tile → `phase==='win'`
  and `score` includes `timeLeft*5` bonus; stars computed 1–3.
- AC-4: `fastForward` past `TIME_LIMIT_S` with lives>0 → `phase==='gameover'`.
Debug proof: `getState().powers/door/phase/score/player.blast`, `fastForward`.

M6 — UI shell: menu, HUD, pause, help, win/lose overlays, restart.
Deliverable: complete playable loop with mouse/touch-only operation.
- AC-1: initial `phase==='menu'`; clicking Play button → `phase==='playing'`.
- AC-2: HUD shows timer counting down (value drops after 2s), score, lives
  icons/count, bomb count; values equal `getState()` fields.
- AC-3: pause button → `phase==='paused'` and `fastForward(2000)` leaves
  `timeLeft` and positions unchanged; resume restores play.
- AC-4: help button toggles a visible overlay containing control
  instructions; closing returns to prior phase.
- AC-5: win overlay shows `win_banner.png` + 1–3 `star.png` imgs + friend
  sprite; lose overlay shows `lose_banner.png`; Restart button in either →
  `phase==='playing'`, `lives===3`, `score===0`, fresh brick count.
Debug proof: DOM queries (`#hud-timer`, overlays, buttons) + `getState()`.

# Debug contract

Installed as `window.BOMBER_DEBUG` once assets are loaded (before that,
`{assetsReady:false}`):

```js
window.BOMBER_DEBUG = {
  version: 1,
  assetsReady: true,
  getState(): {
    phase: 'menu'|'playing'|'paused'|'win'|'gameover',
    timeLeft: number,          // seconds, rounded to 0.1
    score: number, lives: number,
    player: { col, row, px, py, facing, alive, blast, invulnMs },
    bombs: [{ col, row, fuseLeft }],
    fires: [{ col, row, ttl }],
    enemies: [{ id, col, row, alive }],
    bricks: number,
    powers: [{ col, row }],
    door: { col, row, revealed, open },
    grid: [13 strings of 15 chars]
    // chars: '#' wall, 'X' brick, '.' floor, 'B' bomb, '*' fire,
    //        'E' live enemy, 'P' player, 'o' power, 'D' revealed door
  },
  press(dir), release(dir),    // dir: 'up'|'down'|'left'|'right'
  bomb(),                      // same path as Space key
  start(), pause(), resume(), restart(),
  fastForward(ms)              // advances simulation in 16ms steps,
                               // no rendering; only acts in 'playing'
};
```

`restart()` regenerates the level with a new random seed; grid chars are
derived from live state so QA can assert layout without reading pixels.

# Risks

1. **Sprite semantics misread** (block vs stone, fire_stone target).
   Mitigation: visually inspected montage before planning; assumption
   listed first for veto; render milestone M1 makes any swap obvious.
2. **Movement/collision edge cases** (corner sticking, turning into walls,
   tunneling at low FPS). Mitigation: fixed 16ms steps, axis-lock + snap
   assist, corner-tile collision; M2 ACs assert no solid-tile occupancy
   over long fast-forwards.
3. **Heavy PNGs (splash 2.5MB, level_bg 2.3MB) block boot or jank canvas.**
   Mitigation: big art is CSS background only (never drawn to canvas);
   canvas preload list contains only small sprites; boot waits on
   `Promise.all` with `assetsReady` flag and a visible loading state.