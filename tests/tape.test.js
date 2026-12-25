import test from 'node:test';
import assert from 'node:assert/strict';
import { createTape, encodeWav } from '../src/tape.js';
import { payload } from '../src/game.js';

// Independent check on the clean tape using rising crossings, not the receiver's filters.
function crossings(samples) {
  let count = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i - 1] <= 0 && samples[i] > 0) count++;
  }
  return count;
}

function readByte(track, start) {
  let word = 0;
  for (let i = 0; i < 10; i++) {
    const offset = start + i * 80;
    const n = crossings(track.subarray(offset, offset + 80));
    assert.ok(n >= 6 && n <= 9);
    if (n >= 8) word |= 1 << i;
  }
  assert.equal(word & 0x201, 0x200);
  return (word >> 1) & 255;
}

test('600 baud, sync bytes, LSB order, partial length, carry-around checksums and EOF', () => {
  const { track, sampleRate } = createTape(Uint8Array.of(0x80));
  assert.equal(sampleRate, 48000);
  assert.ok(Math.abs(crossings(track.subarray(0, sampleRate)) - 5327) <= 1);
  const first = 1.5 * sampleRate;
  const second = first + 2.45 * sampleRate;
  const record = (start) => Array.from({ length: 132 }, (_, i) => readByte(track, start + i * 800));
  assert.deepEqual(record(first), [0x55, 0x55, 0xfa, 0x80, ...Array(126).fill(0), 1, 0x27]);
  assert.deepEqual(record(second), [0x55, 0x55, 0xfe, ...Array(128).fill(0), 0xa9]);
  // Eight contiguous zeros in the framing of 0x80 give a longer space tone.
  const space = track.subarray(first + 3 * 800, first + 3 * 800 + 8 * 80);
  assert.ok(Math.abs(crossings(space) - (3995 * 8) / 600) < 1);
});

test('game data survives a round trip through the audible mix at both leader lengths', () => {
  for (const fullLeader of [false, true]) {
    const copy = payload.slice();
    const tape = createTape(copy, { fullLeader });
    copy.fill(0);
    tape.track.fill(0);
    assert.deepEqual(tape.decode(), payload);
    assert.equal(tape.blocks, 3);
    assert.equal(tape.duration, fullLeader ? 28.45 : 9.7);
  }
});

test('record boundaries, including full 128-byte records, preserve all byte values', () => {
  for (const length of [0, 127, 128, 129, 256, 257]) {
    const input = Uint8Array.from({ length }, (_, i) => i);
    const tape = createTape(input);
    assert.equal(tape.blocks, Math.ceil(length / 128) + 1);
    assert.deepEqual(tape.decode(), input);
  }
});

test('a dropout or a flipped data bit in the mix prevents a false load', () => {
  const tape = createTape(Uint8Array.of(0));
  const offset = Math.round(2.3 * tape.sampleRate) + 3 * 800 + 80;
  // Replace bit 0 of the first data byte with a mark, retaining the original checksum.
  for (let i = 0; i < 80; i++) tape.pcm[offset + i] = 0.1 * Math.sin((2 * Math.PI * 5327 * i) / 48000);
  assert.throws(tape.decode, /checksum/);
  tape.pcm.fill(0, offset, offset + 80);
  assert.throws(tape.decode, /signal lost/);
});

test('transport events track exact sample boundaries', () => {
  const { progress } = createTape(payload);
  for (const [t, phase, block] of [
    [0, 'start', 0],
    [0.8, 'leader', 0],
    [2.3, 'data', 1],
    [4.5, 'gap', 1],
    [4.75, 'data', 2],
    [6.95, 'gap', 2],
    [7.2, 'data', 3],
    [9.4, 'stop', 3],
    [9.7, 'done', 3],
  ])
    assert.deepEqual(progress(t), { phase, block });
});

test('POKEY receive tone has the 19-toggle sidebands, with headroom in mono WAV', () => {
  const tape = createTape(payload);
  const { pcm, sampleRate } = tape;
  const window = pcm.subarray(2.4 * sampleRate, 3.4 * sampleRate);
  function amplitude(hz) {
    let x = 0,
      y = 0;
    for (let i = 0; i < window.length; i++) {
      const phase = (2 * Math.PI * hz * i) / sampleRate;
      x += window[i] * Math.sin(phase);
      y += window[i] * Math.cos(phase);
    }
    return (2 * Math.hypot(x, y)) / window.length;
  }
  assert.ok(amplitude(570) > 0.07 && amplitude(630) > 0.07);
  assert.ok(amplitude(600) < 0.005);
  assert.ok(pcm.every((v) => Math.abs(v) < 0.8));
  const wav = new DataView(encodeWav(tape).buffer);
  assert.equal(wav.getUint32(24, true), sampleRate);
  assert.equal(wav.getUint32(40, true), 2 * pcm.length);
  for (let i = 0; i < pcm.length; i++) pcm[i] = wav.getInt16(44 + 2 * i, true) / 32767;
  assert.deepEqual(tape.decode(), payload);
});
