import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, payload } from '../src/coast.js';

function setup(bytes = payload) {
  const events = [];
  let frame;
  const context = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (image) => {
      frame = image.data.slice();
    },
  };
  const canvas = { getContext: () => context };
  const game = createGame(canvas, bytes, (...args) => events.push(args));
  function run(frames, held = false, axis = 0) {
    for (let i = 0; i < frames; i++) game.update(1 / 60, held, axis);
  }
  function draw() {
    game.render();
    return frame;
  }
  return { game, canvas, events, draw, run };
}

test('the disk supplies both car sprites and a playable route', () => {
  assert.equal(payload.length, 759);
  assert.throws(() => setup(payload.slice(1)), /disk/);
  const a = setup(),
    b = setup();
  const bytes = payload.slice();
  bytes.fill(0, 51, 451);
  const noCar = setup(bytes);
  assert.notDeepEqual(a.draw(), noCar.draw());
  bytes.set(payload);
  bytes.fill(0, 451, 647);
  const noVan = setup(bytes);
  a.run(1, true);
  noVan.run(1, true);
  assert.notDeepEqual(a.draw(), noVan.draw());
  bytes.set(payload);
  bytes.fill(0, 647);
  const straight = setup(bytes);
  straight.run(2, true);
  b.run(2, true);
  straight.run(300);
  b.run(300);
  assert.notDeepEqual(straight.draw(), b.draw());
});

test('VIC-II bitmap uses the 16-colour palette and at most three local inks per 4×8 cell', () => {
  const { canvas, draw, run } = setup();
  assert.equal(canvas.width, 160);
  assert.equal(canvas.height, 200);
  const palette = new Set();
  for (let i = 3; i < 51; i += 3)
    palette.add(payload[i] * 65536 + payload[i + 1] * 256 + payload[i + 2]);
  const checkFrame = (frame, showCar) => {
    const inks = new Set();
    for (let top = 0; top < 200; top += 8)
      for (let left = 0; left < 160; left += 4) {
        inks.clear();
        for (let y = top; y < top + 8; y++)
          for (let x = left; x < left + 4; x++) {
            const offset = (y * 160 + x) * 4;
            const color = frame[offset] * 65536 + frame[offset + 1] * 256 + frame[offset + 2];
            assert.ok(palette.has(color));
            if (showCar && x >= 60 && x < 100 && y >= 128 && y < 168) {
              // Six multicolour sprite slots. The red overlay appears in the two rear light groups.
              if (color === 0xc46c71) {
                assert.ok(y >= 150 && y < 156 && ((x >= 61 && x <= 69) || (x >= 90 && x <= 98)));
              }
              continue;
            }
            if (color !== 0) inks.add(color);
          }
        assert.ok(inks.size <= 3);
      }
  };
  const initial = draw();
  checkFrame(initial, true);
  run(120);
  assert.notDeepEqual(initial, draw());
  run(1, true);
  run(900, false, 1);
  checkFrame(draw(), false);
});

test('boost, steering, checkpoints, timeout and one-button retry', () => {
  const boost = setup(),
    player = setup();
  boost.run(150, true);
  player.run(1, true);
  player.run(149);
  assert.equal(boost.game.state, 'flying');
  assert.ok(boost.game.score > player.game.score);
  for (let i = 0; i < 750; i++) {
    const m = player.game.score;
    player.run(1, false, m > 130 && m < 151 ? 1 : 0);
  }
  assert.equal(player.game.state, 'flying');
  assert.ok(player.game.score > 420);
  assert.equal(player.events.filter(([name]) => name === 'point').length, 1);
  player.draw();
  const best = player.game.best;
  player.run(960, false, 1);
  assert.equal(player.game.state, 'crash');
  assert.deepEqual(player.events.at(-1), ['engine', 0]);
  player.run(1, true);
  assert.equal(player.game.state, 'flying');
  assert.ok(player.game.best >= best);
  assert.equal(player.game.score, 0);
  assert.ok(
    player.events.filter(([name]) => name === 'engine').every(([, rpm]) => rpm >= 0 && rpm <= 1),
  );
});

test('collision ends the drive before the deadline and holding does not restart', () => {
  const { game, events, run } = setup();
  run(480, true);
  assert.equal(game.state, 'crash');
  assert.deepEqual(
    events.filter(([name]) => name !== 'engine'),
    [['start'], ['crash']],
  );
});
