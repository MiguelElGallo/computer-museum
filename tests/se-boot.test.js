import test from 'node:test';
import assert from 'node:assert/strict';
import { createSE, drawSE, drawSEMenu } from '../src/se-boot.js';
import { encodeWav } from '../src/tape.js';

const se = createSE();

test('SE boots from its SCSI disk and launches The Long Tide after Finder', () => {
  const phases = new Set();
  for (let frame = 0; frame <= 6.5 * 60; frame++) {
    const t = frame / 60;
    const { phase, drive, label } = se.progress(t);
    phases.add(phase);
    assert.equal(drive, 'HDD');
    if (t >= 4.2 && t <= 5.9) assert.match(label, /Finder|The Long Tide/);
  }
  assert.deepEqual([...phases], ['start', 'disk', 'system', 'finder', 'open', 'done']);
  assert.equal(se.progress(1.2).phase, 'disk');
  assert.match(se.progress(3).label, /System 6/);
  assert.equal(se.progress(6.49).phase, 'open');
  assert.equal(se.progress(6.5).phase, 'done');
  for (const t of [-1, 0, 0.8, 3.5, 5.2, 6.5, 60]) assert.equal(se.progress(t).active, false);
});

test('SE single power-on tone, disk head movements and activity light share the WAV timeline', () => {
  const { pcm, sampleRate, duration } = se;
  assert.equal(duration, 6.5);
  assert.equal(sampleRate, 48000);
  assert.equal(pcm.length, sampleRate * duration);
  assert.ok(pcm.every((x) => Math.abs(x) < 0.6));
  const wav = new DataView(encodeWav(se).buffer);
  assert.equal(wav.getUint32(24, true), sampleRate);
  assert.equal(wav.getUint32(40, true), pcm.length * 2);
  function rms(t) {
    const from = Math.round(t * sampleRate);
    const block = pcm.subarray(from, from + 0.025 * sampleRate);
    return Math.sqrt(block.reduce((s, n) => s + n * n, 0) / block.length);
  }
  const floor = rms(3.55);
  assert.ok(floor > 0.006);
  assert.ok(rms(0.15) > 0.06 && rms(0.15) > rms(0.35) && rms(0.35) > rms(0.55));
  let count = 0;
  let active = false;
  for (let ms = 0; ms < duration * 1000; ms++) {
    const t = ms / 1000;
    const lamp = se.progress(t).active;
    if (lamp && !active) {
      count++;
      assert.ok(rms(t) > 1.8 * floor, 'audible seek at ' + t);
    }
    active = lamp;
  }
  assert.equal(count, 10);
  assert.equal(rms(6.46), 0);
});

test('SE shows its computer, welcome box, Finder and selected story in a 512×342 one-bit raster', () => {
  const pixels = new Uint8Array(512 * 342);
  const ctx = {
    fillRect(x, y, w, h) {
      if (
        ![x, y, w, h].every(Number.isInteger) ||
        x < 0 ||
        y < 0 ||
        w < 1 ||
        h < 1 ||
        x + w > 512 ||
        y + h > 342
      ) {
        assert.fail('Out of bounds ' + [x, y, w, h]);
      }
      if (this.fillStyle !== '#000' && this.fillStyle !== '#fff') assert.fail('Non-binary color');
      for (let row = y; row < y + h; row++) {
        const offset = row * 512 + x;
        pixels.fill(this.fillStyle === '#fff' ? 1 : 0, offset, offset + w);
      }
    },
  };
  const at = (x, y) => pixels[512 * y + x];
  drawSE(ctx, -1);
  assert.ok(pixels.every((value) => value === 0));
  drawSE(ctx, 0.8);
  assert.ok(pixels.every((value) => value === 1));
  drawSE(ctx, 1.2);
  assert.deepEqual([...pixels.slice(0, 6)], [0, 1, 0, 1, 0, 1]);
  assert.deepEqual([at(244, 136), at(245, 136), at(245, 138)], [0, 0, 1]);
  drawSE(ctx, 3);
  assert.deepEqual([at(100, 130), at(101, 131), at(104, 134)], [0, 1, 0]);
  drawSE(ctx, 4.6);
  assert.deepEqual([at(12, 18), at(12, 19), at(210, 157)], [1, 0, 1]);
  drawSE(ctx, 5.4);
  assert.equal(at(210, 157), 0);
  drawSE(ctx, 6.49);
  assert.equal(at(7, 24), 0);
  drawSEMenu(ctx, 'File    Edit    Story');
  assert.deepEqual([at(42, 6), at(42, 18), at(42, 19)], [0, 1, 0]);
});
