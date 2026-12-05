# Bomberman

A single-level, browser-based Bomberman clone built with vanilla HTML5 canvas,
CSS, and JavaScript — no build step, no runtime dependencies. All graphics come
from the pixel-art sprite set in `bomberman/materials/`.

![Gameplay — bomb blast destroying bricks](bomberman/tests/screenshots/02-playing-blast.png)

## Features

- 15×13 tile level with border/pillar walls, random destructible bricks,
  5 enemies, 3 flame power-ups, and 1 hidden exit door
- Bombs with a 2.5s fuse, cross-shaped blasts (base range 2), brick
  destruction, and chain reactions
- Flame power-ups (+1 blast range, up to 6), score, and a 200s countdown
- 3 lives with death animation, respawn, and brief invulnerability
- Enemy random-walk AI; contact or fire kills the player
- Win / game-over overlays with star rating (1–3 stars; score ≥600 / ≥900)
- Menu splash, HUD (timer, score, lives, bombs, blast), pause, and help overlay
- Keyboard and on-screen touch controls; responsive ½× scaling on small screens

## Getting started

The game lives in the `bomberman/` directory.

```bash
cd bomberman
npm install        # only needed for the QA tests (puppeteer-core)
npm run serve      # static server at http://127.0.0.1:8080/
```

Then open http://127.0.0.1:8080/ in a browser. Since there is no build step,
any static file server pointed at `bomberman/` works as well.

## Controls

| Action | Keys |
|---|---|
| Move | Arrow keys or WASD |
| Place bomb | Space or X |
| Pause / resume | P or Esc |
| Help | H |
| Start / restart | Enter |

On touch devices (or viewports under 600px), an on-screen d-pad and bomb
button appear below the board.

## How to play

Blow up bricks to find flame power-ups and the hidden exit door. The door
opens only after all enemies are dead — step on it while open to clear the
level. You lose if you run out of lives or the timer hits zero. Avoid your
own blasts: fire kills enemies and the player alike.

## Tests

The QA suite drives the real game in headless Chrome via the
`window.BOMBER_DEBUG` contract:

```bash
cd bomberman
npm test
```

Chrome is located at the default Windows install path; override it with the
`CHROME_PATH` environment variable if needed. See `bomberman/TEST_PLAN.md`
and `bomberman/TEST_RESULTS.md` for coverage and results.

## Project structure

```
bomberman/
├── index.html        # canvas + DOM UI (menu, HUD, overlays, touch controls)
├── style.css         # backdrops, pixelated scaling, button/overlay skins
├── js/
│   ├── assets.js     # sprite manifest + loader
│   ├── state.js      # constants, seedable level generator, grid helpers
│   ├── game.js       # simulation: movement, bombs, fire, AI, win/lose
│   ├── render.js     # canvas drawing
│   ├── input.js      # keyboard + touch input
│   ├── ui.js         # HUD/overlay sync and button wiring
│   ├── debug.js      # window.BOMBER_DEBUG QA contract
│   └── main.js       # boot + fixed-step rAF loop
├── materials/        # pixel-art sprites and UI art
└── tests/            # static server, Puppeteer QA suite, screenshots
```

Design and planning docs: `bomberman/PLAN.md` (game rules and architecture)
and `bomberman/DESIGN.md` (screen layouts, palette, motion timings).

## License

Apache License 2.0 — see [LICENSE](LICENSE).