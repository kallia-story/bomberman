# TEST_PLAN — Bomberman (HTML5)

Source of truth: `PLAN.md` milestones M1–M6 and their acceptance criteria (ACs).
Every test ID below maps to one or more ACs. Nothing is tested that the plan
does not specify; nothing the plan specifies is left untested.

## Strategy

Two layers, both executed from the CLI (`npm test`, headless Chrome):

1. **Black-box** — assertions only through the `window.BOMBER_DEBUG` contract
   defined in PLAN.md (`getState`, `press/release`, `bomb`, `start/pause/
   resume/restart`, `fastForward`) plus real DOM clicks for UI tests.
   This is the same seam a human tester uses; pixels are never asserted.
2. **WHITE-BOX scenario injection** — a few ACs describe situations the public
   contract cannot reach (e.g. chain reactions are impossible through normal
   play because `MAX_BOMBS=1`). Those tests inject state through the global
   `World.S` object, then assert through the public contract. Each such test
   is labelled `WHITE-BOX` in its name and in this plan.

Determinism: simulation tests run inside a single synchronous
`page.evaluate` (no animation-frame drift mid-scenario) and use
`restart(20261201)` — a fixed seed — unless the AC is about randomness.
UI tests use real clicks and wait one paint settle (150 ms) before asserting
DOM classes, because `uiSync` runs on `requestAnimationFrame`.

## Environment

- Node.js ≥ 20 (`node --test` runner), `puppeteer-core` (dev dependency).
- System Chrome via `CHROME_PATH` (default: standard Windows install path).
- Static server: `tests/serve.mjs` (also `npm run serve` for manual play).
- Viewports: 1280×900 desktop, 375×667 mobile (`isMobile`, `hasTouch`).

## Test inventory

| ID | Milestone / AC | What is asserted | Layer |
|---|---|---|---|
| T1.1 | M1 AC-1 | `assetsReady===true`; every manifest image `naturalWidth>0` | black-box |
| T1.2 | M1 AC-2 | grid 13×15; border all `#`; even/even interior pillars `#` | black-box |
| T1.3 | M1 AC-3 | bricks 40–80 across 25 seeds; spawn tiles clear | black-box |
| T1.4 | M1 AC-4 | canvas backing store exactly 570×484 | black-box |
| T2.1 | M2 AC-1 | right 500 ms → Δx 72±4 px, facing right; release stops motion | black-box |
| T2.2 | M2 AC-2 | 2000 ms into border: row ≥ 1, never inside a solid tile | black-box |
| T2.3 | M2 AC-3 | walking into brick: no entry, brick count unchanged | WHITE-BOX (teleport) |
| T2.4 | M2 AC-4 | touch d-pad pointerdown ≡ keyboard displacement | black-box |
| T3.1 | M3 AC-1 | bomb at player tile; second bomb refused (MAX_BOMBS=1) | black-box |
| T3.2 | M3 AC-2 | blast clears exactly the bricks in the cross; fires expire ≤ 600 ms | black-box |
| T3.3 | M3 AC-3 | adjacent bomb chains within one fuse window | WHITE-BOX (2nd bomb injected) |
| T3.4 | M3 AC-4 | own blast: life lost, death sub-state, respawn (1,1) with invuln | black-box |
| T4.1 | M4 AC-1 | 5 enemies; ≥ 3 move in 3 s; none inside solid tiles | black-box |
| T4.2 | M4 AC-2 | enemy in fire dies, +100 score, removed after death anim | WHITE-BOX (short fuse) |
| T4.3 | M4 AC-3 | contact costs one life; invuln blocks second hit ≤ 1500 ms | WHITE-BOX (teleport) |
| T4.4 | M4 AC-4 | no enemy on bomb/fire tile in 40 samples over 10 s | black-box |
| T5.1 | M5 AC-1 | pickup removes power, blast +1 (cap 6), +50 score | WHITE-BOX (reveal) |
| T5.2 | M5 AC-2 | door brick destroyed → revealed; open=false while enemies live | WHITE-BOX (teleport) |
| T5.3 | M5 AC-3 | all enemies dead → door open → step on it → win + time bonus + stars | WHITE-BOX |
| T5.4 | M5 AC-4 | timeout with lives left → gameover | black-box (invuln isolates clock) |
| T6.1 | M6 AC-1 | fresh load = menu; PLAY click → playing | black-box (real click) |
| T6.2 | M6 AC-2 | HUD timer counts down; score/lives mirror `getState()` | black-box |
| T6.3 | M6 AC-3 | pause freezes `timeLeft`; resume restores; overlay visible | black-box |
| T6.4 | M6 AC-4 | help overlay shows instructions, pauses play, close restores | black-box |
| T6.5 | M6 AC-5 | win overlay: banner, 1–3 stars, score plank, PLAY AGAIN resets | WHITE-BOX + real click |
| T6.6 | M6 AC-5 | lose overlay: banner, score, RETRY resets | WHITE-BOX + real click |
| T6.7 | DESIGN responsive | 375 px: touch row visible, canvas CSS 285 px; desktop: hidden, 570 px | black-box |
| T0.1 | cross-cutting | zero page errors and console errors across the whole run | black-box |

## Known coverage limits

- **Chain reaction (M3 AC-3)** is unreachable through the public contract:
  `MAX_BOMBS=1` means two live bombs can never coexist in normal play. The
  chain code path exists and is verified by injection (T3.3); the plan's AC
  wording ("debug-placed scenario") anticipates exactly this.
- **Sprite semantics** (block vs stone, burning-brick frames) are verified
  visually via `tests/screenshots.mjs`, not by pixel assertions.
- **Audio**: out of scope per PLAN.md — nothing to test.

## Entry / exit criteria

- Entry: `PLAN.md` and `DESIGN.md` frozen; game boots without console errors.
- Exit: 28/28 green, zero console/page errors, screenshots reviewed for menu,
  playing, win, and mobile layouts. Any failure is triaged as **app defect**
  (fix in game code, re-run) or **harness defect** (fix in tests, re-run) and
  recorded in `TEST_RESULTS.md`.

## Run

```sh
npm install        # once: pulls puppeteer-core
npm test           # node --test tests/qa.test.mjs
npm run serve      # manual play at http://127.0.0.1:8080/
node tests/screenshots.mjs   # visual evidence into tests/screenshots/
```