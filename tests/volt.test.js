import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, payload } from '../src/volt.js';

function setup(file = payload) {
  let pixels;
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: ({ data }) => {
      pixels = data.slice();
    },
  };
  const canvas = { getContext: () => ctx };
  const sounds = [];
  const game = createGame(canvas, file, (sound) => sounds.push(sound));
  function run(frames, held = false, axis = 0) {
    for (let i = 0; i < frames; i++) game.update(1 / 60, held, axis);
  }
  function draw() {
    game.render();
    return pixels;
  }
  return { game, canvas, sounds, run, draw };
}

test('the installed Volt file supplies a playable fuse panel and the in-game lettering', () => {
  assert.equal(payload.length, 311);
  assert.throws(() => setup(payload.slice(1)), /Volt file/);
  const bytes = payload.slice();
  bytes.fill(1, 4, 15);
  assert.throws(() => setup(bytes), /fuse panel/);
  bytes.set(payload);
  const normal = setup();
  bytes[5] = 0;
  const missingCell = setup(bytes);
  normal.run(1, true);
  missingCell.run(1, true);
  assert.notDeepEqual(missingCell.draw(), normal.draw());
  bytes.set(payload);
  bytes.fill(0, 59);
  assert.notDeepEqual(setup(bytes).draw(), setup().draw());
});

test('title, game, discharge and game over fit one opaque 320 × 200 EGA screen', () => {
  const { draw, run, canvas } = setup();
  assert.equal(canvas.width, 320);
  assert.equal(canvas.height, 200);
  const palette = new Set([
    0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555, 0x5555ff,
    0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
  ]);
  const inks = new Set();
  function frame() {
    const rgba = draw();
    assert.equal(rgba.length, 320 * 200 * 4);
    for (let i = 0; i < rgba.length; i += 4) {
      assert.equal(rgba[i + 3], 255);
      inks.add((rgba[i] << 16) + (rgba[i + 1] << 8) + rgba[i + 2]);
    }
    return rgba;
  }
  const title = frame();
  run(22);
  assert.notDeepEqual(frame(), title);
  run(10, true);
  frame();
  run(194);
  frame();
  run(300);
  frame();
  assert.deepEqual(inks, palette);
});

test('three missed balls end the game, release and tap to restart with best score intact', () => {
  const { game, sounds, run } = setup();
  assert.equal(game.state, 'title');
  run(600, true);
  assert.equal(game.state, 'crash');
  assert.equal(sounds.filter((s) => s === 'crash').length, 3);
  assert.equal(sounds.filter((s) => s === 'start').length, 3);
  const high = game.score;
  assert.ok(high > 0);
  run(1);
  run(1, true);
  assert.equal(game.state, 'flying');
  assert.equal(game.score, 0);
  assert.equal(game.best, high);
});

test('a left/right replay discharges all five rows and gives a single win cue', () => {
  const { game, sounds, run, draw } = setup();
  // Start frame and signed direction duration at 60 Hz. No internal state edits.
  const input = [
    [45, 25],
    [135, -10],
    [231, 4],
    [319, -2],
    [405, -41],
    [496, -8],
    [577, -4],
    [671, 4],
    [685, 15],
    [700, -19],
    [800, 13],
    [907, 16],
  ];
  run(1, true);
  let frame = 1;
  for (const [start, count] of input) {
    run(start - frame);
    run(Math.abs(count), false, Math.sign(count));
    frame = start + Math.abs(count);
  }
  run(240);
  draw();
  assert.equal(game.state, 'clear');
  assert.equal(game.score, 1500);
  assert.equal(sounds.filter((s) => s === 'point').length, 4);
  assert.equal(sounds.filter((s) => s === 'win').length, 1);
  assert.equal(sounds.at(-1), 'win');
  assert.ok(sounds.includes('wall'));
  assert.ok(!sounds.includes('crash'));
  run(1, true);
  assert.equal(game.state, 'flying');
  assert.equal(game.best, 1500);
});
