# TEST_RESULTS — Bomberman (HTML5)

Suite: `tests/qa.test.mjs` · Runner: `node --test` + headless Chrome
(puppeteer-core) · Plan: `TEST_PLAN.md` · Final status: **28 / 28 PASS**

## Final run

```text
> bomberman@1.0.0 test
> node --test tests/qa.test.mjs

✔ T1.1 assets loaded, every sprite has pixels
✔ T1.2 grid 13x15, border walls, even/even pillars
✔ T1.3 brick count within 40..80 across 25 seeds, spawn cleared
✔ T1.4 canvas backing store is exactly 570x484
✔ T2.1 right 500ms moves ~72px, release stops motion
✔ T2.2 border blocks: 2000ms up never leaves row>=1 or enters solid
✔ T2.3 WHITE-BOX walking into a brick never enters it or destroys it
✔ T2.4 touch d-pad produces same displacement as keyboard
✔ T3.1 bomb placed at player tile; MAX_BOMBS=1 enforced
✔ T3.2 blast clears bricks in cross, fires expire after ~500ms
✔ T3.3 WHITE-BOX chain reaction: adjacent bomb detonates in same window
✔ T3.4 standing in own blast: life lost, death anim, respawn with invuln
✔ T4.1 five enemies wander, never inside solid tiles
✔ T4.2 WHITE-BOX enemy caught in fire dies, +100, removed after anim
✔ T4.3 WHITE-BOX contact kills player once; invuln blocks second hit
✔ T4.4 enemies never occupy bomb or fire tiles over 10s
✔ T5.1 WHITE-BOX revealed power-up: pickup raises blast, +50
✔ T5.2 WHITE-BOX door reveals under brick; stays shut while enemies live
✔ T5.3 WHITE-BOX all enemies dead -> door opens -> stepping on it wins
✔ T5.4 timeout with lives remaining -> gameover
✔ T6.1 fresh load shows menu; PLAY starts the game
✔ T6.2 HUD mirrors state: timer counts down, score/lives match
✔ T6.3 pause freezes simulation; resume restores it
✔ T6.4 help overlay opens (pausing play) and closes back to playing
✔ T6.5 WHITE-BOX win overlay: banner, stars, score, PLAY AGAIN resets
✔ T6.6 WHITE-BOX lose overlay: banner, score, RETRY resets
✔ T6.7 responsive: touch row + half-scale canvas on 375px, hidden on desktop
✔ T0.1 zero page errors and console errors across the whole run

ℹ tests 28
ℹ pass 28
ℹ fail 0
ℹ duration_ms 8396.7696
```

## Round history (honest log)

| Round | Result | Failures | Triage |
|---|---|---|---|
| 1 | 24 / 28 | T1.3, T4.2, T6.7, T0.1 | 3 harness defects + 1 app defect (favicon 404) |
| 2 | 24 / 28 | T6.4, T6.5, T6.6 | harness defect: DOM asserted before `uiSync` painted; failures cascaded |
| 3 | 27 / 28 | T1.3 | **app defect BUG-001** (real plan violation) |
| 4 | **28 / 28** | — | exit criteria met |

## Findings

### BUG-001 — level generator can drop below the planned brick minimum · APP · FIXED

- **Found by:** T1.3, round 3 — `seed 3: bricks=39`, PLAN.md M1 AC-3 requires 40–80.
- **Root cause:** the tier-3 enemy-spawn fallback picks from *all* non-wall
  tiles and clears them to floor. The `MIN_BRICKS` guard only protected the
  connectivity-digging loop, not spawn clearing, so a level that finished
  digging at exactly 40 bricks could lose up to 5 more to enemy placement.
- **Fix (`js/state.js`, spawn loop):** skip brick tiles once the count is at
  the minimum:
  ```js
  if (grid[cn[1]][cn[0]] === 2 && countBricksGrid(grid) <= C.MIN_BRICKS) continue;
  ```
- **Verified:** round 4 — 25 seeds all within 40–80; full suite green.

### BUG-002 — favicon 404 on every load · APP · FIXED

- **Found by:** T0.1, round 1 — console error
  `Failed to load resource: 404 (Not Found)` (browser's implicit
  `/favicon.ico` request).
- **Fix (`index.html`):** `<link rel="icon" href="data:,">`.
- **Verified:** T0.1 green from round 2 onward.

### Harness defects (test code, not game code)

1. **T1.3** compared the spawn tile against `'.'`, but `getState().grid`
   overlays `'P'` at the player position. Accept `'P'` at (1,1).
2. **T4.2** teleported an enemy next to a 2.5 s bomb; the enemy wandered out
   of the blast before detonation. Inject a 100 ms fuse instead.
3. **T6.7** toggled `isMobile`, which makes Chrome **reload the page** — the
   game booted back to menu and `#game` was hidden. Re-enter play after each
   viewport switch.
4. **T6.4–T6.6** asserted overlay CSS classes immediately after a click,
   before the next `requestAnimationFrame` ran `uiSync`; a failed help test
   also left `helpOpen=true`, cascading into the win/lose tests. Added a
   150 ms paint settle and isolated each overlay test with `restart(seed)`.

Lesson recorded for the QA skill: *assert state synchronously, assert DOM
after a paint, and never let one UI test leave state for the next.*

## Visual evidence

`node tests/screenshots.mjs` → `tests/screenshots/`:

| File | Verified |
|---|---|
| 01-menu.png | splash title art, PLAY + help buttons, page backdrop |
| 02-playing-blast.png | HUD (timer/score/lives/bombs/blast), board, brick burn + fire cross, enemies |
| 03-win.png | LEVEL CLEAR! banner, 3 stars, score plank + friend sprite, PLAY AGAIN |
| 04-mobile.png | 375 px: half-scale canvas, text-only HUD, d-pad + bomb button |
| 05-mock.png | designer's mock.html renders all callouts |

## Coverage limits (unchanged from plan)

- Chain reaction verified by injection only (`MAX_BOMBS=1` makes it
  unreachable in normal play) — flagged to the planner for the next revision.
- Sprite semantics verified by screenshot review, not pixel assertions.