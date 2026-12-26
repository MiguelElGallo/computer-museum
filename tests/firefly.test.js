import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, payload } from '../src/firefly.js';
import { createCartridge } from '../src/cartridge.js';

function setup(file = payload) {
  let picture;
  const canvas = {
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }) => {
        picture = data.slice();
      },
    }),
  };
  const cues = [];
  const game = createGame(canvas, file, (cue) => cues.push(cue));
  function run(frames, axis = 0, held = false) {
    for (let i = 0; i < frames; i++) game.update(1 / 60, held, axis);
  }
  function draw() {
    game.render();
    return picture;
  }
  return { game, canvas, cues, draw, run };
}

test('the cartridge supplies the landing sites, spider anchors and six-row font', () => {
  const gameData = createCartridge(payload).decode();
  assert.equal(gameData.length, 244);
  assert.throws(() => setup(gameData.slice(1)), /cartridge/);
  const title = setup(gameData).draw();
  const copy = gameData.slice();
  copy.fill(0, 28);
  assert.notDeepEqual(setup(copy).draw(), title);
  gameData[5] = 193;
  const { game, run } = setup(gameData);
  run(1, 0, true);
  run(18, 1);
  run(19);
  assert.equal(game.score, 0);
  gameData[5] = 255;
  assert.throws(() => setup(gameData), /cartridge/);
});

test('256 × 192 display uses TI inks and two-color background strips outside sprites', () => {
  const { canvas, draw, run } = setup();
  assert.deepEqual([canvas.width, canvas.height], [256, 192]);
  const palette = new Set([
    0, 0x21c842, 0x5edc78, 0x5455ed, 0x7d76fc, 0xd4524d, 0x42ebf5, 0xfc5554, 0xff7978, 0xd4c154,
    0xe6ce80, 0x21b03b, 0xc95bba, 0xcccccc, 0xffffff,
  ]);
  function checkFrame(sprites) {
    const rgba = draw();
    assert.equal(rgba.length, 256 * 192 * 4);
    for (let y = 0; y < 192; y++)
      for (let x = 0; x < 256; x += 8) {
        const strip = new Set();
        for (let j = 0; j < 8; j++) {
          const i = (y * 256 + x + j) * 4;
          const color = (rgba[i] << 16) + (rgba[i + 1] << 8) + rgba[i + 2];
          assert.equal(rgba[i + 3], 255);
          assert.ok(palette.has(color));
          strip.add(color);
        }
        const overlays = sprites.filter(
          ([sx, sy]) => x + 8 > sx - 8 && x < sx + 8 && y >= sy - 8 && y < sy + 8,
        );
        assert.ok(strip.size <= 2 + 2 * overlays.length);
      }
    return rgba;
  }
  const cover = checkFrame([[175, 98]]);
  run(40);
  assert.notDeepEqual(draw(), cover);
  run(1, 0, true);
  checkFrame([
    [128, 163],
    [93, 130],
    [235, 71],
  ]);
});

test('the first leaf is safe while waiting, and repeat landings cannot farm points', () => {
  const { game, cues, run } = setup();
  run(1, 0, true);
  run(240);
  assert.equal(game.score, 0);
  assert.equal(cues.filter((c) => c === 'jump').length, 5);
  run(18, 1);
  run(180);
  assert.equal(game.score, 100);
  assert.equal(cues.filter((c) => c === 'point').length, 1);
  assert.ok(!cues.includes('crash'));
});

test('spiders and missed leaves cost lives, with a fresh press required to restart', () => {
  const { game, cues, run } = setup();
  run(1, 0, true);
  run(20, -1, true); // Intercept the low spider before the first landing.
  assert.deepEqual(cues, ['start', 'crash']);
  run(400, 1, true);
  assert.equal(game.state, 'crash');
  assert.equal(cues.filter((c) => c === 'crash').length, 3);
  run(1);
  run(1, 0, true);
  assert.equal(game.state, 'flying');
  assert.equal(game.score, 0);
});

test('directional inputs alone climb all fifteen leaves and preserve the high score', () => {
  const { game, cues, run, draw } = setup(createCartridge(payload).decode());
  run(1, 0, true);
  // Signed durations in 60 Hz ticks. Each jump to the next leaf takes 37 ticks.
  for (const path of [
    [17, 21, -26, -23, 18],
    [-25, -22, 28, 28, -21],
    [25, -25, -28, 25, 30],
  ]) {
    for (const n of path) {
      run(Math.abs(n), Math.sign(n));
      run(37 - Math.abs(n));
    }
    run(38);
    draw();
  }
  assert.equal(game.score, 1500);
  assert.equal(game.state, 'clear');
  assert.equal(cues.filter((c) => c === 'point').length, 14);
  assert.deepEqual(cues.slice(-1), ['win']);
  assert.ok(!cues.includes('crash'));
  run(1, 0, true);
  assert.equal(game.best, 1500);
  assert.equal(game.score, 0);
});
