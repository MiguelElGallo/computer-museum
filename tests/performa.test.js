import test from 'node:test';
import assert from 'node:assert/strict';
import { createPerforma, drawPerforma } from '../src/performa.js';
import { encodeWav } from '../src/tape.js';

const disk = createPerforma();

test('Performa 400 has a steady power lamp throughout boot and on the desktop', () => {
  assert.equal(disk.progress(-1).active, false);
  const phases = new Set();
  for (let frame = 0; frame <= 8 * 60; frame++) {
    const { phase, label, active, drive } = disk.progress(frame / 60);
    assert.ok(label);
    assert.equal(active, true);
    assert.equal(drive, 'HDD');
    phases.add(phase);
  }
  assert.deepEqual([...phases], ['start', 'disk', 'system', 'extensions', 'finder', 'done']);
  assert.match(disk.progress(2.7).label, /System 7\.0\.1P/);
  assert.match(disk.progress(5.2).label, /System/);
  assert.equal(disk.progress(6.99).phase, 'finder');
  assert.equal(disk.progress(7).phase, 'done');
});

test('the 640×480 boot shows a computer, the welcome box and five extension icons in sequence', () => {
  function capture(t) {
    const icons = new Set();
    let box = false,
      computer = false;
    const colors = new Set();
    drawPerforma(
      {
        fillRect(x, y, w, h) {
          assert.ok([x, y, w, h].every(Number.isInteger));
          assert.ok(x >= 0 && y >= 0 && x + w <= 640 && y + h <= 480 && w > 0 && h > 0);
          colors.add(this.fillStyle);
          if (w > 250 && w < 640) box = true;
          if (y >= 428) icons.add(Math.floor((x - 20) / 40));
          else if (w === 2 && h === 2) computer = true;
        },
      },
      t,
    );
    assert.ok(colors.size <= 256);
    return { box, computer, icons: [...icons] };
  }
  assert.deepEqual(capture(-1), { box: false, computer: false, icons: [] });
  assert.deepEqual(capture(1.7), { box: false, computer: true, icons: [] });
  assert.deepEqual(capture(2.7), { box: true, computer: true, icons: [] });
  for (const [i, t] of [3.5, 4, 4.7, 5.2, 6].entries()) {
    assert.deepEqual(capture(t).icons, [0, 1, 2, 3, 4].slice(0, i + 1));
  }
});

test('Performa startup WAV contains one sustained chime, disk reads and a quiet handoff', () => {
  const { pcm, sampleRate, duration } = disk;
  assert.equal(duration, 7);
  assert.equal(sampleRate, 48000);
  assert.equal(pcm.length, duration * sampleRate);
  assert.ok(pcm.every((x) => Math.abs(x) < 0.6));
  const wav = new DataView(encodeWav(disk).buffer);
  assert.equal(wav.getUint32(24, true), sampleRate);
  assert.equal(wav.getUint32(40, true), pcm.length * 2);
  function rms(at) {
    const from = Math.round(at * sampleRate);
    const block = pcm.subarray(from, from + Math.round(0.025 * sampleRate));
    return Math.sqrt(block.reduce((s, n) => s + n * n, 0) / block.length);
  }
  const floor = rms(3.2);
  assert.ok(floor > 0.006);
  assert.ok(rms(0.17) > 5 * floor && rms(0.37) > 3 * floor);
  // One seek just before each extension appears, then the Finder read.
  for (const time of [1.35, 2.64, 3.37, 3.82, 4.58, 5.04, 5.79, 6.35]) {
    assert.ok(rms(time) > 1.5 * floor, 'mechanical event at ' + time);
  }
  assert.equal(rms(6.96), 0);
});
