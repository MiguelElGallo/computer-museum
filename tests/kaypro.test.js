import test from 'node:test';
import assert from 'node:assert/strict';
import { createKaypro, createTerminal, drawKaypro } from '../src/kaypro.js';
import { encodeWav } from '../src/tape.js';

// Read actual character and cursor positions from the drawing calls.
function capture(draw) {
  const glyph = { beginPath() {}, rect() {}, fill() {} };
  const sheet = { getContext: () => glyph };
  const rows = [];
  let cursor;
  const check = (x, y, w, h) => {
    assert.ok(x >= 0 && y >= 0 && x + w <= 960 && y + h <= 720);
    assert.ok([x, y, w, h].every(Number.isInteger));
  };
  draw({
    canvas: { ownerDocument: { createElement: () => sheet } },
    fillRect(x, y, w, h) {
      check(x, y, w, h);
      if (w === 10 && h === 21) cursor = [(x - 40) / 11, (y - 35) / 26];
    },
    drawImage(atlas, src, sy, sw, sh, x, y, w, h) {
      check(x, y, w, h);
      assert.ok(src >= 0 && src + sw <= atlas.width && sy + sh <= atlas.height);
      const row = (y - 32) / 26,
        col = (x - 37) / 11;
      assert.ok(Number.isInteger(row) && row < 25 && Number.isInteger(col) && col < 80);
      rows[row] = (rows[row] || '').padEnd(col, ' ') + String.fromCharCode(32 + src / sw);
    },
  });
  return { rows, cursor };
}

test('Kaypro 10 Winchester ready indicator stays lit while typing and after loading BASIC', () => {
  const disk = createKaypro();
  const phases = new Set();
  for (let frame = 0; frame <= disk.duration * 60; frame++) {
    const t = frame / 60;
    const state = disk.progress(t);
    phases.add(state.phase);
    assert.ok(state.label);
    assert.equal(state.drive, 'HDD');
    assert.equal(state.active, t >= 1.48);
  }
  assert.deepEqual([...phases], ['spin', 'boot', 'user', 'command', 'load', 'done']);
});

test('power switch, Winchester, keyboard and reads share the six-second startup clock', () => {
  const disk = createKaypro();
  const { pcm, sampleRate, duration } = disk;
  assert.equal(sampleRate, 48000);
  assert.equal(duration, 6);
  assert.equal(pcm.length, duration * sampleRate);
  assert.equal(new DataView(encodeWav(disk).buffer).getUint32(40, true), pcm.length * 2);
  assert.ok(pcm.every((x) => Math.abs(x) < 0.6));
  function rms(at) {
    const start = Math.round(at * sampleRate);
    const block = pcm.subarray(start, start + Math.round(sampleRate * 0.027));
    return Math.sqrt(block.reduce((s, n) => s + n * n, 0) / block.length);
  }
  const floor = rms(2.56);
  assert.ok(floor > 0.01 && floor > 4 * rms(0.15));
  for (const at of [0.015, 1.48, 1.73, 2.77, 3.44, 3.64, 4.84, 4.91, 5.06, 5.43]) {
    assert.ok(rms(at) > 1.5 * floor, 'mechanical event at ' + at);
  }
  assert.equal(rms(duration - 0.03), 0);
});

test('CP/M selects user 7 and starts MBASIC at the same Ok prompt as the interactive display', () => {
  const at = (t) => capture((ctx) => drawKaypro(ctx, t));
  assert.deepEqual(at(-1).rows, []);
  assert.deepEqual(at(1.5).rows, []);
  assert.match(at(2.4).rows[0], /KAYPRO 10 CP\/M/);
  assert.equal(at(2.6).rows.at(-1), 'A0>');
  assert.equal(at(3.2).rows.at(-1), 'A0>USER');
  assert.equal(at(3.8).rows[2], 'A0>USER 7');
  assert.equal(at(4.3).rows.at(-1), 'A7>MBA');
  assert.equal(at(5.2).rows.at(-1), 'A7>MBASIC');
  assert.match(at(5.6).rows[4], /^BASIC-80/);
  assert.equal(at(6).rows.at(-1), 'Ok');
  assert.deepEqual(
    at(6),
    capture((ctx) => createTerminal().draw(ctx, '', 0)),
  );
});

test('the 80 by 25 display wraps, scrolls and blinks without committing pending input', () => {
  const term = createTerminal();
  const saved = term.lines;
  const input = 'X'.repeat(80);
  const a = capture((ctx) => term.draw(ctx, input, 200));
  assert.deepEqual(a.cursor, [0, saved.length + 1]);
  assert.equal(capture((ctx) => term.draw(ctx, input, 750)).cursor, undefined);
  assert.deepEqual(term.lines, saved);
  const echo = term.write;
  echo(input + 'a\r\n\nXYZ');
  assert.deepEqual(term.lines.slice(-4), [input, 'a', '', 'XYZ']);
  for (let i = 0; i < 80; i++) echo('Line ' + i);
  assert.equal(term.lines.length, 25);
  assert.deepEqual(capture((ctx) => term.draw(ctx, 'RUN', 100)).cursor, [3, 24]);
  assert.equal(term.lines[0], 'Line 55');
  assert.equal(term.lines.at(-1), 'Line 79');
  assert.deepEqual(createTerminal().lines, saved);
});
