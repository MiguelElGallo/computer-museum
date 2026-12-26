// Capture the running display and synchronized sound for the Blender timeline.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { createMedia } from '../src/games.js';
import { encodeWav } from '../src/tape.js';
const job = process.env.JOB;
if (!job) throw Error('Set JOB to an external scratch directory');
const machine = process.argv[2] || 'atari';
const tape = createMedia(machine);
const out = job + '/renders' + (machine === 'atari' ? '' : '/' + machine);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(machine === 'atari' ? job + '/star-run.wav' : out + '/drive.wav', encodeWav(tape));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  // Keep the game modules on the development origin without attaching
  // its live-reload client to this long-running capture.
  await page.route('**/atlas.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body data-view="desk"></body>' }),
  );
  await page.goto(new URL('atlas.html', process.env.MUSEUM_URL || 'http://127.0.0.1:5185/').href);
  const atlas = await page.evaluate(async (machine) => {
    const { createDisplay } = await import('/src/display.js');
    const { games, createMedia } = await import('/src/games.js');
    const mac = machine === 'performa' ? (await import('/src/mac-desktop.js')).createDesktop() : null;
    const story = machine === 'se' ? (await import('/src/se-screen.js')).createAdventure() : null;
    const programming = machine === 'kaypro';
    const terminal = programming ? (await import('/src/kaypro.js')).createTerminal() : null;
    const { createArcadeAudio, loadMusic } = await import('/src/arcade-audio.js');
    const tape = createMedia(machine);
    const glass = document.createElement('canvas');
    glass.width = 960;
    glass.height = 720;
    const display = createDisplay(glass, machine);
    const cues = [];
    let clock = 0;
    const game =
      programming || mac || story
        ? null
        : games[machine].createGame(display.game, tape.decode(), (type, value) =>
            cues.push({ time: clock, type, value }),
          );
    // Firefly uses the same left/right controls as a visitor. Signed frame
    // counts at 15 fps carry it across the first two ponds.
    const hops = [
      [1, 4],
      [10, 5],
      [20, -6],
      [29, -6],
      [38, 4],
      [57, -6],
      [66, -6],
      [76, 7],
      [85, 7],
      [94, -5],
    ];
    const path = [
      [150, 401, 329],
      [167, 84, 203],
      [182, 379, 281],
      [196, 439, 234],
      [210, 259, 234],
      [224, 439, 375],
    ];
    const session =
      mac ||
      story ||
      (terminal && {
        draw(ctx, now) {
          terminal.draw(ctx, '', now);
        },
      });
    const destination = story ? 'story' : programming ? 'basic' : mac ? 'desktop' : 'game';
    const activity = [];
    const atlas = document.createElement('canvas');
    atlas.width = 320 * 16;
    atlas.height = 240 * 16;
    const ctx = atlas.getContext('2d');
    for (let i = 0; i < 256; i++) {
      const t = i / 15 - 2;
      if (machine === 'dtk' || programming || mac || story)
        activity.push(t >= 0 && tape.progress(t).active);
      const mode = t < 0 ? 'ready' : t < tape.duration ? 'loading' : destination;
      // Open Calculator, then work out 6 × 7 using its on-screen buttons.
      if (mode === 'desktop') {
        for (let j = 1; j < path.length; j++) {
          const [start, x, y] = path[j - 1];
          const [end, u, v] = path[j];
          if (i <= start || i > end) continue;
          const p = (i - start) / (end - start);
          mac.pointer('move', x + (u - x) * p, y + (v - y) * p);
          if (i === end) {
            mac.pointer('down', u, v);
            mac.pointer('up', u, v);
          }
        }
        if (i === 240 && mac.result !== '42') throw Error('Calculator sequence failed.');
      }
      if (mode === 'story') {
        if (i === 171) story.submit('TUNE');
        if (i === 202) story.submit('EAST');
        if (i === 228) story.submit('LISTEN');
      }
      if (mode === 'game') {
        clock = t - tape.duration;
        const fly = clock - 1.6;
        // A short recorded left/right sequence returns the ball between fuse strikes.
        const axis =
          machine !== 'dtk'
            ? 0
            : (i >= 183 && i <= 189) || (i >= 229 && i <= 232)
              ? 1
              : i >= 204 && i <= 210
                ? -1
                : 0;
        if (machine === 'ti') {
          const tick = Math.round(fly * 15);
          const hop = hops.find(([start, d]) => tick >= start && tick < start + Math.abs(d));
          game.update(1 / 15, tick === 0, hop ? Math.sign(hop[1]) : 0);
        } else game.update(1 / 15, fly >= 0 && fly % 0.8 < 0.4, axis);
        game.render();
      }
      display.draw(mode, t, tape, (1000 * i) / 15, session);
      ctx.drawImage(glass, 320 * (i % 16), 240 * Math.floor(i / 16), 320, 240);
    }
    const png = atlas.toDataURL('image/png').split(',')[1];
    if (machine === 'atari') return { png };
    if (programming || mac || story) return { png, activity };
    // Render the live Web Audio voices offline on the same timeline as the screen.
    const duration = 15 - tape.duration;
    const offline = new OfflineAudioContext(1, Math.round(duration * 48000), 48000);
    const audio = createArcadeAudio(
      offline,
      offline.destination,
      machine,
      machine === 'amiga' ? await loadMusic() : null,
    );
    const times = new Map();
    for (const cue of cues) {
      if (cue.time >= duration - 0.005) continue;
      if (!times.has(cue.time)) times.set(cue.time, []);
      times.get(cue.time).push(cue);
    }
    for (const [at, list] of times) {
      offline.suspend(at).then(() => {
        for (const cue of list) audio.fx(cue.type, cue.value);
        offline.resume();
      });
    }
    const rendered = await offline.startRendering();
    return { png, activity, pcm: Array.from(rendered.getChannelData(0)) };
  }, machine);
  fs.writeFileSync(out + '/atlas.png', Buffer.from(atlas.png, 'base64'));
  if (atlas.activity?.length) fs.writeFileSync(out + '/activity.json', JSON.stringify(atlas.activity));
  if (atlas.pcm) {
    const pcm = new Float32Array(tape.pcm.length + atlas.pcm.length);
    pcm.set(tape.pcm);
    pcm.set(atlas.pcm, tape.pcm.length);
    for (let i = 1; i <= 1800; i++) pcm[pcm.length - i] *= i / 1800;
    fs.writeFileSync(out + '/drive.wav', encodeWav({ pcm, sampleRate: 48000 }));
  }
} finally {
  await browser.close();
}
