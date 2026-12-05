# Screens

Callout numbers below match the numbered tags in `mock.html` 1:1.
All screens share the page backdrop **[1]** `level_bg.png` (CSS `cover`,
painterly art, smooth scaling allowed) and center a 610px-wide column.

## Menu (`phase:'menu'`)
Layout: centered column, top→bottom: title art, button row. No HUD, no canvas.
- **[2]** Title art: `splash.png` at exactly ¼× = 600×270 (pixel art,
  `pixelated`; contains the baked "Bombermaaan" logo — no extra title text).
- **[3]** PLAY: `blue_button.png` 225×83 (1×) with centered label `PLAY`
  (monospace 20px, `--paper`, letter-spacing 2px). Starts game.
- **[4]** Help: `help.png` 50×50 (painterly, smooth) right of PLAY, gap 16.
  Opens help overlay [26] over the menu.
Interaction: Enter also starts. Buttons depress 2px on `:active`.

## Playing (`phase:'playing'`)
Layout: HUD bar, 8px gap, canvas, 8px gap, touch row (coarse pointers only).
- **[5]** HUD plank: `board_bg.png` used as CSS background, native 610×224,
  cropped to the top plank: element 570×74, `background-position: -20px 0`.
- **[6]** Timer: `clock.png` ½× = 58×58 + mono 20px `--ink` seconds left.
- **[7]** Score: `star.png` 34×32 (painterly) + mono 20px `--ink` score.
- **[8]** Lives: `player_front1.png` 1× (27×36) repeated ×lives, gap 4.
- **[9]** Bombs: `bomb3.png` 1× (36×36) + mono 16px `×{bombsLeft}`.
- **[10]** Blast: `power.png` 1× (36×36) + mono 16px `×{blast}`.
- **[11]** Pause: `pause.png` 40×40 (painterly), right-aligned.
- **[12]** Help: `help.png` 40×40, right of pause, gap 8.
- **[13]** Canvas 570×484 (1×, `pixelated`): `background.png` drawn 1:1 at
  (0,0); board offset (15,8); floor `grass.png`, walls `block.png`, bricks
  `stone.png`, each 36×36 at tile origin.
- **[14]** Player: direction set `player_{front,back,left,right}1..3.png`
  native (27–30×36), centered horizontally in tile, bottom-aligned to tile
  bottom −0px. Idle = frame 1.
- **[15]** Enemy: `enemy1..4.png` 36×36 at tile origin.
- **[16]** Bomb: `bomb1..3.png` centered in tile, bottom-aligned (heights
  33/36/36 grow upward from the tile floor).
- **[17]** Fire: `fire1..4.png` 36×36 per fire tile; cross arms reach tile
  edges so adjacent fire tiles read as one connected flame beam.
- **[18]** Burning brick: `fire_stone1..5.png` 36×36 (bottom-aligned) replaces
  `stone.png` during the 500ms burn, then floor/reveal.
- **[19]** Revealed power-up: `power_bg.png` 36×36 then `power.png` 36×36.
- **[20]** Revealed door: `door.png` 36×36; when open, add 2px `--star`
  stroke inset 1px, alpha pulsing (no second door sprite exists).
- **[21]** Touch d-pad: 3×3 grid of 64×64 cells, buttons `arrow_top/left/
  right/bottom.png` (painterly, smooth-scaled to 64×64), center empty.
- **[22]** Touch bomb: `bomb_button.png` 88×88, right side of touch row.
Interaction: keys per §Responsive & input; touch buttons use pointerdown/up
and never scroll the page (`touch-action:none`).

## Paused (`phase:'paused'`, help closed)
- **[23]** Dim `rgba(0,0,0,0.55)` over canvas only + centered panel:
  `board_bg.png` native 610×224 as background of a 570×224 element
  (horizontal crop, painterly). Title `PAUSED` mono 28 `--ink`, top 24.
- **[24]** RESUME: `blue_button.png` 225×83, label mono 20 `--paper`.
- **[25]** RESTART: same skin, gap 16, row centered at panel bottom −24.
Interaction: P/Esc or RESUME returns to playing; RESTART regenerates level.

## Help overlay (over menu or paused board)
- **[26]** Panel: same 570×224 `board_bg.png` crop; title `HOW TO PLAY` mono
  20 `--ink`; 4 instruction lines mono 14 `--ink`, line-height 22:
  move / bomb / pause / goal+door rule. Opening help from `playing` sets
  `paused`; closing restores the prior phase.
- **[27]** CLOSE: `blue_button.png` 225×83 bottom-centered.

## Win (`phase:'win'`)
- **[28]** `win_banner.png` ½× = 496×134 centered over dimmed canvas
  (`rgba(0,0,0,0.55)`); label `LEVEL CLEAR!` mono 28 `--ink` centered on the
  ribbon (banner art is blank).
- **[29]** Stars row: 3 slots 68×64 (`star.png` ½×), gap 12; unearned slots
  same image with `filter:grayscale(1);opacity:.3`. Earned count per PLAN.
- **[30]** Score plank: `board_bg.png` top-plank crop 570×74 with
  `SCORE {score}` mono 20 `--ink` left and `friend.png` 1× (27×36) standing
  at right end (decorative rescued captive).
- **[31]** PLAY AGAIN: `blue_button.png` 225×83. Enter also restarts.

## Game over (`phase:'gameover'`)
- **[32]** `lose_banner.png` 1× = 287×71 over dim; label `GAME OVER` mono 24
  `--paper` centered on ribbon.
- **[33]** Score plank: same crop as [30], `SCORE {score}` only (no friend).
- **[34]** RETRY: `blue_button.png` 225×83. Enter also restarts.

# Design tokens

Palette sampled from the art (hex, source):
- `--grass  #319a00` (grass.png center) — floor/accents
- `--wood   #9f5c11` (background.png mid) — page chrome, borders
- `--plank  #d7a165` (board_bg.png face) — HUD/panel base
- `--enemy  #63cfff` (enemy1.png body) — info accent
- `--star   #fec633` (star.png face) — highlights, door glow, callouts
- `--danger #b93515` (lose_banner.png face) — lose state accent
- neutrals: `--ink #000000` (stone.png mortar), `--paper #ffffff`
  (stone.png face / player tunic)

Sizes: `TILE=36`; grid 15×13; canvas backing 570×484; board offset (15,8);
scale factor **1×** default, **½×** compact (canvas CSS 285×242); pixel art
scales ∈ {¼, ½, 1, 2} only, `image-rendering:pixelated`; painterly UI art
(backgrounds, banners, buttons, arrows, star) may smooth-scale.
Spacing: 8px base gap, 16px between button groups, 24px panel padding.
HUD 570×74; overlay panel 570×224; dim `rgba(0,0,0,0.55)`.
Font stack: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
Type: HUD 20/16px, panel title 28px, banner 28px (win) / 24px (lose),
body 14px, button label 20px; all `--ink` on wood, `--paper` on blue/dim.
Radius: 0 on pixel elements and panels (art carries its own rounding);
no CSS borders except the 2px `--star` door glow; no shadows.

# Asset map

| Asset | Screen element | Draw size |
|---|---|---|
| level_bg.png | page backdrop [1] | CSS cover (painterly) |
| splash.png | menu title [2] | 600×270 (¼×) |
| blue_button.png | [3][24][25][27][31][34] | 225×83 (1×) |
| help.png | menu [4] / HUD [12] | 50×50 / 40×40 |
| board_bg.png | HUD [5], panels [23][26], planks [30][33] | 570×74 crop / 570×224 crop |
| clock.png | HUD timer [6] | 58×58 (½×) |
| star.png | HUD score [7], win stars [29] | 34×32 / 68×64 (½×) |
| player_front1.png | HUD lives [8] | 27×36 (1×) |
| bomb3.png | HUD bombs [9] | 36×36 (1×) |
| power.png | HUD blast [10], pickup [19] | 36×36 (1×) |
| pause.png | HUD pause [11] | 40×40 |
| background.png | canvas backdrop [13] | 570×484 (1×) |
| grass.png / block.png / stone.png | floor/wall/brick [13] | 36×36 (1×) |
| player_front/back/left/right1..3.png | player [14] | native 27–30×36 |
| player_dead1..6.png | player death | native 33×24–36 |
| enemy1..4.png | enemy [15] | 36×36 |
| enemy_dead1..4.png | enemy death | native 18–30×15–36 |
| bomb1..3.png | bomb [16] | native 24×33/30×36/36×36 |
| fire1..4.png | fire tiles [17] | 36×36 |
| fire_stone1..5.png | burning brick [18] | 36×36, bottom-aligned |
| power_bg.png | pickup backing [19] | 36×36 |
| door.png | door [20] | 36×36 + 2px glow stroke |
| arrow_top/bottom/left/right.png | d-pad [21] | 64×64 |
| bomb_button.png | touch bomb [22] | 88×88 |
| win_banner.png | win ribbon [28] | 496×134 (½×) |
| lose_banner.png | lose ribbon [32] | 287×71 (1×) |
| friend.png | win plank captive [30] | 27×36 (1×) |
| level_wood1..3.png, ic_launcher_*.xml | unused | — |

# Motion

| Entity | Frames | Timing | Notes |
|---|---|---|---|
| Player walk | 3 per direction | 120ms/frame, loop | idle = frame 1; no easing (pixel snap) |
| Player death | player_dead1..6 | 100ms/frame = 600ms | then respawn |
| Enemy walk | enemy1..4 | 150ms/frame, loop | |
| Enemy death | enemy_dead1..4 | 150ms/frame = 600ms | then removed |
| Bomb pulse | bomb1..3 | 250ms/frame, loop | bottom-aligned growth |
| Fire | fire1..4 | 125ms/frame = 500ms | then tile cleared |
| Brick burn | fire_stone1..5 | 100ms/frame = 500ms | then floor/reveal |
| Invulnerability | alpha 0.35↔1 | 100ms toggle, 1500ms | player only |
| Door open glow | stroke alpha 0.5↔1 | 500ms half-cycle | `--star` 2px |
| Overlay in/out | opacity 0↔1 | 150ms ease-out | DOM overlays only |
| Button press | translateY(2px) | instant | `:active` |
| HUD timer/score | text swap | 1×/s, no tween | |

# Responsive & input

- ≥600px viewport: scale 1×, full HUD with icons, touch row hidden unless
  `(pointer:coarse)`.
- <600px viewport: scale ½× (canvas CSS 285×242, backing unchanged); HUD
  collapses to 285×37 text-only mono 14 (icons hidden); touch row visible.
- Touch row visible when `(pointer:coarse)` OR viewport <600px; d-pad left,
  bomb right, `touch-action:none`, buttons ≥64px hit area.
- Keyboard: Arrows/WASD move; Space or X bomb; P or Esc pause/resume;
  H help; Enter start (menu) / restart (win, gameover).
- No page scroll from gameplay keys (preventDefault on arrows/Space).
- Canvas never fractionally scaled: only ¼/½/1/2 factors, `pixelated`.

# Missing assets

- Banner text: win/lose ribbons are blank → monospace overlay labels
  `LEVEL CLEAR!` / `GAME OVER` (tokens above).
- Unearned star: no gray star art → `star.png` + `grayscale(1)/opacity .3`.
- Lives icon: none → reuse `player_front1.png`.
- HUD bomb/blast icons: none → reuse `bomb3.png` / `power.png`.
- Open-door variant: none → `door.png` + pulsing 2px `--star` stroke.
- Loading state: no spinner art → mono 16 `LOADING…` on `--plank` chip.
- Menu logo: none separate → baked title inside `splash.png` at ¼×.

# Handoff checklist

Do not change: TILE 36 / grid 15×13 / canvas 570×484 / board offset (15,8);
native draw sizes and scale factors in the Asset map; `pixelated` on all
pixel art; palette hexes; monospace-only font stack; element order and
callout ids [1]–[34]; overlay dim 0.55; banner label strings; star
thresholds (score ≥600 / ≥900); phase names and the `window.BOMBER_DEBUG`
contract from PLAN.md; touch visibility rule; frame timings in Motion.