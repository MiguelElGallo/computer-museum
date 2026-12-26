// Early TI-99/4A with a GROM menu entry and a separate 8 KiB game ROM.
// The museum reads data at the entry point. It doesn't execute TI code.
const rate = 48000;
const duration = 5.4;
const seated = 0.9;
const reset = 1.06;
const firstKey = 3.04;
const select = 4.84;
const program = 'FIREFLY';
const clamp = (x) => Math.max(0, Math.min(1, x));

function moduleData(payload) {
  if (!(payload instanceof Uint8Array)) throw TypeError('Expected cartridge bytes');
  const rom = new Uint8Array(8192);
  if (payload.length > rom.length) throw RangeError('Cartridge ROM full');
  rom.fill(0xff);
  rom.set(payload);

  // The GROM and CPU can each map a different device at >6000. The menu
  // record at >6010 points to a museum descriptor at >6020 in GROM.
  const grom = new Uint8Array(36);
  const fields = new DataView(grom.buffer);
  grom[0] = 0xaa;
  grom[2] = 1;
  fields.setUint16(6, 0x6010);
  fields.setUint16(0x12, 0x6020);
  grom[0x14] = program.length;
  grom.set(new TextEncoder().encode(program), 0x15);
  fields.setUint16(0x20, 0x6000);
  fields.setUint16(0x22, payload.length);
  const sum = (bytes) => bytes.reduce((n, b, i) => n + (i + 1) * b, 0);
  const menuCheck = sum(grom);
  const dataCheck = sum(rom);
  function decode() {
    if (sum(grom) !== menuCheck || sum(rom) !== dataCheck) throw Error('Cartridge checksum error');
    const entry = fields.getUint16(6) - 0x6000;
    const record = fields.getUint16(entry + 2) - 0x6000;
    const offset = fields.getUint16(record) - 0x6000;
    return rom.slice(offset, offset + fields.getUint16(record + 2));
  }
  return { rom, grom, decode };
}

function progress(t) {
  const game = clamp(t / seated);
  const state = (phase, label) => ({ phase, label, game });
  if (t >= duration) return state('done', 'Loaded');
  if (t >= select) return state('run', 'Starting Firefly');
  if (t >= firstKey) return state('menu', 'Selecting 2 · Firefly');
  if (t >= reset) return state('title', 'TI title screen');
  if (t >= seated) return state('reset', 'Resetting console');
  return state('insert', 'Inserting module');
}

function startup() {
  const pcm = new Float32Array(Math.round(rate * duration));
  let seed = 0x994a;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  }

  // Plastic rails brush the cartridge until the edge connector seats.
  let friction = 0;
  for (let i = 0; i < seated * rate; i++) {
    const t = i / rate;
    const n = noise();
    friction += 0.14 * (n - friction);
    const pressure = Math.sin((Math.PI * t) / seated) * (0.6 + 0.4 * Math.sin(24 * t));
    pcm[i] = pressure * (0.068 * friction + 0.008 * n);
  }
  function impact(at, hz, level, damp) {
    const start = Math.round(at * rate);
    let wood = 0;
    for (let i = 0; i < rate * 0.13; i++) {
      const t = i / rate;
      const n = noise();
      wood += 0.23 * (n - wood);
      const phase = 2 * Math.PI * hz * t;
      const thud = Math.sin(phase) + 0.37 * Math.sin(phase * 2.67);
      const click = (n + 0.6 * Math.sin(phase * 4.25)) * Math.exp(-2 * damp * t);
      pcm[start + i] += level * (thud + wood + click) * Math.exp(-damp * t);
    }
  }
  impact(0.028, 426, 0.08, 116);
  impact(0.17, 1270, 0.039, 169);
  impact(0.79, 651, 0.048, 110);
  impact(0.868, 334, 0.107, 96);
  impact(seated, 192, 0.138, 64);
  for (const t of [firstKey, select]) {
    impact(t - 0.012, 680, 0.056, 126);
    impact(t, 318, 0.076, 89);
    impact(t + 0.104, 921, 0.046, 127);
  }

  // TMS9919, NTSC clock / 32, tone divider >050 for ten video ticks.
  // Limit the upper odd harmonics to suggest the small TV loudspeaker.
  const hz = 3579545 / (32 * 80);
  const length = (rate * 10) / 60;
  for (const at of [reset, firstKey + 0.017]) {
    const start = Math.round(rate * at);
    for (let i = 0; i < length; i++) {
      const a = (2 * Math.PI * hz * i) / rate;
      const edge = clamp(i / 60) * clamp((length - i) / 96);
      pcm[start + i] += edge * (0.128 * Math.sin(a) + 0.025 * Math.sin(3 * a) + 0.008 * Math.sin(5 * a));
    }
  }
  return pcm;
}

export function createCartridge(payload) {
  return { ...moduleData(payload), pcm: startup(), sampleRate: rate, duration, progress };
}

// Original five-pixel letterforms on the console's 32 × 24 character grid.
const glyphs = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 19, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
  '-': [0, 0, 0, 31],
  ' ': [],
};

const ink = '#000000';
const sky = '#42ebf5';
const bars = [
  '#21c842',
  '#5edc78',
  '#5455ed',
  '#7d76fc',
  '#d4524d',
  sky,
  '#fc5554',
  '#ff7978',
  '#d4c154',
  '#e6ce80',
  '#21b03b',
  '#c95bba',
  '#cccccc',
  '#ffffff',
];

// A hand-drawn Texas silhouette with the initials cut into the pixels.
const outline = [
  '     ####         ',
  '     ####         ',
  '     ####         ',
  '     ######       ',
  '     #########    ',
  '     ############ ',
  '     ##  ###  ### ',
  '     ##  ######## ',
  '#####     ##  ### ',
  ' ######  ###  ####',
  '  #####  ###  ####',
  '   ####  ###  ### ',
  '   ####  ###  ### ',
  '    ####  ##  ##  ',
  '     # #######    ',
  '        ####      ',
  '         ###      ',
  '          ###     ',
];

export function drawCartridge(ctx, elapsed) {
  // Scale from 256 × 192 onto the 960 × 720 phosphor. Snap both edges
  // rather than rounding each rectangle's width, which would leave seams.
  const pixel = (n) => Math.round(n * 3.75);
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(pixel(x), pixel(y), pixel(x + w) - pixel(x), pixel(y + h) - pixel(y));
  }
  function text(value, row, col = (32 - value.length) / 2, color = ink) {
    for (const [j, ch] of [...value].entries()) {
      glyphs[ch].forEach((bits, y) => {
        for (let x = 0; x < 5; x++)
          if (bits & (16 >> x)) rect((col + j) * 8 + x + 1, row * 8 + y, 1, 1, color);
      });
    }
  }
  rect(0, 0, 256, 192, sky);
  if ((elapsed >= seated && elapsed < 1.2) || elapsed >= 5.23) {
    rect(0, 0, 256, 192, ink);
    return;
  }
  if (elapsed < 3.23) {
    for (const [i, color] of bars.entries()) {
      rect(16 + i * 16, 8, 16, 16, color);
      rect(16 + i * 16, 168, 16, 16, color);
    }
    for (const [j, line] of outline.entries())
      for (let i = 0; i < line.length; i++)
        if (line[i] === '#') rect(110 + i * 2, 33 + j * 2, 2, 2, ink);
    text('TEXAS INSTRUMENTS', 10);
    text('HOME COMPUTER', 12);
    text('READY-PRESS ANY KEY TO BEGIN', 16);
    text('1981 TEXAS INSTRUMENTS', 19);
    return;
  }
  text('TEXAS INSTRUMENTS', 3);
  text('HOME COMPUTER', 5);
  text('PRESS', 9, 4);
  text('1 FOR TI BASIC', 11, 6);
  if (elapsed >= select) rect(5 * 8, 13 * 8 - 2, 15 * 8, 11, ink);
  text('2 FOR ' + program, 13, 6, elapsed >= select ? sky : ink);
}
