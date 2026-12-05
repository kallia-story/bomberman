/* Asset manifest + loader. Plain script, no modules (file:// safe). */
'use strict';
const ASSET_FILES = [
  'background', 'grass', 'block', 'stone', 'door', 'power', 'power_bg',
  'friend', 'clock', 'star',
  'bomb1', 'bomb2', 'bomb3',
  'fire1', 'fire2', 'fire3', 'fire4',
  'fire_stone1', 'fire_stone2', 'fire_stone3', 'fire_stone4', 'fire_stone5',
  'player_front1', 'player_front2', 'player_front3',
  'player_back1', 'player_back2', 'player_back3',
  'player_left1', 'player_left2', 'player_left3',
  'player_right1', 'player_right2', 'player_right3',
  'player_dead1', 'player_dead2', 'player_dead3',
  'player_dead4', 'player_dead5', 'player_dead6',
  'enemy1', 'enemy2', 'enemy3', 'enemy4',
  'enemy_dead1', 'enemy_dead2', 'enemy_dead3', 'enemy_dead4'
];
const IMG = {};
function loadAssets() {
  return new Promise(function (resolve, reject) {
    let left = ASSET_FILES.length;
    if (!left) resolve(IMG);
    ASSET_FILES.forEach(function (name) {
      const im = new Image();
      im.onload = function () { if (--left === 0) resolve(IMG); };
      im.onerror = function () { reject(new Error('asset load failed: ' + name)); };
      im.src = 'materials/' + name + '.png';
      IMG[name] = im;
    });
  });
}