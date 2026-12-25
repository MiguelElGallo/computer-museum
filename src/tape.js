// Atari short-gap cassette transport. See docs/tape.md for signal paths and timing.
const RATE = 48000,
  BIT = RATE / 600,
  BYTE = BIT * 10,
  RECORD = 132 * BYTE;
const SPACE = 3995,
  MARK = 5327,
  TAU = 2 * Math.PI;
const START = RATE * 0.8,
  GAP = RATE / 4,
  POST = RATE / 20,
  STOP = RATE / 4;
const FULL = 0xfc,
  PARTIAL = 0xfa,
  EOF = 0xfe;

function checksum(record) {
  let sum = 0;
  for (let i = 0; i < 131; i++) {
    sum += record[i];
    sum = (sum & 255) + (sum >> 8);
  }
  return sum;
}

function frame(data) {
  const record = new Uint8Array(132);
  record.set([0x55, 0x55, !data.length ? EOF : data.length === 128 ? FULL : PARTIAL]);
  record.set(data, 3);
  if (record[2] === PARTIAL) record[130] = data.length;
  record[131] = checksum(record);
  return record;
}

function recordTrack(payload, blocks, leader) {
  const track = new Float32Array(leader + blocks * (GAP + RECORD) + POST);
  let index = 0,
    phase = 0;
  function tone(hz, count) {
    const advance = (TAU * hz) / RATE;
    for (let i = 0; i < count; i++) {
      track[index++] = 0.65 * Math.sin(phase);
      phase += advance;
    }
  }
  tone(MARK, leader);
  for (let b = 0; b < blocks; b++) {
    tone(MARK, GAP);
    for (const byte of frame(payload.subarray(b * 128, (b + 1) * 128))) {
      tone(SPACE, BIT);
      for (let i = 0; i < 8; i++) tone(byte & (1 << i) ? MARK : SPACE, BIT);
      tone(MARK, BIT);
    }
  }
  tone(MARK, POST);
  return track;
}

// Two matched filters on a Hann-windowed bit cell reject the much louder TV buzz.
function detector(hz) {
  const basis = (fn) =>
    Float32Array.from(
      { length: BIT },
      (_, i) => (fn((TAU * hz * i) / RATE) * (1 - Math.cos((TAU * i) / BIT))) / BIT,
    );
  const cos = basis(Math.cos),
    sin = basis(Math.sin);
  return (pcm, offset) => {
    let x = 0,
      y = 0;
    for (let i = 0; i < BIT; i++) {
      x += pcm[offset + i] * cos[i];
      y += pcm[offset + i] * sin[i];
    }
    return x * x + y * y;
  };
}
const markPower = detector(MARK),
  spacePower = detector(SPACE);

function receive(pcm, start, blocks) {
  let at = start;
  function bit() {
    const mark = markPower(pcm, at),
      space = spacePower(pcm, at);
    if (Math.max(mark, space) < 1e-6) throw Error('Cassette signal lost');
    at += BIT;
    return Number(mark > space);
  }
  const bytes = [];
  for (let block = 1; block <= blocks; block++) {
    const record = new Uint8Array(132);
    for (let j = 0; j < record.length; j++) {
      if (bit() !== 0) throw Error('Missing start bit');
      for (let k = 0; k < 8; k++) record[j] |= bit() << k;
      if (bit() !== 1) throw Error('Missing stop bit');
    }
    if (record[0] !== 0x55 || record[1] !== 0x55) throw Error('Bad sync');
    if (checksum(record) !== record[131]) throw Error('Cassette checksum error');
    if (block === blocks) {
      if (record[2] !== EOF || record.subarray(3, 131).some(Boolean)) throw Error('Bad EOF');
    } else if (record[2] === FULL) {
      bytes.push(...record.subarray(3, 131));
    } else if (record[2] === PARTIAL && block === blocks - 1 && record[130] > 0 && record[130] < 128) {
      bytes.push(...record.subarray(3, 3 + record[130]));
    } else throw Error('Bad cassette record');
    at += GAP;
  }
  return Uint8Array.from(bytes);
}

function monitor(track, first) {
  const pcm = new Float32Array(START + track.length + STOP);
  let seed = 65;
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 31 - 1;
  let beep = 0,
    motor = 0,
    hiss = 0;
  const speaker = new Float32Array(5);
  for (let i = 0; i < pcm.length; i++) {
    const t = i / RATE,
      j = i - START;
    let drive = 0;
    if (t >= 0.025 && t < 0.525) {
      // The console buzzer loop slows during display DMA on visible scanlines.
      beep += ((t * 59.92) % 1 < 192 / 262 ? 417 : 676) / RATE;
      drive = beep % 1 < 0.5 ? 0.13 : -0.13;
    }
    if (j >= 0 && j < track.length) {
      const age = j / RATE;
      const ramp = Math.min(1, age * 10, (track.length - j) / (RATE * 0.04));
      motor += (TAU * (112 + 1.4 * Math.sin(13 * age)) * ramp) / RATE;
      hiss += 0.47 * (noise() - hiss);
      // Small capstan speed variations affect both the head and the byte clock.
      const head = Math.min(
        track.length - 2,
        j + 6 * Math.sin(TAU * 3.2 * age) + 0.9 * Math.sin(TAU * 19.5 * age),
      );
      const k = Math.floor(head);
      const bleed = track[k] + (head - k) * (track[k + 1] - track[k]);
      pcm[i] = ramp * (0.014 * bleed + 0.009 * hiss + 0.006 * Math.sin(motor));
      const r = (head - first) % (RECORD + GAP);
      if (r >= 2 * BYTE && r < RECORD) {
        // POKEY timer 4 toggles 19 times, then freezes until the next start bit.
        const byte = Math.floor(r / BYTE);
        const ticks = byte * 19 + Math.floor((r % BYTE) / (BIT / 2));
        drive = ticks & 1 ? 0.15 : -0.15;
      }
    }
    // Round the square wave like the limited bandwidth of a small CRT speaker.
    for (let p = 0; p < speaker.length; p++) {
      speaker[p] += 0.215 * (drive - speaker[p]);
      drive = speaker[p];
    }
    pcm[i] += drive;
  }
  // The key bottoms out, a metal latch engages and the head carriage
  // settles. Short noise impulses excite the plastic case and return spring.
  function strike(time, level, resonance) {
    let a = 0,
      b = 0;
    for (let i = 0; i < 0.087 * RATE; i++) {
      const t = i / RATE;
      const grain = noise();
      a += 0.36 * (grain - a);
      b += 0.09 * (grain - b);
      const clack = (a - b + 0.35 * grain) * Math.exp(-171 * t);
      const thud = (b + 0.13 * Math.sin(TAU * resonance * t)) * Math.exp(-84 * t);
      const tick = 0.24 * Math.sin(TAU * resonance * 6.86 * t) * Math.exp(-540 * t);
      pcm[Math.round(time * RATE) + i] += level * (clack + thud + tick);
    }
  }
  strike(0.597, 0.115, 210);
  strike(0.63, 0.39, 173);
  strike(0.636, 0.31, 321);
  strike(0.654, 0.14, 217);
  strike(0.769, 0.12, 320);
  strike(0.776, 0.11, 290);
  const release = (START + track.length) / RATE;
  strike(release, 0.23, 177);
  strike(release + 0.012, 0.14, 316);
  strike(release + 0.047, 0.1, 202);
  return pcm;
}

export function createTape(payload, { fullLeader = false } = {}) {
  if (!(payload instanceof Uint8Array)) throw TypeError('Expected cassette bytes');
  const blocks = Math.ceil(payload.length / 128) + 1;
  const leader = RATE * (fullLeader ? 20 : 1.25);
  const track = recordTrack(payload, blocks, leader);
  const first = leader + GAP;
  const pcm = monitor(track, first);
  return {
    sampleRate: RATE,
    duration: pcm.length / RATE,
    pcm,
    track,
    blocks,
    decode: () => receive(pcm, START + first, blocks),
    progress(seconds) {
      const sample = Math.round(seconds * RATE);
      const elapsed = sample - START - first;
      if (sample < START) return { phase: 'start', block: 0 };
      if (elapsed < 0) return { phase: 'leader', block: 0 };
      if (sample >= pcm.length) return { phase: 'done', block: blocks };
      if (sample >= START + track.length - POST) return { phase: 'stop', block: blocks };
      const block = Math.floor(elapsed / (RECORD + GAP)) + 1;
      const phase = elapsed % (RECORD + GAP) < RECORD ? 'data' : 'gap';
      return { phase, block };
    },
  };
}

export function encodeWav({ pcm, sampleRate }) {
  const bytes = new Uint8Array(44 + pcm.length * 2);
  const data = new DataView(bytes.buffer);
  const tag = (i, label) => bytes.set(new TextEncoder().encode(label), i);
  tag(0, 'RIFF');
  data.setUint32(4, bytes.length - 8, true);
  tag(8, 'WAVEfmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, sampleRate, true);
  data.setUint32(28, sampleRate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, 'data');
  data.setUint32(40, bytes.length - 44, true);
  for (let i = 0; i < pcm.length; i++) data.setInt16(44 + 2 * i, Math.round(pcm[i] * 32767), true);
  return bytes;
}
