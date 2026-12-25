// Feed the original game and decoded audio into a single packed texture.
import fs from 'node:fs';
import { createFloppy } from '../src/floppy.js';
import { chromium } from 'playwright';
import { payload } from '../src/game.js';
import { createTape, encodeWav } from '../src/tape.js';
const job = process.env.JOB;
if (!job) throw Error('Set JOB to an external scratch directory');
const machine = process.argv[2] || 'atari';
const tape = machine === 'atari' ? createTape(payload) : createFloppy(machine, payload);
const out = job + '/renders' + (machine === 'atari' ? '' : '/' + machine);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(machine === 'atari' ? job + '/star-run.wav' : out + '/drive.wav', encodeWav(tape));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(process.env.MUSEUM_URL || 'http://127.0.0.1:5185/');
  const atlas = await page.evaluate(async (machine) => {
    const { createDisplay } = await import('/src/display.js');
    const { createGame, payload } = await import('/src/game.js');
    const { createTape } = await import('/src/tape.js');
    const { createFloppy } = await import('/src/floppy.js');
    const tape = machine === 'atari' ? createTape(payload) : createFloppy(machine, payload);
    const glass = document.createElement('canvas');
    glass.width = 960;
    glass.height = 720;
    const display = createDisplay(glass, machine);
    const game = createGame(display.game, tape.decode());
    const atlas = document.createElement('canvas');
    atlas.width = 320 * 16;
    atlas.height = 240 * 16;
    const ctx = atlas.getContext('2d');
    for (let i = 0; i < 256; i++) {
      const t = i / 15 - 2;
      const mode = t < 0 ? 'ready' : t < tape.duration ? 'loading' : 'game';
      if (mode === 'game') {
        const fly = t - tape.duration - 1.6;
        game.update(1 / 15, fly >= 0 && fly % 0.8 < 0.4);
        game.render();
      }
      display.draw(mode, t, tape, (1000 * i) / 15);
      ctx.drawImage(glass, 320 * (i % 16), 240 * Math.floor(i / 16), 320, 240);
    }
    return atlas.toDataURL('image/png').split(',')[1];
  }, machine);
  fs.writeFileSync(out + '/atlas.png', Buffer.from(atlas, 'base64'));
} finally {
  await browser.close();
}
