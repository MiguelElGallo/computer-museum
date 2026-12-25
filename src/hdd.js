import { glyphs as alphabet } from './volt.js';

// The 40 MB class disk uses a sparse map. Store only the game directory and
// the sectors containing Volt. DOS startup and POST are simulated.
const RATE = 48000;
const END = 7.8;
const SECTOR_SIZE = 512;
const DIRECTORY = 17;
const sectorsPerCylinder = 6 * 17;
const extents = [96, 142, 128].map((cylinder) => cylinder * sectorsPerCylinder);
const command = 'VOLT';
const keys = [5.01, 5.19, 5.36, 5.52, 5.77]; // V, O, L, T, Return
const post = 2.6;
const boot = 2.97;
const prompt = 4.55;
const read = [5.95, 6.32, 6.6];
const run = 7.12;
const clamp = (x) => Math.min(1, Math.max(0, x));

// Each entry describes a burst of head movement and the following transfer.
// The same events drive the sound, the front panel light and the progress bar.
const access = [
  [1.01, 0.26, 11],
  [1.34, 0.12, 4],
  [2.12, 0.21, 7],
  [boot, 0.28, 8],
  [3.33, 0.13, 3],
  [3.52, 0.32, 11],
  [3.94, 0.09, 2],
  [4.1, 0.23, 6],
  [keys.at(-1) + 0.04, 0.12, 3],
  [read[0], 0.24, 12],
  [read[1], 0.2, 8],
  [read[2], 0.16, 5],
];

function hardDisk(payload) {
  if (!(payload instanceof Uint8Array)) throw TypeError('Expected hard disk bytes');
  if (payload.length > SECTOR_SIZE * extents.length) throw RangeError('File too large');
  const sectors = new Map();
  const catalog = new Uint8Array(SECTOR_SIZE);
  const fields = new DataView(catalog.buffer);
  catalog.set(new TextEncoder().encode('GAMES\\VOLT'));
  fields.setUint16(12, payload.length, true);
  const stride = Math.ceil(payload.length / extents.length);
  for (const [i, address] of extents.entries()) {
    fields.setUint32(16 + i * 4, address, true);
    const sector = new Uint8Array(SECTOR_SIZE);
    sector.set(payload.subarray(i * stride, (i + 1) * stride));
    sectors.set(address, sector);
  }
  sectors.set(DIRECTORY, catalog);

  // The drive's integrity checks live outside the 512 user bytes.
  function checksum(bytes) {
    return bytes.reduce((sum, byte, i) => sum + byte * (i + 1), 0);
  }
  const checks = new Map();
  for (const [index, bytes] of sectors) checks.set(index, checksum(bytes));
  function checked(index) {
    const bytes = sectors.get(index);
    if (bytes?.length !== SECTOR_SIZE || checksum(bytes) !== checks.get(index))
      throw Error('Hard disk sector checksum error');
    return bytes;
  }
  function decode() {
    const bytes = checked(DIRECTORY);
    const dir = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const result = new Uint8Array(dir.getUint16(12, true));
    const size = Math.ceil(result.length / extents.length);
    for (let i = 0; i < extents.length; i++) {
      const bytes = checked(dir.getUint32(16 + i * 4, true));
      const offset = i * size;
      if (offset < result.length)
        result.set(bytes.subarray(0, Math.min(size, result.length - offset)), offset);
    }
    return result;
  }
  return { sectors, decode };
}

function progress(t) {
  const block = read.filter((time) => t >= time).length;
  const active = access.some(([time, length]) => t >= time && t < time + length);
  const fraction = clamp((t - read[0]) / (run - read[0]));
  const show = (phase, label) => ({ phase, label, active, block, fraction, drive: 'HDD' });
  if (t >= END) return show('done', 'Loaded');
  if (t >= run) return show('run', 'Starting Volt');
  if (block) return show('data', 'HDD Reading ' + block + ' / ' + extents.length);
  if (t >= keys.at(-1)) return show('seek', 'HDD Seeking');
  if (t >= prompt) return show('command', 'Typing VOLT');
  if (t >= boot) return show('boot', 'Starting DOS');
  if (t >= post) return show('post', 'Memory OK');
  if (t >= 1.5) return show('post', 'Checking memory');
  return show('spin', 'HDD Spin-up');
}

function mechanics(seed) {
  const pcm = new Float32Array(RATE * END);
  const angle = (2 * Math.PI) / RATE;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 31 - 1;
  }
  // Fade the room noise under the game, without making the drive spin down.
  let shaft = 0,
    fan = 0,
    air = 0,
    bearing = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / RATE;
    const speed = 1 - (1 - clamp((t - 0.08) / 2.32)) ** 2;
    const airflow = clamp((t - 0.06) / 0.82);
    shaft += angle * 60 * speed; // 3,600 rpm
    fan += angle * 46 * airflow;
    const n = noise();
    air += (n - air) * 0.081;
    bearing += (n - bearing) * 0.43;
    const hum = 0.013 * Math.sin(shaft * 2) + 0.011 * Math.sin(shaft * 6);
    const whine = 0.006 * Math.sin(shaft * 12) + 0.0028 * Math.sin(shaft * 24);
    const rush = 0.04 * air + 0.004 * Math.sin(fan * 7) + 0.006 * Math.sin(fan * 2);
    pcm[i] =
      clamp((END - 0.05 - t) / 0.7) *
      (airflow * rush + speed * (hum + whine * (1 + 2 * (1 - speed)) + 0.011 * bearing));
  }

  // Mechanical impulses ring in the case at two pitches. The keyboard's
  // separate key-up transient is brighter than each key bottoming out.
  function knock(time, hz, level, decay) {
    const at = Math.round(time * RATE);
    let rattle = 0;
    for (let i = 0; i < RATE * 0.085; i++) {
      const t = i / RATE;
      const a = i * angle * hz;
      const n = noise();
      rattle += (n - rattle) * 0.33;
      const metal = 0.6 * Math.sin(a) + 0.35 * Math.sin(a * 2.82);
      const body = 0.59 * Math.sin(a * 0.47) + 1.45 * rattle;
      pcm[at + i] +=
        level * ((metal + 0.33 * n) * Math.exp(-2.2 * decay * t) + body * Math.exp(-decay * t));
    }
  }
  knock(0.018, 294, 0.15, 73);
  knock(0.052, 1210, 0.091, 127);
  for (const [time, , steps] of access) {
    knock(time, 413, 0.068, 122);
    for (let i = 0; i < steps; i++) {
      const delay = 0.0058 * i + 0.0004 * noise();
      knock(time + 0.003 + delay, 863 + 68 * noise(), 0.078 + 0.013 * noise(), 297);
    }
    knock(time + 0.0058 * steps + 0.009, 646, 0.074, 136);
  }
  for (const [i, time] of keys.entries()) {
    const enter = i === command.length;
    knock(time, enter ? 365 : 584 + 64 * noise(), enter ? 0.137 : 0.095, 120);
    knock(time + 0.063, 1350 + 80 * noise(), 0.046, 143);
  }
  // A single short PC speaker POST tone. Keep the lower odd harmonics of
  // the square wave, as heard through a small speaker behind the fascia.
  const hz = 1193182 / 1331;
  for (let i = 0; i < RATE * 0.15; i++) {
    const a = i * angle * hz;
    const gate = clamp(i / 96) * clamp((RATE * 0.15 - i) / 240);
    pcm[post * RATE + i] +=
      gate * (0.105 * Math.sin(a) + 0.027 * Math.sin(3 * a) + 0.011 * Math.sin(5 * a));
  }
  return pcm;
}

export function createHdd(payload, { seed = 1230 } = {}) {
  return {
    ...hardDisk(payload),
    sampleRate: RATE,
    duration: END,
    blocks: extents.length,
    pcm: mechanics(seed),
    progress,
  };
}

// Hand-drawn text and a striped attract screen for the exhibit. Use integer
// rectangles throughout so it stays sharp on the scaled, angled CRT.
const glyphs = {
  ...alphabet,
  ' ': [],
  ':': [0, 4, 4, 0, 4, 4],
  '-': [0, 0, 0, 31],
  '.': [0, 0, 0, 0, 0, 4, 4],
  '>': [16, 8, 4, 2, 4, 8, 16],
  '\\': [16, 16, 8, 4, 2, 1, 1],
};

const white = '#ffffff',
  silver = '#aaaaaa',
  cyan = '#55ffff';
function line(ctx, x, y, value, color = silver, scale = 3) {
  ctx.fillStyle = color;
  for (const ch of value) {
    for (const [row, bits] of glyphs[ch].entries()) {
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col))
          ctx.fillRect(x + col * scale, y + row * (scale + 1), scale + 1, scale + 1);
      }
    }
    x += scale * 7;
  }
}

function title(ctx, cursor) {
  // Nine horizontal bands of a slanted, two-tone block monogram.
  const bands = [
    [0, 6, 8, 16, 17, 19, 23, 25],
    [0, 7, 8, 16, 17, 19, 22, 25],
    [0, 2, 5, 7, 11, 13, 17, 19, 21, 24],
    [0, 2, 5, 7, 11, 13, 17, 19, 20, 23],
    [0, 2, 5, 7, 11, 13, 17, 22],
    [0, 2, 5, 7, 11, 13, 17, 19, 20, 23],
    [0, 2, 5, 7, 11, 13, 17, 19, 21, 24],
    [0, 7, 11, 13, 17, 19, 22, 25],
    [0, 6, 11, 13, 17, 19, 23, 25],
  ];
  for (const [row, bandsAtY] of bands.entries()) {
    ctx.fillStyle = row < 4 ? white : cyan;
    for (let i = 0; i < bandsAtY.length; i += 2) {
      ctx.fillRect(
        250 - row * 5 + bandsAtY[i] * 20,
        169 + row * 18,
        (bandsAtY[i + 1] - bandsAtY[i]) * 20,
        15,
      );
    }
  }
  ctx.fillStyle = '#aa5500';
  ctx.fillRect(231, 347, 498, 6);
  ctx.fillStyle = '#ffff55';
  ctx.fillRect(231, 344, 498, 3);
  line(ctx, 326, 395, 'TECH-1230', white, 5);
  line(ctx, 262, 478, '80286   12 MHZ   1 MB', silver);
  if (cursor) {
    ctx.fillStyle = white;
    ctx.fillRect(66, 607, 19, 5);
  }
}

export function drawHdd(ctx, elapsed) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 960, 720);
  if (elapsed < 0) return title(ctx, elapsed === -1);
  if (elapsed < 0.38) return;
  const print = (row, value, color) => line(ctx, 72, 84 + 38 * row, value, color);
  print(0, 'DTK TECH-1230', white);
  print(1, '80286  12 MHZ');
  const memory = 16 * Math.floor(64 * clamp((elapsed - 0.62) / (post - 0.62)));
  print(3, 'MEMORY TEST   ' + String(memory).padStart(4) + ' KB' + (elapsed >= post ? '  OK' : ''));
  if (elapsed >= post) print(4, 'FIXED DISK 0    40 MB  OK');
  if (elapsed >= boot) print(6, 'BOOTING FROM C:');
  if (elapsed >= 3.42) print(7, 'STARTING DOS...');
  if (elapsed >= prompt) {
    const count = keys.filter((time) => elapsed >= time).length;
    const text = 'C:\\GAMES>' + command.slice(0, count);
    print(9, text, white);
    if (count < keys.length && (count || elapsed % 0.68 < 0.36)) {
      ctx.fillStyle = white;
      ctx.fillRect(72 + text.length * 21, 454, 19, 5);
    }
    if (elapsed >= read[0]) print(11, 'LOADING VOLT...', cyan);
  }
}
