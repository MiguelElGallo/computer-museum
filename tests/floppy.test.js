import test from 'node:test';
import assert from 'node:assert/strict';
import { createFloppy, drawFloppy } from '../src/floppy.js';
import { payload } from '../src/game.js';
import { encodeWav } from '../src/tape.js';

function sequence(machine, boundaries) {
  const media = createFloppy(machine, payload);
  for (const [t, phase, drive] of boundaries) {
    const status = media.progress(t);
    assert.equal(status.phase, phase);
    assert.equal(status.drive, drive);
    assert.ok(status.label);
    assert.equal(status.active, ['boot', 'seek', 'data'].includes(phase));
  }
  return media;
}

test('1541-II seats the disk, latches, types LOAD, reads and runs', () => {
  const media = sequence('c64', [
    [0, 'insert', '1541'],
    [0.9, 'command', '1541'],
    [3.2, 'seek', '1541'],
    [4.7, 'data', '1541'],
    [7.2, 'run', '1541'],
    [8.4, 'done', '1541'],
  ]);
  assert.equal(media.duration, 8.4);
  assert.equal(media.progress(0.34).game, 0.5);
  assert.equal(media.progress(0.68).game, 1);
  assert.equal(media.progress(8.4).os, 0);
  assert.equal(media.disks.game.length, 683 * 256);
  assert.equal(media.disks.os, undefined);
});

test('Workbench on DF0: stays in place while DF1: loads the game', () => {
  const media = sequence('amiga', [
    [0, 'insert', 'DF0:'],
    [0.9, 'boot', 'DF0:'],
    [5.6, 'insert', 'DF1:'],
    [6.5, 'seek', 'DF1:'],
    [7.6, 'data', 'DF1:'],
    [10.15, 'run', 'DF1:'],
    [10.8, 'done', 'DF1:'],
  ]);
  assert.equal(media.duration, 10.8);
  assert.equal(media.progress(0.45).os, 0.5);
  assert.equal(media.progress(5.6).game, 0);
  assert.equal(media.progress(6.5).game, 1);
  assert.equal(media.progress(10.8).os, 1);
  assert.equal(media.desktop.path, 'DF1:Star Run');
  assert.equal(media.disks.game.length, 880 * 1024);
  assert.equal(media.disks.os.length, 880 * 1024);
  media.disks.os[880 * 512] ^= 0x80;
  assert.throws(media.decode, /checksum/);
});

test('the game comes from three checked disk extents independent of the mechanical soundtrack', () => {
  for (const machine of ['amiga', 'c64']) {
    const copy = payload.slice();
    const media = createFloppy(machine, copy);
    copy.fill(0);
    media.pcm.fill(0);
    const blocks = new Set();
    for (let t = 0; t < media.duration; t += 0.05) {
      const { phase, block } = media.progress(t);
      if (phase === 'data') blocks.add(block);
    }
    assert.equal(media.blocks, 3);
    assert.deepEqual([...blocks], [1, 2, 3]);
    assert.deepEqual(media.decode(), payload);
    const disk = media.disks.game;
    const offsets = machine === 'amiga' ? [880, 88, 682, 110] : [358, 336, 433, 231];
    for (const index of offsets) {
      const offset = index * (machine === 'amiga' ? 512 : 256);
      disk[offset] ^= 1;
      assert.throws(media.decode, /checksum/);
      disk[offset] ^= 1;
    }
  }
});

test('disk files preserve partial last extents and reject unsupported input', () => {
  assert.throws(() => createFloppy('other', payload), /Unsupported/);
  assert.throws(() => createFloppy('c64', new Uint8Array(763)), /too large/);
  const bytes = Uint8Array.from({ length: 253 }, (_, i) => i);
  assert.deepEqual(createFloppy('c64', bytes).decode(), bytes);
});

test('mechanical effects, seek bursts and motor stop are aligned in the WAV', () => {
  for (const machine of ['c64', 'amiga']) {
    const media = createFloppy(machine, payload);
    const { pcm, sampleRate, duration } = media;
    assert.equal(sampleRate, 48000);
    assert.equal(pcm.length / sampleRate, duration);
    assert.ok(pcm.every((x) => Math.abs(x) < 0.8));
    const wave = new DataView(encodeWav(media).buffer);
    assert.equal(wave.getUint32(40, true), pcm.length * 2);
    function rms(start, end) {
      const clip = pcm.subarray(Math.round(start * sampleRate), Math.round(end * sampleRate));
      return Math.sqrt(clip.reduce((sum, v) => sum + v * v, 0) / clip.length);
    }
    assert.ok(rms(0.85, 0.89) > 0.02);
    assert.equal(rms(duration - 0.1, duration), 0);
    if (machine === 'amiga') {
      assert.ok(rms(1.74, 1.84) > rms(1.92, 2.08) * 1.4);
      assert.ok(rms(6.45, 6.49) > 0.02);
      assert.ok(rms(7.05, 7.15) > rms(7.2, 7.4) * 1.4);
    } else {
      assert.ok(rms(3.77, 3.95) > rms(4.1, 4.3) * 1.4);
    }
  }
});

test('both idle screens and loading stages draw using only pixel rectangles', () => {
  for (const machine of ['c64', 'amiga']) {
    const media = createFloppy(machine, payload);
    const frames = new Set();
    for (let i = -2; i < media.duration * 10; i++) {
      let pixels = 0;
      const ctx = {
        fillRect(x, y, w, h) {
          if (![x, y, w, h].every(Number.isFinite)) throw Error('Invalid pixel coordinates');
          pixels++;
        },
      };
      drawFloppy(ctx, machine, i < 0 ? i : i / 10, i < 0 ? undefined : media);
      assert.ok(pixels > 80);
      frames.add(pixels);
    }
    assert.ok(frames.size > 6);
  }
});
