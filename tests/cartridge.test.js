import test from 'node:test';
import assert from 'node:assert/strict';
import { createCartridge, drawCartridge } from '../src/cartridge.js';
import { payload } from '../src/firefly.js';
import { encodeWav } from '../src/tape.js';

test('the Firefly GROM menu record describes the installed game independently of audio', () => {
  const file = payload.slice();
  const cart = createCartridge(file);
  file.fill(0);
  cart.pcm.fill(0);
  assert.equal(cart.rom.length, 8192);
  assert.equal(cart.grom[0], 0xaa);
  const fields = new DataView(cart.grom.buffer);
  const entry = fields.getUint16(6) - 0x6000;
  assert.equal(fields.getUint16(entry), 0);
  const name = cart.grom.slice(entry + 5, entry + 5 + cart.grom[entry + 4]);
  assert.equal(new TextDecoder().decode(name), 'FIREFLY');
  assert.deepEqual(cart.decode(), payload);
  cart.decode().fill(0);
  assert.deepEqual(cart.decode(), payload);
});

test('a full 8 KiB ROM round-trips and the loader catches damaged or oversized media', () => {
  const bytes = Uint8Array.from({ length: 8192 }, (_, i) => i);
  const cart = createCartridge(bytes);
  assert.deepEqual(cart.decode(), bytes);
  for (const [part, index] of [
    [cart.rom, 8191],
    [cart.grom, 6],
    [cart.grom, 35],
  ]) {
    part[index] ^= 1;
    assert.throws(cart.decode, /checksum/);
    part[index] ^= 1;
  }
  assert.throws(() => createCartridge(new Uint8Array(8193)), RangeError);
  assert.throws(() => createCartridge('FIREFLY'), TypeError);
});

test('the module seats before reset, then the menu automatically selects Firefly', () => {
  const cart = createCartridge(payload);
  const stages = new Set();
  for (let i = 0; i <= 540; i++) {
    const t = i / 100,
      { phase, label, game } = cart.progress(t);
    assert.ok(label);
    assert.equal(game, Math.min(1, t / 0.9));
    stages.add(phase);
  }
  assert.deepEqual([...stages], ['insert', 'reset', 'title', 'menu', 'run', 'done']);
  assert.equal(cart.progress(0.9).phase, 'reset');
  assert.equal(cart.progress(3.3).label, 'Selecting 2 · Firefly');
  assert.equal(cart.progress(cart.duration).phase, 'done');
});

test('module slide, connector, TMS9919 acknowledgments and keystrokes share a 48 kHz clock', () => {
  const { pcm, sampleRate, duration } = createCartridge(payload);
  assert.equal(sampleRate, 48000);
  assert.equal(duration, 5.4);
  assert.equal(pcm.length, Math.round(duration * sampleRate));
  assert.equal(encodeWav({ pcm, sampleRate }).length, 44 + 2 * pcm.length);
  assert.ok(pcm.every((x) => Math.abs(x) < 0.7));
  function peak(t, seconds = 0.03) {
    const from = Math.round(t * sampleRate);
    return pcm
      .subarray(from, from + Math.round(seconds * sampleRate))
      .reduce((max, n) => Math.max(max, Math.abs(n)), 0);
  }
  assert.ok(peak(0.23) > 0.01);
  assert.ok(peak(0.9) > 0.1);
  assert.ok(peak(4.84) > 0.05);
  for (const t of [1.06, 3.057]) {
    const from = Math.round((t + 0.02) * sampleRate);
    // Count complete cycles. The tone divider is 80 on an NTSC console.
    let cycles = 0;
    for (let i = from; i < from + 4800; i++) if (pcm[i] < 0 && pcm[i + 1] >= 0) cycles++;
    assert.ok(Math.abs(cycles * 10 - 1398) < 11);
    assert.ok(peak(t + 0.155, 0.008) > 0.08);
    assert.ok(peak(t + 0.18) < 0.00001);
  }
  assert.equal(peak(5.1, 0.3), 0);
});

test('the console title, reset, menu and selection fit a 960 × 720 CRT', () => {
  function frame(t) {
    const paints = [];
    const context = {
      fillRect(x, y, w, h) {
        assert.ok([x, y, w, h].every(Number.isInteger));
        assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 960 && y + h <= 720);
        paints.push([x, y, w, h, this.fillStyle]);
      },
    };
    drawCartridge(context, t);
    return paints;
  }
  assert.equal(new Set(frame(-1).map((p) => p[4])).size, 15);
  assert.deepEqual(frame(-2), frame(1.7));
  assert.deepEqual(frame(1.1).at(-1), [0, 0, 960, 720, '#000000']);
  assert.notDeepEqual(frame(1.7), frame(3.3));
  assert.notDeepEqual(frame(3.3), frame(4.93));
  assert.deepEqual(frame(5.3), frame(1.1));
});
