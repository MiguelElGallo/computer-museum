// A compressed System 6 startup. Each SCSI read starts a burst of head
// movements and holds the activity lamp through the transfer.
const sampleRate = 48000;
const duration = 6.5;
const scan = 0.96;
const welcome = 2.13;
const finder = 4.04;
const select = 5.29;
const launch = 5.46;
const reads = [
  [scan, 5],
  [1.52, 2],
  [welcome, 6],
  [2.78, 4],
  [3.17, 3],
  [3.76, 5],
  [finder, 3],
  [launch, 4],
  [5.82, 6],
  [6.16, 2],
];
const ramp = (t) => Math.min(1, Math.max(0, t));

function progress(t) {
  const active = reads.some(([at, steps]) => t >= at && t < at + steps * 0.024 + 0.07);
  const state = (phase, label) => ({ phase, label, active, drive: 'HDD' });
  if (t >= duration) return state('done', 'The Long Tide');
  if (t >= launch) return state('open', 'Opening The Long Tide');
  if (t >= finder) return state('finder', 'Finder');
  if (t >= welcome) return state('system', 'System 6');
  if (t >= scan) return state('disk', 'Reading SCSI disk');
  return state('start', 'Power on');
}

function startup() {
  const pcm = new Float32Array(sampleRate * duration);
  const cycle = Math.PI * 2;
  let seed = 1987;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  }

  let spindle = 0,
    fan = 0,
    air = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sampleRate;
    const spin = 1 - (1 - ramp(t / scan)) ** 2;
    spindle += (cycle * 60 * spin) / sampleRate;
    fan += (cycle * 38 * ramp(t / 0.48)) / sampleRate;
    air += (noise() - air) * 0.064;
    const motor = 0.013 * Math.sin(spindle * 2) + 0.007 * Math.sin(spindle * 9);
    const blower = 0.046 * air + 0.005 * Math.sin(fan * 5);
    pcm[i] = (motor * spin + blower * ramp(t / 0.48)) * ramp((duration - t - 0.05) / 0.3);
  }

  // A single, softly quantized electronic "bong" with a short bright
  // attack. Synthesized from scratch, with no samples from a Macintosh ROM.
  const toneStart = Math.round(0.072 * sampleRate);
  for (let i = 0; i < 0.9 * sampleRate; i++) {
    const t = i / sampleRate;
    const phase = cycle * 406 * t;
    const envelope = ramp(t / 0.005) * Math.exp(-3.3 * t) * ramp((0.9 - t) / 0.21);
    const edge = (0.32 * Math.sin(2 * phase) + 0.18 * Math.sin(3 * phase)) * Math.exp(-7 * t);
    pcm[toneStart + i] += Math.round((Math.sin(phase) + edge) * envelope * 92) / 320;
  }

  function tick(at, hz, gain) {
    const start = Math.round(at * sampleRate);
    for (let i = 0; i < 0.04 * sampleRate; i++) {
      const t = i / sampleRate;
      const ring = cycle * hz * t;
      const fall = Math.exp(-160 * t);
      pcm[start + i] += gain * fall * (Math.sin(ring) + fall * (noise() + 0.45 * Math.sin(ring * 3.2)));
    }
  }
  tick(0.004, 310, 0.18);
  tick(0.024, 660, 0.12);
  for (const [at, steps] of reads) {
    for (let n = 0; n < steps; n++) {
      const time = at + n * 0.024;
      tick(time, 510 + noise() * 48, 0.084);
      tick(time + 0.009, 305 + noise() * 30, 0.047);
    }
  }
  for (const time of [select, launch]) {
    tick(time, 1160, 0.085);
    tick(time + 0.06, 1350, 0.051);
  }
  return pcm;
}

export function createSE() {
  return { pcm: startup(), sampleRate, duration, progress };
}

const computer = [
  '  ############  ',
  ' #............# ',
  ' #.##########.# ',
  ' #.#........#.# ',
  ' #.#..#..#..#.# ',
  ' #.#..#..#..#.# ',
  ' #.#........#.# ',
  ' #.#.#....#.#.# ',
  ' #.#..####..#.# ',
  ' #.#........#.# ',
  ' #.##########.# ',
  ' #............# ',
  ' #.#....#####.# ',
  ' #............# ',
  '  ############  ',
  '   ##########   ',
];

const story = [
  ' ###########    ',
  ' #.........##   ',
  ' #.........#.#  ',
  ' #.........#### ',
  ' #.....#......# ',
  ' #....###.....# ',
  ' #...#####....# ',
  ' #.#..#.#..#..# ',
  ' #...#####....# ',
  ' #....#.#.....# ',
  ' #....###.....# ',
  ' #...#...#....# ',
  ' #.##########.# ',
  ' #..##..##....# ',
  ' #............# ',
  ' ############## ',
];

const pointer = [
  '.',
  '..',
  '.#.',
  '.##.',
  '.###.',
  '.####.',
  '.#####.',
  '.######.',
  '.#######.',
  '.########.',
  '.#####.....',
  '.##..##.',
  '.#. .##.',
  '..   .##.',
  '     .##.',
  '      ..',
];

const black = '#000';
const white = '#fff';
const patterns = new WeakMap();

// The grey desktop is a repeat of two lit and two dark pixels. Cache the
// tile instead of issuing 87,552 single-pixel draws on every animation frame.
function desktop(ctx) {
  if (!ctx.createPattern || typeof document === 'undefined') {
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, 512, 342);
    ctx.fillStyle = black;
    for (let y = 0; y < 342; y++) for (let x = y % 2; x < 512; x += 2) ctx.fillRect(x, y, 1, 1);
    return;
  }
  if (!patterns.has(ctx)) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 2;
    const pixels = tile.getContext('2d');
    pixels.fillStyle = white;
    pixels.fillRect(0, 0, 2, 2);
    pixels.fillStyle = black;
    pixels.fillRect(0, 0, 1, 1);
    pixels.fillRect(1, 1, 1, 1);
    patterns.set(ctx, ctx.createPattern(tile, 'repeat'));
  }
  ctx.fillStyle = patterns.get(ctx);
  ctx.fillRect(0, 0, 512, 342);
}

function sprite(ctx, rows, x, y, scale = 2, inverse = false) {
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === ' ') continue;
      ctx.fillStyle = (row[j] === '#') !== inverse ? black : white;
      ctx.fillRect(x + j * scale, y + i * scale, scale, scale);
    }
  });
}

// The menu and captions use proportional pixel lettering, independent of host fonts.
const alphabet = {
  1: [2, 6, 2, 2, 2, 2, 7],
  2: [14, 17, 1, 2, 4, 8, 31],
  4: [2, 6, 10, 18, 31, 2, 2],
  6: [14, 16, 16, 30, 17, 17, 14],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [7, 2, 2, 2, 2, 2, 7],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [65, 99, 85, 73, 65, 65, 65],
  N: [17, 25, 21, 21, 21, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [65, 65, 65, 73, 73, 85, 34],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 7, 8, 8, 8, 7],
  d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 15],
  f: [3, 4, 14, 4, 4, 4, 4],
  g: [0, 0, 15, 17, 17, 15, 1, 14],
  h: [16, 16, 30, 17, 17, 17, 17],
  i: [1, 0, 1, 1, 1, 1, 1],
  j: [1, 0, 1, 1, 1, 1, 1, 6],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [1, 1, 1, 1, 1, 1, 1],
  m: [0, 0, 118, 73, 73, 73, 73],
  n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 0, 30, 17, 17, 30, 16, 16],
  q: [0, 0, 15, 17, 17, 15, 1, 1],
  r: [0, 0, 11, 12, 8, 8, 8],
  s: [0, 0, 15, 16, 14, 1, 30],
  t: [0, 4, 14, 4, 4, 4, 3],
  u: [0, 0, 17, 17, 17, 17, 15],
  v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 65, 73, 73, 85, 34],
  x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 17, 15, 1, 14],
  z: [0, 0, 31, 2, 4, 8, 31],
  '.': [0, 0, 0, 0, 0, 0, 1],
};

function text(ctx, phrase, x, y, scale = 1, inverse = false, menu = false) {
  const widths = Array.from(phrase, (letter) =>
    alphabet[letter] ? Math.max(...alphabet[letter]).toString(2).length + (menu ? 2 : 1) : 4,
  );
  if (!menu) x -= Math.floor(((widths.reduce((sum, w) => sum + w, 0) - 1) * scale) / 2);
  ctx.fillStyle = inverse ? white : black;
  for (let i = 0; i < phrase.length; i++) {
    const width = widths[i] - (menu ? 2 : 1);
    alphabet[phrase[i]]?.forEach((bits, row) => {
      for (let j = 0; j < width; j++) {
        if (bits & (1 << (width - 1 - j)))
          ctx.fillRect(x + j * scale, y + row * scale, menu ? 2 : scale, scale);
      }
    });
    x += widths[i] * scale;
  }
}

export function drawSEMenu(ctx, titles = 'File    Edit    View    Special') {
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, 512, 19);
  ctx.fillStyle = black;
  ctx.fillRect(0, 19, 512, 1);
  sprite(
    ctx,
    [
      '      ##',
      '     ##',
      ' ### ### ',
      '#########',
      '########',
      '#######',
      '#######',
      '########',
      '#########',
      ' #######',
      '  ## ##',
    ],
    14,
    4,
    1,
  );
  text(ctx, titles, 42, 6, 1, false, true);
}

export function drawSE(ctx, t) {
  function box(x, y, w, h, color = black) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function frame(x, y, w, h) {
    box(x, y, w, h);
    box(x + 1, y + 1, w - 2, h - 2, white);
  }
  if (t < 0.58) return box(0, 0, 512, 342);
  if (t < scan) return box(0, 0, 512, 342, white);
  desktop(ctx);
  if (t < welcome) return sprite(ctx, computer, 240, 136);
  if (t < finder) {
    box(102, 132, 312, 78);
    frame(100, 130, 312, 78);
    box(104, 134, 304, 70);
    box(106, 136, 300, 66, white);
    sprite(ctx, computer, 124, 153);
    text(ctx, 'Welcome to Macintosh.', 280, 162, 2);
    return;
  }

  // Finder menu, hard disk and wastebasket.
  drawSEMenu(ctx);
  frame(452, 40, 32, 19);
  frame(452, 53, 32, 8);
  box(456, 56, 4, 2);
  box(461, 47, 14, 2);
  box(427, 65, 82, 13, white);
  text(ctx, 'Macintosh HD', 468, 68);
  frame(457, 288, 22, 24);
  for (let x = 460; x < 478; x += 4) box(x, 291, 1, 18);
  frame(463, 281, 10, 5);
  frame(455, 284, 26, 5);
  box(449, 316, 38, 13, white);
  text(ctx, 'Trash', 468, 319);

  // The disk window: striped title bar, close box, status strip, scroll bars.
  box(30, 59, 374, 178);
  frame(28, 57, 374, 178);
  for (let y = 61; y <= 71; y += 2) box(32, y, 366, 1);
  box(37, 60, 16, 13, white);
  frame(39, 61, 12, 11);
  box(170, 60, 90, 13, white);
  text(ctx, 'Macintosh HD', 215, 63);
  box(29, 75, 372, 1);
  text(ctx, '2 items', 73, 82);
  text(ctx, '4 MB in disk', 211, 82);
  text(ctx, '16 MB available', 333, 82);
  box(29, 94, 372, 1);
  box(29, 96, 372, 1);
  box(385, 97, 1, 137);
  box(29, 218, 372, 1);
  box(385, 112, 16, 1);
  box(385, 202, 16, 1);
  box(44, 219, 1, 15);
  box(369, 219, 1, 15);
  for (let i = 0; i < 5; i++) {
    box(393 - i, 102 + i, 1 + i * 2, 1);
    box(393 - i, 213 - i, 1 + i * 2, 1);
    box(34 + i, 226 - i, 1, 1 + i * 2);
    box(380 - i, 226 - i, 1, 1 + i * 2);
  }
  frame(389, 222, 8, 8);
  frame(391, 224, 8, 8);
  frame(90, 124, 16, 8);
  frame(90, 128, 34, 24);
  sprite(ctx, computer, 99, 132, 1);
  text(ctx, 'System Folder', 107, 160);
  const selected = t >= select;
  sprite(ctx, story, 242, 120, 2, selected);
  if (selected) box(210, 157, 96, 13);
  text(ctx, 'The Long Tide', 258, 160, 1, selected);

  // A double-click followed by the classic expanding window outlines.
  if (t < launch + 0.12) {
    const move = ramp((t - finder - 0.22) / 0.91);
    const left = Math.round(111 * (1 - move) ** 2);
    sprite(ctx, pointer, 258 + left, 136 + Math.round(left * 0.86), 1);
  } else {
    for (let trail = 0; trail < 3; trail++) {
      const z = ramp((t - launch - 0.12 - 0.06 * trail) / 0.79);
      const x = 242 - Math.round(235 * z);
      const y = 120 - Math.round(96 * z);
      const w = 32 + Math.round(466 * z);
      const h = 32 + Math.round(278 * z);
      box(x, y, w, 1);
      box(x, y + h - 1, w, 1);
      box(x, y, 1, h);
      box(x + w - 1, y, 1, h);
    }
  }
}
