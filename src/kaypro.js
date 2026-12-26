// Kaypro 10. The May 1983 guide puts MBASIC in drive A's user area 7.
// Startup timing is compressed. The Winchester lamp indicates ready, not seeks.
const rate = 48000;
const duration = 6;
const ready = 1.48;
const cpm = 2.22;
const first = 2.46;
const second = 3.78;
const bannerAt = 5.52;
const okAt = 5.9;
const commands = [
  { prompt: 'A0>', text: 'USER 7', keys: [2.77, 2.91, 3.05, 3.17, 3.29, 3.44, 3.64] },
  { prompt: 'A7>', text: 'MBASIC', keys: [3.98, 4.12, 4.25, 4.38, 4.52, 4.66, 4.84] },
];
const seeks = [
  [ready, 17],
  [1.73, 4],
  [1.94, 8],
  [2.11, 3],
  [4.91, 3],
  [5.06, 14],
  [5.31, 6],
  [5.43, 2],
];
const signOn = 'KAYPRO 10 CP/M Version 2.2G';
const banner = [
  'BASIC-80 Rev. 5.21',
  '[CP/M Version]',
  'Copyright 1977-1981 (C) by Microsoft',
  'Created: 28-Jul-81',
  '31744 Bytes free',
  'Ok',
];

function progress(t) {
  const state = (phase, label) => ({ phase, label, active: t >= ready, drive: 'HDD' });
  if (t >= duration) return state('done', 'BASIC ready');
  if (t >= commands[1].keys.at(-1)) return state('load', 'Starting BASIC-80');
  if (t >= second) return state('command', 'Typing MBASIC');
  if (t >= first) return state('user', 'Selecting user 7');
  if (t >= ready) return state('boot', 'Starting CP/M');
  return state('spin', 'Hard disk spin-up');
}

// Original mono synthesis. Motor harmonics sweep up with the shaft. The
// cooling fan spins independently, with a little pitch movement under load.
function powerOn() {
  const pcm = new Float32Array(rate * duration);
  const rad = (2 * Math.PI) / rate;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  let seed = 198310;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  };
  let rotor = 0,
    fan = 0,
    air = 0,
    bearing = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate;
    const spin = 1 - (1 - clamp((t - 0.065) / (ready - 0.065))) ** 1.65;
    const speed = 1 - (1 - clamp((t - 0.035) / 0.65)) ** 2;
    rotor += rad * 60 * spin;
    fan += rad * (43.8 + 0.22 * Math.sin(4.6 * t)) * speed;
    const n = random();
    air += 0.064 * (n - air);
    bearing += 0.52 * (n - bearing);
    const hum = 0.013 * Math.sin(2 * rotor) + 0.009 * Math.sin(5 * rotor);
    const whine = 0.009 * Math.sin(12 * rotor) + 0.003 * Math.sin(23 * rotor);
    const rush = 0.043 * air + 0.008 * Math.sin(2 * fan) + 0.003 * Math.sin(7 * fan);
    pcm[i] =
      clamp((duration - 0.04 - t) / 0.48) *
      (spin * (hum + whine * (2 - spin) + 0.009 * bearing) + speed * rush);
  }

  // The steel enclosure rings below the sharper plastic and metal impacts.
  function hit(at, hz, volume, decay) {
    const start = Math.round(at * rate);
    let knock = 0;
    for (let j = 0; j < rate * 0.085; j++) {
      const t = j / rate;
      const n = random();
      knock += 0.28 * (n - knock);
      const ring = Math.sin(rad * j * hz) + 0.48 * Math.sin(rad * j * hz * 2.51);
      const body = 0.4 * Math.sin(rad * j * 187) + 1.6 * knock;
      const tail = Math.exp(-t * decay);
      pcm[start + j] += volume * tail * (body + (0.32 * n + 0.58 * ring) * tail);
    }
  }
  hit(0.018, 411, 0.14, 96);
  hit(0.041, 775, 0.076, 136);
  for (const [at, steps] of seeks) {
    hit(at, 486, 0.07, 103);
    for (let i = 0; i < steps; i++) {
      hit(at + 0.005 + i * 0.0065, 930 + random() * 50, 0.079, 288);
    }
    hit(at + steps * 0.0065 + 0.01, 335, 0.066, 127);
  }
  for (const { keys } of commands) {
    for (const at of keys) {
      const enter = at === keys.at(-1);
      hit(at, enter ? 398 : 662 + 100 * random(), enter ? 0.149 : 0.111, 119);
      hit(at + 0.065, 1410 + 140 * random(), 0.061, 172);
    }
  }
  return pcm;
}

export function createKaypro() {
  return { pcm: powerOn(), sampleRate: rate, duration, progress };
}

// Original compact bitmap alphabet. Each pair of hex digits is one row.
// The bottom two rows are reserved for lower-case descenders and punctuation.
const glyphs = {
  ' ': '',
  '!': '04040404040004',
  '"': '0a0a0a',
  '#': '0a0a1f0a1f0a0a',
  $: '040f141f051e04',
  '%': '18190204081303',
  '&': '0c12140815120d',
  "'": '040408',
  '(': '02040808080402',
  ')': '08040202020408',
  '*': '00040e1f0e04',
  '+': '0004041f0404',
  ',': '000000000006060408',
  '-': '0000001f',
  '.': '00000000000606',
  '/': '01010204081010',
  0: '0e11131519110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1e01010e01011e',
  4: '02060a121f0202',
  5: '1f10101e01011e',
  6: '0e10101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01010e',
  ':': '00060600000606',
  ';': '000606000006060408',
  '<': '01020408040201',
  '=': '00001f001f',
  '>': '10080402040810',
  '?': '0e110102040004',
  '@': '0e11171517100e',
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0f10101010100f',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0f10101711110f',
  H: '1111111f111111',
  I: '0e04040404040e',
  J: '0702020202120c',
  K: '11121418141211',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11191513111111',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '1111111515150a',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  '[': '0e08080808080e',
  '\\': '10100804020101',
  ']': '0e02020202020e',
  '^': '040a11',
  _: '000000000000001f',
  '`': '080402',
  a: '00000e010f110f',
  b: '1010161911111e',
  c: '00000e1010100e',
  d: '01010d1311110f',
  e: '00000e111f100e',
  f: '0609081c080808',
  g: '00000f1111110f010e',
  h: '10101e11111111',
  i: '04000c0404040e',
  j: '02000602020202120c',
  k: '10101214181412',
  l: '0c04040404040e',
  m: '00001a15151515',
  n: '00001619111111',
  o: '00000e1111110e',
  p: '00001e1111111e1010',
  q: '00000f1111110f0101',
  r: '00001619101010',
  s: '00000f100e011e',
  t: '08081e08080906',
  u: '0000111111130d',
  v: '00001111110a04',
  w: '0000111115150a',
  x: '0000110a040a11',
  y: '0000111111110f010e',
  z: '00001f0204081f',
  '{': '02040408040402',
  '|': '04040404040404',
  '}': '08040402040408',
  '~': '0000091600',
};

const width = 80,
  height = 25;
const ink = '#78ff93';
const phosphor = '#031209';
const commandLines = commands.map(({ prompt, text }) => prompt + text);
const initial = [signOn, '', ...commandLines, ...banner];

// Cache the glow and all glyphs in one strip. The 11 × 26 pixel cell gives
// each of the 80 × 25 text positions clearance from the curved glass edges.
let strip;
function font(ctx) {
  if (strip) return strip;
  strip = ctx.canvas.ownerDocument.createElement('canvas');
  strip.width = 16 * 95;
  strip.height = 32;
  const glyph = strip.getContext('2d');
  glyph.fillStyle = ink;
  glyph.shadowColor = '#1bff4a';
  glyph.shadowBlur = 3;
  glyph.beginPath();
  for (const [char, rows] of Object.entries(glyphs)) {
    const start = (char.charCodeAt(0) - 32) * 16;
    for (let i = 0; i < rows.length; i += 2) {
      const bits = parseInt(rows.slice(i, i + 2), 16);
      for (let x = 0; x < 5; x++) {
        if (bits & (16 >> x)) glyph.rect(start + 3 + x * 2, 3 + (i / 2) * 3, 2, 3);
      }
    }
  }
  glyph.fill();
  return strip;
}

function screen(ctx, lines, input, cursor) {
  ctx.fillStyle = phosphor;
  ctx.fillRect(0, 0, 960, 720);
  const atlas = font(ctx);
  const all = [...lines];
  if (input !== null) {
    for (let i = 0; i <= input.length; i += width) all.push(input.slice(i, i + width));
  }
  const visible = all.slice(-height);
  for (const [row, line] of visible.entries()) {
    for (let col = 0; col < line.length; col++) {
      const code = line.charCodeAt(col);
      if (code === 32) continue;
      const index = (code < 32 || code > 126 ? 63 : code) - 32;
      ctx.drawImage(atlas, index * 16, 0, 16, 32, 37 + col * 11, 32 + row * 26, 16, 32);
    }
  }
  if (cursor && input !== null) {
    ctx.fillStyle = ink;
    ctx.fillRect(40 + (input.length % width) * 11, 35 + (visible.length - 1) * 26, 10, 21);
  }
}

export function drawKaypro(ctx, t) {
  if (t < cpm) {
    ctx.fillStyle = t < 0.35 ? '#050908' : phosphor;
    ctx.fillRect(0, 0, 960, 720);
    return;
  }
  const lines = [signOn, ''];
  if (t < first) return screen(ctx, lines, null);
  for (const [i, { prompt, text, keys }] of commands.entries()) {
    const count = keys.filter((at) => t >= at).length;
    if (count < keys.length) return screen(ctx, lines, prompt + text.slice(0, count), true);
    lines.push(commandLines[i]);
    if (t < second) return screen(ctx, lines, null);
  }
  if (t < bannerAt) return screen(ctx, lines, null);
  if (t < okAt) return screen(ctx, [...lines, ...banner.slice(0, -1)], null);
  screen(ctx, initial, '', true);
}

export function createTerminal() {
  const lines = initial.slice();
  return {
    write(line) {
      for (const part of String(line).split(/\r\n?|\n/)) {
        for (let i = 0; i < Math.max(1, part.length); i += width) lines.push(part.slice(i, i + width));
      }
      if (lines.length > height) lines.splice(0, lines.length - height);
    },
    draw(ctx, buffer = '', now = 0) {
      screen(ctx, lines, buffer, now % 1000 < 625);
    },
    get lines() {
      return lines.slice();
    },
  };
}
