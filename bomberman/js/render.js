/* Canvas rendering only. Reads state, never mutates it. */
'use strict';
const FACE_SPRITE = { down: 'front', up: 'back', left: 'left', right: 'right' };
function frameIndex(ms, per, count) {
  return Math.max(0, Math.min(count - 1, Math.floor(ms / per)));
}
function drawSprite(ctx, name, x, y) { ctx.drawImage(IMG[name], x, y); }
function drawTileSprite(ctx, name, col, row, bottomAlign) {
  const im = IMG[name];
  const x = C.BOARD_X + col * C.TILE + Math.floor((C.TILE - im.width) / 2);
  const y = C.BOARD_Y + row * C.TILE + (bottomAlign ? C.TILE - im.height : 0);
  ctx.drawImage(im, x, y);
}
function render(S) {
  const cv = document.getElementById('board');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, C.CANVAS_W, C.CANVAS_H);
  drawSprite(ctx, 'background', 0, 0);
  let r, c;
  for (r = 0; r < C.ROWS; r++) for (c = 0; c < C.COLS; c++) {
    if (S.grid[r][c] !== 1) drawTileSprite(ctx, 'grass', c, r, false);
  }
  if (S.door.revealed) {
    drawTileSprite(ctx, 'door', S.door.col, S.door.row, false);
    if (S.door.open) {
      const on = (S.clock % (2 * C.GLOW_MS)) < C.GLOW_MS;
      ctx.globalAlpha = on ? 1 : 0.5;
      ctx.strokeStyle = '#fec633'; ctx.lineWidth = 2;
      ctx.strokeRect(C.BOARD_X + S.door.col * C.TILE + 1,
        C.BOARD_Y + S.door.row * C.TILE + 1, C.TILE - 2, C.TILE - 2);
      ctx.globalAlpha = 1;
    }
  }
  for (const pw of S.powers) {
    drawTileSprite(ctx, 'power_bg', pw.col, pw.row, false);
    drawTileSprite(ctx, 'power', pw.col, pw.row, false);
  }
  for (r = 0; r < C.ROWS; r++) for (c = 0; c < C.COLS; c++) {
    if (S.grid[r][c] === 1) drawTileSprite(ctx, 'block', c, r, false);
    else if (S.grid[r][c] === 2) drawTileSprite(ctx, 'stone', c, r, false);
  }
  for (const b of S.burns) {
    drawTileSprite(ctx, 'fire_stone' + (frameIndex(b.ms, C.BURN_FRAME_MS, 5) + 1),
      b.col, b.row, true);
  }
  for (const f of S.fires) {
    drawTileSprite(ctx, 'fire' + (frameIndex(C.FIRE_MS - f.ttl, C.FIRE_FRAME_MS, 4) + 1),
      f.col, f.row, false);
  }
  for (const b of S.bombs) {
    drawTileSprite(ctx, 'bomb' + (frameIndex(C.FUSE_MS - b.fuseMs, C.BOMB_FRAME_MS, 3) + 1),
      b.col, b.row, true);
  }
  for (const e of S.enemies) {
    if (e.alive) {
      drawSprite(ctx, 'enemy' + (frameIndex(e.animMs, C.ENEMY_FRAME_MS, 4) + 1),
        Math.round(e.px - C.TILE / 2), Math.round(e.py - C.TILE / 2));
    } else {
      const im = IMG['enemy_dead' + (frameIndex(e.deathMs, C.ENEMY_DEAD_FRAME_MS, 4) + 1)];
      drawSprite(ctx, 'enemy_dead' + (frameIndex(e.deathMs, C.ENEMY_DEAD_FRAME_MS, 4) + 1),
        Math.round(e.px - im.width / 2), Math.round(e.py - im.height / 2));
    }
  }
  const p = S.player;
  if (p.alive) {
    if (p.invulnMs > 0 && Math.floor(S.clock / C.BLINK_MS) % 2 === 0) ctx.globalAlpha = 0.35;
    const fr = p.moving ? frameIndex(p.animMs, C.WALK_FRAME_MS, 3) + 1 : 1;
    const name = 'player_' + FACE_SPRITE[p.facing] + fr;
    const im = IMG[name];
    drawSprite(ctx, name,
      Math.round(p.px - im.width / 2),
      C.BOARD_Y + rowOf(p.py) * C.TILE + C.TILE - im.height);
    ctx.globalAlpha = 1;
  } else {
    const name = 'player_dead' + (frameIndex(p.deathMs, C.DEAD_FRAME_MS, 6) + 1);
    const im = IMG[name];
    drawSprite(ctx, name,
      Math.round(p.px - im.width / 2),
      C.BOARD_Y + rowOf(p.py) * C.TILE + C.TILE - im.height);
  }
}