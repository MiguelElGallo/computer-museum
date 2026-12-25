import test from 'node:test';
import assert from 'node:assert/strict';
import { createHdd, drawHdd } from '../src/hdd.js';
import { payload } from '../src/volt.js';
import { encodeWav } from '../src/tape.js';

test('the installed DOS game reads from sparse checked sectors independent of its sound', () => {
  const bytes = payload.slice();
  const disk = createHdd(bytes);
  bytes.fill(0);
  disk.pcm.fill(0);
  assert.deepEqual(disk.decode(), payload);
  assert.equal(disk.sectors.size, disk.blocks + 1);
  for (const sector of disk.sectors.values()) {
    assert.equal(sector.length, 512);
    sector[0] ^= 0x80;
    assert.throws(disk.decode, /sector checksum/);
    sector[0] ^= 0x80;
  }
  assert.deepEqual(disk.decode(), payload);
});

test('the disk preserves partial extents and detects missing sectors and invalid payloads', () => {
  for (const length of [1, 1200, 1535, 1536]) {
    const bytes = Uint8Array.from({ length }, (_, i) => (i * 13 + 19) & 255);
    const disk = createHdd(bytes);
    assert.deepEqual(disk.decode(), bytes);
    disk.sectors.delete(disk.sectors.keys().next().value);
    assert.throws(disk.decode, /sector checksum/);
  }
  assert.throws(() => createHdd(new Uint8Array(1537)), /too large/);
  assert.throws(() => createHdd('VOLT'), TypeError);
});

test('power-on, POST, DOS and the game all use the internal drive without an insertion phase', () => {
  const disk = createHdd(payload);
  const phases = new Set();
  for (let frame = 0; frame <= disk.duration * 60; frame++) {
    const state = disk.progress(frame / 60);
    assert.equal(state.drive, 'HDD');
    assert.ok(state.label);
    phases.add(state.phase);
  }
  assert.deepEqual([...phases], ['spin', 'post', 'boot', 'command', 'seek', 'data', 'run', 'done']);
  assert.ok(disk.progress(1.05).active);
  assert.equal(disk.progress(2.6).active, false);
  assert.equal(disk.progress(5.3).active, false);
  assert.equal(disk.progress(disk.duration).active, false);
  for (const [i, t] of [5.95, 6.32, 6.6].entries()) {
    assert.ok(disk.progress(t).active);
    assert.equal(disk.progress(t).block, i + 1);
  }
  assert.equal(disk.progress(disk.duration).fraction, 1);
});

test('the startup WAV synchronizes power switch, spindle, POST beep, typing and seeks', () => {
  const disk = createHdd(payload);
  const { pcm, duration, sampleRate } = disk;
  assert.equal(sampleRate, 48000);
  assert.equal(pcm.length, duration * sampleRate);
  assert.ok(pcm.every((v) => Math.abs(v) < 0.8));
  const wav = new DataView(encodeWav(disk).buffer);
  assert.equal(wav.getUint32(40, true), pcm.length * 2);
  function rms(a, b) {
    const clip = pcm.subarray(Math.round(a * sampleRate), Math.round(b * sampleRate));
    return Math.sqrt(clip.reduce((sum, v) => sum + v * v, 0) / clip.length);
  }
  const floor = rms(4.5, 4.8);
  assert.ok(rms(0, 0.06) > 0.02);
  assert.ok(floor > 0.009 && floor > 3 * rms(0.13, 0.2));
  // Measure the PC speaker's ~896 Hz component separately from the spindle.
  function beepLevel(time) {
    const start = Math.round(time * sampleRate);
    const count = sampleRate / 8;
    let sine = 0,
      cosine = 0;
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * 896 * i) / sampleRate;
      sine += pcm[start + i] * Math.sin(angle);
      cosine += pcm[start + i] * Math.cos(angle);
    }
    return (2 * Math.hypot(sine, cosine)) / count;
  }
  assert.ok(beepLevel(2.4) < 0.005);
  assert.ok(beepLevel(2.61) > 0.09);
  assert.ok(beepLevel(2.8) < 0.005);
  assert.ok(rms(5.01, 5.04) > 1.3 * floor);
  assert.ok(rms(5.77, 5.8) > 1.6 * floor);
  for (const t of [2.97, 5.95, 6.32, 6.6]) assert.ok(rms(t, t + 0.06) > 1.5 * floor);
  assert.equal(rms(duration - 0.04, duration), 0);
});

test('the idle CRT, memory count, DOS prompt and typed command use crisp pixel rectangles', () => {
  const frames = new Set();
  for (let tick = -2; tick < 780; tick++) {
    let count = 0;
    const ctx = {
      fillRect(x, y, w, h) {
        if (![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || x + w > 960 || y + h > 720)
          throw Error('Invalid pixel coordinates');
        count++;
      },
    };
    drawHdd(ctx, tick < 0 ? tick : tick / 100);
    if (tick >= 50 || tick < 0) assert.ok(count > 80);
    frames.add(count);
  }
  assert.ok(frames.size > 20);
});
