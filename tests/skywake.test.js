import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, payload } from '../src/skywake.js';
import { skyPalette } from '../src/skyscape.js';
import { createFloppy } from '../src/floppy.js';

// Skywake uses only opaque, whole-pixel fills and unscaled layer copies.
// Zero means transparent. Allocate after the game sets the canvas dimensions.
function bitmap() {
  const canvas = { getContext: () => ctx };
  let pixels;
  const ctx = {
    canvas,
    get pixels() {
      return (pixels ??= new Uint32Array(canvas.width * canvas.height));
    },
    set fillStyle(hex) {
      this.color = 0xff000000 + parseInt(hex.slice(1), 16);
    },
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger));
      const left = Math.max(0, x),
        right = Math.min(canvas.width, x + w);
      if (right <= left) return;
      for (let j = Math.max(0, y); j < Math.min(canvas.height, y + h); j++) {
        const start = j * canvas.width;
        this.pixels.fill(this.color, start + left, start + right);
      }
    },
    drawImage(strip, x, y) {
      assert.ok(Number.isInteger(x));
      assert.equal(y, 0);
      assert.equal(strip.height, canvas.height);
      const source = strip.getContext('2d').pixels;
      const left = Math.max(0, x),
        right = Math.min(canvas.width, x + strip.width);
      for (let j = 0; j < canvas.height; j++) {
        const start = j * strip.width - x;
        for (let i = left; i < right; i++) {
          const pixel = source[start + i];
          if (pixel) this.pixels[j * canvas.width + i] = pixel;
        }
      }
    },
  };
  return canvas;
}

function setup(bytes = payload) {
  const canvas = bitmap(),
    events = [];
  let game;
  const previous = globalThis.document;
  try {
    globalThis.document = { createElement: bitmap };
    game = createGame(canvas, bytes, (event) => events.push(event));
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
  function run(frames, held) {
    for (let i = 0; i < frames; i++) game.update(1 / 60, held);
  }
  function draw() {
    const pixels = canvas.getContext('2d').pixels;
    pixels.fill(0);
    game.render();
    return pixels.slice();
  }
  return { game, canvas, events, draw, run };
}

test('Skywake reads the interceptor, enemy sprites and formations from the Amiga disk', () => {
  const disk = createFloppy('amiga', payload);
  const bytes = disk.decode();
  assert.deepEqual(bytes, payload);
  assert.equal(bytes.length, 718);
  assert.throws(() => setup(bytes.slice(1)), /disk/);
  const corrupt = bytes.slice();
  corrupt[34] = 0xff;
  assert.throws(() => setup(corrupt), /sprite color/);

  const actual = setup(bytes);
  // Ten RGB inks follow the four-byte header. Two pixels share each sprite byte.
  const heroEnd = 34 + (44 * 22) / 2;
  const stageStart = heroEnd + (22 * 16) / 2;
  const noHero = setup(bytes.slice().fill(0, 34, heroEnd));
  assert.notDeepEqual(actual.draw(), noHero.draw());

  const noEnemy = setup(bytes.slice().fill(0, heroEnd, stageStart));
  const lower = bytes.slice();
  lower[stageStart] = 180;
  const relocated = setup(lower);
  for (const scene of [actual, noEnemy, relocated]) scene.run(40, true);
  const frame = actual.draw();
  assert.notDeepEqual(frame, noEnemy.draw());
  assert.notDeepEqual(frame, relocated.draw());
});

function checkPalette(frame) {
  const palette = new Set(skyPalette.map((hex) => 0xff000000 + parseInt(hex.slice(1), 16)));
  for (let i = 4; i < 34; i += 3)
    palette.add(0xff000000 + payload[i] * 65536 + payload[i + 1] * 256 + payload[i + 2]);
  assert.ok(palette.size <= 32);
  for (const color of palette) {
    for (const shift of [0, 8, 16]) assert.equal(((color >>> shift) & 255) % 17, 0);
  }
  const colors = new Set(frame);
  assert.ok(colors.size > 20);
  for (const color of colors) assert.ok(palette.has(color), 'Unregistered pixel ' + color.toString(16));
}

test('title, play and game over share at most 32 opaque 12-bit OCS colors', () => {
  const { game, canvas, draw, run } = setup();
  assert.deepEqual([canvas.width, canvas.height], [320, 240]);
  assert.equal(game.state, 'title');
  checkPalette(draw());
  run(90, true);
  assert.equal(game.state, 'flying');
  checkPalette(draw());
  run(1800, true);
  assert.equal(game.state, 'crash');
  checkPalette(draw());
});

test('holding rises, releasing dives, shots score automatically and only a new press retries', () => {
  const { game, events, run, draw } = setup();
  // Locate the silver hull independently of the shots and scrolling scenery.
  function hullTop() {
    const pixel = draw().findIndex((c, i) => i % 320 < 80 && c === 0xffddddff);
    assert.ok(pixel >= 0);
    return Math.floor(pixel / 320);
  }
  run(60, true);
  const high = hullTop();
  run(60, false);
  assert.ok(hullTop() > high + 70);
  assert.equal(events[0], 'start');
  assert.ok(events.includes('laser'));
  assert.ok(events.includes('point'));
  assert.equal(game.score, 100 * events.filter((event) => event === 'point').length);
  run(2400, true);
  assert.equal(game.state, 'crash');
  assert.equal(events.at(-1), 'crash');
  const best = game.score;
  assert.equal(game.best, best);
  run(30, true);
  assert.equal(game.state, 'crash');
  run(1, false);
  run(1, true);
  assert.equal(game.state, 'flying');
  assert.equal(game.score, 0);
  assert.equal(game.best, best);
});

test('one-button flight can defeat the last formation and the boss', () => {
  const { game, run, draw } = setup();
  for (let i = 0; i < 32 && game.state !== 'clear'; i++) {
    run(70, i % 2 === 0);
    if (i === 23) checkPalette(draw());
  }
  assert.equal(game.state, 'clear');
  assert.ok(game.score >= 2000);
  assert.equal(game.best, game.score);
  checkPalette(draw());
});
