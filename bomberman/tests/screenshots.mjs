/* Visual evidence capture: node tests/screenshots.mjs */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const OUT = join(fileURLToPath(import.meta.url), '..', 'screenshots');
await mkdir(OUT, { recursive: true });
const s = await startServer();
const b = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true
});
const p = await b.newPage();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await p.setViewport({ width: 1280, height: 900 });
await p.goto(s.url, { waitUntil: 'networkidle0' });
await p.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady');
await sleep(300);
await p.screenshot({ path: join(OUT, '01-menu.png') });

await p.click('#btn-play');
await sleep(400);
await p.evaluate(() => {
  const D = window.BOMBER_DEBUG;
  D.press('right'); D.fastForward(400); D.release('right');
  D.bomb(); D.fastForward(2400);
});
await sleep(120);
await p.screenshot({ path: join(OUT, '02-playing-blast.png') });

await p.evaluate(() => {
  const D = window.BOMBER_DEBUG;
  World.S.door.revealed = true;
  World.S.enemies.forEach((e) => { e.alive = false; e.deathMs = 9999; });
  World.S.score = 950;
  D.fastForward(32);
  const door = D.getState().door;
  World.S.player.px = 15 + door.col * 36 + 18;
  World.S.player.py = 8 + door.row * 36 + 18;
  D.fastForward(32);
});
await sleep(300);
await p.screenshot({ path: join(OUT, '03-win.png') });

await p.setViewport({ width: 375, height: 667, isMobile: true, hasTouch: true });
await p.waitForFunction('window.BOMBER_DEBUG && window.BOMBER_DEBUG.assetsReady');
await p.evaluate(() => window.BOMBER_DEBUG.start());
await sleep(400);
await p.screenshot({ path: join(OUT, '04-mobile.png') });

await p.setViewport({ width: 1280, height: 900 });
await p.goto(s.url + 'mock.html', { waitUntil: 'networkidle0' });
await sleep(400);
await p.screenshot({ path: join(OUT, '05-mock.png'), fullPage: true });

await b.close(); await s.close();
console.log('screenshots saved to tests/screenshots/');