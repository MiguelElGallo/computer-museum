import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, payload } from '../src/game.js';

function setup(data = payload) {
  const events = [];
  const colors = new Set();
  const context = {
    fillRect(...args) {
      assert.ok(args.every(Number.isFinite));
      colors.add(this.fillStyle);
    },
  };
  const canvas = { getContext: () => context };
  const game = createGame(canvas, data, (event) => events.push(event));
  function run(frames, held) {
    for (let i = 0; i < frames; i++) game.update(1 / 60, held);
  }
  return { game, run, canvas, events, colors };
}

test('the 240 bytes define the colors, sprite and gate course', () => {
  assert.equal(payload.length, 240);
  assert.throws(() => setup(payload.subarray(0, 239)), /tape/);
  const bytes = payload.slice();
  bytes.set([42, 43, 44], 3);
  const { game, colors } = setup(bytes);
  game.render();
  assert.ok(colors.has('rgb(42,43,44)'));
  bytes.fill(0, 36, 204);
  const empty = setup(bytes);
  empty.game.render();
  assert.ok(!empty.colors.has('rgb(42,43,44)'));

  // Move gate 1 down, making the same flight path miss it.
  bytes[204] = 161;
  const changed = setup(bytes);
  for (let i = 0; i < 7; i++) {
    changed.run(15, true);
    changed.run(15, false);
  }
  assert.equal(changed.game.state, 'crash');
  assert.equal(changed.game.score, 0);
});

test('one button starts, clears a gate, crashes and retries with the best score', () => {
  const { game, canvas, events, run } = setup();
  assert.equal(canvas.width, 320);
  assert.equal(canvas.height, 240);
  run(600, false);
  game.render();
  assert.equal(game.state, 'title');
  for (let i = 0; i < 7; i++) {
    run(15, true);
    run(15, false);
  }
  assert.equal(game.state, 'flying');
  assert.equal(game.score, 1);
  game.render();
  run(180, true);
  assert.equal(game.state, 'crash');
  game.render();
  assert.deepEqual(events, ['start', 'point', 'crash']);
  run(1, false);
  run(1, true);
  assert.equal(game.state, 'flying');
  assert.equal(game.score, 0);
  assert.equal(game.best, 1);
  assert.equal(events.at(-1), 'start');
});

test('a late frame cannot tunnel through a gate or restart a held button', () => {
  const { game, events } = setup();
  for (let i = 0; i < 20; i++) game.update(0.25, true);
  assert.equal(game.state, 'crash');
  assert.deepEqual(events, ['start', 'crash']);
});
