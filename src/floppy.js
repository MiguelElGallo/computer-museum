// The exhibit uses its own small files on sector arrays. See docs/floppy.md.
const RATE = 48000;
const TAU = Math.PI * 2;
const clamp = (n) => Math.max(0, Math.min(1, n));
const C64 = {
  size: 256,
  sectors: 683,
  catalog: 358, // track 18, sector 1
  data: [336, 433, 231], // tracks 17, 22 and 12
  seek: 3.2,
  read: 4.7,
  run: 7.2,
  end: 8.4,
};
const AMIGA = {
  size: 512,
  sectors: 1760,
  catalog: 880, // cylinder 40
  data: [4 * 22, 31 * 22, 5 * 22],
  seek: 6.5,
  read: 7.6,
  run: 10.15,
  end: 10.8,
};
const system = {
  title: 'Workbench 1.3',
  colors: ['#0055aa', '#ffffff', '#080818', '#ff8800'],
  path: 'DF1:Skywake',
};

function checksum(sector) {
  let sum = 0;
  for (let i = 0; i < sector.length - 2; i++) sum = (sum + (i + 1) * sector[i]) & 65535;
  return sum;
}

function sectorAt(disk, layout, index) {
  return disk.subarray(index * layout.size, (index + 1) * layout.size);
}

// The three extents let us demonstrate a head seek between reads even for a tiny game.
function writeDisk(layout, bytes, kind) {
  if (!(bytes instanceof Uint8Array)) throw TypeError('Expected disk bytes');
  if (bytes.length > (layout.size - 2) * layout.data.length) throw RangeError('File too large');
  const disk = new Uint8Array(layout.size * layout.sectors);
  const catalog = sectorAt(disk, layout, layout.catalog);
  const directory = new DataView(catalog.buffer, catalog.byteOffset, catalog.length);
  catalog.set([0x4d, 0x55, 0x53, kind]);
  directory.setUint16(4, bytes.length);
  const stride = Math.ceil(bytes.length / layout.data.length);
  layout.data.forEach((index, i) => {
    directory.setUint16(6 + i * 2, index);
    const sector = sectorAt(disk, layout, index);
    sector.set(bytes.subarray(i * stride, (i + 1) * stride));
    new DataView(disk.buffer).setUint16(sector.byteOffset + sector.length - 2, checksum(sector));
  });
  directory.setUint16(catalog.length - 2, checksum(catalog));
  return disk;
}

function readDisk(layout, disk, kind) {
  const view = new DataView(disk.buffer, disk.byteOffset, disk.byteLength);
  function checked(index) {
    const sector = sectorAt(disk, layout, index);
    if (
      sector.length !== layout.size ||
      checksum(sector) !== view.getUint16((index + 1) * layout.size - 2)
    )
      throw Error('Disk sector checksum error');
    return sector;
  }
  const catalog = checked(layout.catalog);
  if (catalog[0] !== 0x4d || catalog[1] !== 0x55 || catalog[2] !== 0x53 || catalog[3] !== kind)
    throw Error('Wrong disk');
  const at = layout.catalog * layout.size;
  const length = view.getUint16(at + 4);
  const stride = Math.ceil(length / layout.data.length);
  if (stride > layout.size - 2) throw Error('Invalid file length');
  const result = new Uint8Array(length);
  for (let i = 0; i < layout.data.length; i++) {
    const sector = checked(view.getUint16(at + 6 + 2 * i));
    if (i * stride < length)
      result.set(sector.subarray(0, Math.min(stride, length - i * stride)), i * stride);
  }
  return result;
}

const command = 'LOAD"COAST 64",8,1';
const typeAt = (i) => 1.06 + i * 0.111 + Math.sin(i * 4) * 0.019;
const runAt = (i) => 7.52 + i * 0.122;
const osInsertion = 0.9,
  externalInsertion = 5.6;

function status(layout, t) {
  const amiga = layout === AMIGA;
  const internal = amiga && t < externalInsertion;
  const drive = amiga ? (internal ? 'DF0:' : 'DF1:') : '1541';
  const os = amiga ? clamp(t / osInsertion) : 0;
  const game = amiga ? clamp((t - externalInsertion) / 0.9) : clamp(t / 0.68);
  const fraction = clamp((t - layout.read) / (layout.run - layout.read));
  const block =
    t < layout.read ? 0 : Math.min(layout.data.length, 1 + Math.floor(fraction * layout.data.length));
  const active = internal ? t >= osInsertion && t < 5.4 : t >= layout.seek && t < layout.run;
  function show(phase, label) {
    return { phase, label, drive, os, game, active, block, fraction };
  }
  if (t >= layout.end) return show('done', 'Loaded');
  if (t >= layout.run) return show('run', amiga ? 'Starting Skywake' : 'Starting Coast 64');
  if (t >= layout.read) return show('data', drive + ' Reading ' + block + ' / ' + layout.data.length);
  if (t >= layout.seek) return show('seek', drive + ' Seeking');
  if (amiga) {
    if (!internal) return show('insert', 'DF1: Game disk');
    if (t >= osInsertion) return show('boot', 'DF0: Workbench');
    return show('insert', 'DF0: System disk');
  }
  return t < 0.9 ? show('insert', 'Inserting disk') : show('command', 'Typing LOAD');
}

function mechanics(layout, seed) {
  const pcm = new Float32Array(RATE * layout.end);
  const amiga = layout === AMIGA;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 31 - 1;
  }
  // An impulse excites the plastic case, the thinner metalwork and the desk.
  function hit(time, hz, level, decay = 125) {
    const at = Math.round(time * RATE);
    let body = 0,
      ring = 0;
    for (let i = 0; i < RATE * 0.087 && at + i < pcm.length; i++) {
      const t = i / RATE;
      const a = TAU * hz * t;
      const grain = noise();
      ring += (grain - ring) * 0.47;
      body += (ring - body) * 0.096;
      pcm[at + i] +=
        level *
        ((0.56 * Math.sin(a) + 0.46 * Math.sin(a * 0.41) + 2.4 * body) * Math.exp(-decay * t) +
          (1.7 * ring + 0.16 * grain + 0.48 * Math.sin(a * 2.67)) * Math.exp(-decay * 2.4 * t));
    }
  }
  function insert(start, pitch) {
    let low = 0;
    const at = Math.round((start + 0.08) * RATE);
    for (let i = 0; i < 0.6 * RATE; i++) {
      const pos = i / (0.6 * RATE);
      const n = noise();
      low += (n - low) * 0.3;
      pcm[at + i] += (low + n * 0.08) * 0.026 * Math.sin(Math.PI * pos) ** 2;
    }
    hit(start + 0.14, 910 * pitch, 0.03);
    hit(start + 0.66, 540 * pitch, 0.077);
    hit(start + 0.801, 1640 * pitch, 0.056);
    hit(start + 0.86, 364 * pitch, 0.178, 80);
    hit(start + 0.878, 916 * pitch, 0.066);
  }
  function spindle(on, off, pitch) {
    let angle = 0,
      low = 0;
    const end = Math.min(pcm.length, Math.round(RATE * (off + 0.49)));
    for (let i = Math.round(RATE * on); i < end; i++) {
      const t = i / RATE;
      const speed = clamp((t - on) / 0.38) * clamp(1 - (t - off) / 0.49);
      angle += ((TAU * 5) / RATE) * speed * (1 + 0.0025 * Math.sin(t * 27));
      low += (noise() - low) * 0.09;
      const rotor =
        0.022 * Math.sin(angle * pitch) +
        0.008 * Math.sin(angle * pitch * 2) +
        0.004 * Math.sin(angle * 79) +
        0.054 * low;
      pcm[i] += speed * rotor * (1 + 0.16 * Math.cos(angle));
    }
  }
  function seek(time, tracks, pitch) {
    const steps = amiga ? tracks : 2 * tracks;
    const period = amiga ? 0.0037 : 0.011;
    const level = amiga ? 0.065 : 0.115;
    for (let i = 0; i < steps; i++) {
      const impact = i % 4 === 0 ? 1.25 : 0.7;
      hit(time + i * period, pitch * (1 + noise() * 0.08), level * impact, amiga ? 211 : 155);
    }
    hit(time + period * steps, pitch * 0.49, 0.041);
  }
  function type(text, when) {
    for (let i = 0; i < text.length; i++) {
      const hz = 550 + (text.charCodeAt(i) % 8) * 38;
      hit(when(i), hz, 0.061 + 0.014 * noise(), 142);
      hit(when(i) + 0.056, hz * 1.78, 0.025, 176);
    }
    hit(when(text.length), 377, 0.088);
  }
  if (amiga) {
    insert(0, 1.25);
    spindle(0.9, 5.4, 33);
    // Boot reads from DF0:, then the independent external drive spins up.
    for (const [time, tracks] of [
      [1.45, 2],
      [1.73, 38],
      [2.26, 36],
      [2.72, 1],
      [3.1, 26],
      [3.61, 2],
      [4.1, 27],
      [4.68, 3],
      [5.06, 1],
    ])
      seek(time, tracks, 1110);
    insert(externalInsertion, 1.05);
    spindle(layout.seek, layout.run, 29);
    seek(7.03, 40, 945);
    seek(7.43, 36, 945);
    seek(8.35, 27, 945);
    seek(9.2, 26, 945);
  } else {
    insert(0, 0.87);
    type(command, typeAt);
    spindle(layout.seek, layout.run, 21);
    seek(3.76, 11, 595);
    seek(4.58, 1, 595);
    seek(5.41, 5, 595);
    seek(6.13, 10, 595);
    type('RUN', runAt);
  }
  return pcm;
}

export function createFloppy(machine, payload, { seed = 1541 } = {}) {
  const layout = machine === 'amiga' ? AMIGA : machine === 'c64' ? C64 : null;
  if (!layout) throw Error('Unsupported floppy drive');
  const disks = { game: writeDisk(layout, payload, 1) };
  let desktop;
  if (layout === AMIGA) {
    disks.os = writeDisk(layout, new TextEncoder().encode(JSON.stringify(system)), 0);
    desktop = JSON.parse(new TextDecoder().decode(readDisk(layout, disks.os, 0)));
  }
  return {
    disks,
    desktop,
    sampleRate: RATE,
    pcm: mechanics(layout, seed),
    duration: layout.end,
    blocks: layout.data.length,
    progress: (t) => status(layout, t),
    decode() {
      if (layout === AMIGA) readDisk(layout, disks.os, 0);
      return readDisk(layout, disks.game, 1);
    },
  };
}

// Seven-row lettering drawn for this exhibit. No system fonts or ROM bitmaps.
const letters = {
  A: [28, 54, 99, 99, 127, 99, 99],
  B: [126, 99, 99, 126, 99, 99, 126],
  C: [30, 51, 96, 96, 96, 51, 30],
  D: [124, 102, 99, 99, 99, 102, 124],
  E: [127, 96, 96, 124, 96, 96, 127],
  F: [127, 96, 96, 124, 96, 96, 96],
  G: [30, 51, 96, 103, 99, 51, 31],
  H: [99, 99, 99, 127, 99, 99, 99],
  I: [62, 12, 12, 12, 12, 12, 62],
  J: [15, 3, 3, 3, 3, 99, 62],
  K: [99, 102, 108, 120, 108, 102, 99],
  L: [96, 96, 96, 96, 96, 96, 127],
  M: [99, 119, 127, 107, 99, 99, 99],
  N: [99, 115, 123, 111, 103, 99, 99],
  O: [62, 99, 99, 99, 99, 99, 62],
  P: [126, 99, 99, 126, 96, 96, 96],
  Q: [62, 99, 99, 99, 107, 102, 61],
  R: [126, 99, 99, 126, 108, 102, 99],
  S: [62, 99, 96, 62, 3, 99, 62],
  T: [127, 12, 12, 12, 12, 12, 12],
  U: [99, 99, 99, 99, 99, 99, 62],
  V: [99, 99, 99, 99, 54, 54, 28],
  W: [99, 99, 99, 107, 127, 119, 99],
  X: [99, 99, 54, 28, 54, 99, 99],
  Y: [99, 99, 54, 28, 12, 12, 12],
  Z: [127, 3, 6, 12, 24, 48, 127],
  0: [62, 99, 103, 107, 115, 99, 62],
  1: [12, 28, 60, 12, 12, 12, 63],
  2: [62, 99, 3, 14, 56, 96, 127],
  3: [62, 99, 3, 30, 3, 99, 62],
  4: [6, 14, 30, 54, 102, 127, 6],
  5: [127, 96, 126, 3, 3, 99, 62],
  6: [30, 48, 96, 126, 99, 99, 62],
  7: [127, 3, 6, 12, 24, 24, 24],
  8: [62, 99, 99, 62, 99, 99, 62],
  9: [62, 99, 99, 63, 3, 6, 60],
  a: [0, 0, 62, 3, 63, 99, 63],
  b: [96, 96, 126, 99, 99, 99, 126],
  c: [0, 0, 62, 99, 96, 99, 62],
  d: [3, 3, 63, 99, 99, 99, 63],
  e: [0, 0, 62, 99, 127, 96, 62],
  f: [14, 27, 24, 60, 24, 24, 24],
  g: [0, 0, 63, 99, 99, 63, 3, 62],
  h: [96, 96, 126, 99, 99, 99, 99],
  i: [12, 0, 28, 12, 12, 12, 30],
  k: [96, 96, 102, 108, 120, 108, 102],
  l: [28, 12, 12, 12, 12, 12, 30],
  m: [0, 0, 118, 107, 107, 107, 99],
  n: [0, 0, 126, 99, 99, 99, 99],
  o: [0, 0, 62, 99, 99, 99, 62],
  p: [0, 0, 126, 99, 99, 126, 96, 96],
  r: [0, 0, 110, 115, 96, 96, 96],
  s: [0, 0, 63, 96, 62, 3, 126],
  t: [24, 24, 60, 24, 24, 27, 14],
  u: [0, 0, 99, 99, 99, 99, 63],
  v: [0, 0, 99, 99, 54, 54, 28],
  w: [0, 0, 99, 107, 107, 107, 54],
  y: [0, 0, 99, 99, 99, 63, 3, 62],
  '*': [0, 42, 28, 127, 28, 42, 0],
  '.': [0, 0, 0, 0, 0, 12, 12],
  '"': [54, 54, 54],
  ',': [0, 0, 0, 0, 0, 12, 12, 24],
  ':': [0, 12, 12, 0, 12, 12, 0],
  '!': [12, 12, 12, 12, 12, 0, 12],
  ' ': [],
};

function text(ctx, value, x, y, color, width = 16, height = 3) {
  ctx.fillStyle = color;
  for (const letter of value) {
    const glyph = letters[letter];
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < 7; col++) {
        if (glyph[row] & (64 >> col)) {
          const left = Math.round((col * width) / 8);
          ctx.fillRect(x + left, y + row * height, Math.round(((col + 1) * width) / 8) - left, height);
        }
      }
    }
    x += width;
  }
}

function box(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function basic(ctx, t) {
  const ink = '#9b99ff';
  box(ctx, '#8884f2', 0, 0, 960, 720);
  box(ctx, '#3631a1', 60, 74, 840, 575);
  const line = (row, value, col = 0) => text(ctx, value, 60 + col * 21, 74 + row * 23, ink, 21);
  line(1, '**** COMMODORE 64 BASIC V2 ****', 4);
  line(3, '64K RAM SYSTEM  38911 BASIC BYTES FREE', 1);
  line(5, 'READY.');
  function type(row, value, when) {
    let count = 0;
    while (count < value.length && t >= when(count)) count++;
    line(row, value.slice(0, count));
    if (t !== -2 && (t < 0 || count || t % 0.72 < 0.4) && t < when(value.length))
      box(ctx, ink, 60 + count * 21, 74 + row * 23, 21, 23);
  }
  type(6, command, typeAt);
  if (t >= C64.seek) line(8, 'SEARCHING FOR COAST 64');
  if (t >= C64.read) line(9, 'LOADING');
  if (t >= C64.run) {
    line(10, 'READY.');
    type(11, 'RUN', runAt);
  }
}

function diskIcon(ctx, x, y, unit, colors, game = false) {
  const [blue, white, black, orange] = colors;
  function rect(color, left, top, w, h) {
    box(ctx, color, x + left * unit, y + top * unit, w * unit, h * unit);
  }
  rect(black, 0, 0, 16, 16);
  rect(blue, 1, 1, 14, 14);
  rect(black, 3, 0, 10, 7);
  rect(white, 4, 0, 8, 6);
  rect(black, 9, 1, 2, 4);
  rect(black, 2, 8, 12, 8);
  rect(white, 3, 9, 10, 6);
  rect(game ? orange : blue, 3, 9, 10, 2);
  rect(black, 4, 12, 6, 1);
  rect(black, 4, 14, 8, 1);
  rect(orange, 1, 13, 1, 1);
}

function workbench(ctx, t, media) {
  const { title, colors, path } = media?.desktop ?? system;
  const [blue, white, black, orange] = colors;
  if (t < 1.15) {
    // Original disk-and-slot illustration, independent of the Kickstart hand graphic.
    box(ctx, '#f2f1e9', 0, 0, 960, 720);
    const y = 235 - Math.round(345 * clamp(t / osInsertion));
    diskIcon(ctx, 360, y, 15, colors);
    box(ctx, '#f2f1e9', 310, 0, 340, 115);
    box(ctx, black, 310, 114, 340, 26);
    box(ctx, blue, 323, 127, 314, 7);
    if (t < 0) {
      for (let i = 0; i < 6; i++) box(ctx, blue, 474 - i * 7, 158 + 7 * i, 12 + i * 14, 7);
      box(ctx, blue, 467, 200, 26, 21);
    }
    text(ctx, title, 324, 513, blue, 24, 4);
    text(ctx, t < 0 ? 'Insert disk' : 'Reading DF0:', 370, 574, black, 20);
    return;
  }
  box(ctx, blue, 0, 0, 960, 720);
  box(ctx, white, 48, 69, 864, 40);
  text(ctx, title, 66, 78, blue, 20);
  box(ctx, blue, 861, 75, 38, 27);
  box(ctx, white, 866, 79, 19, 13);
  box(ctx, blue, 873, 84, 20, 14);
  const booting = t < externalInsertion;
  if (t >= 3.2) {
    diskIcon(ctx, 746, 149, 7, colors);
    text(ctx, 'Workbench', 731, 274, white);
  }
  if (t >= AMIGA.read) {
    diskIcon(ctx, 746, 346, 7, colors, true);
    text(ctx, 'Skywake', 739, 471, white);
  }
  // Requester with the four-color palette and window gadgets of early Workbench.
  box(ctx, black, 98, 212, 576, 265);
  box(ctx, white, 90, 204, 576, 265);
  box(ctx, blue, 94, 208, 568, 257);
  box(ctx, white, 100, 250, 556, 209);
  box(ctx, white, 105, 217, 24, 25);
  box(ctx, blue, 110, 222, 14, 15);
  text(ctx, booting ? 'Workbench' : 'Skywake', 150, 218, white, 18);
  for (let j = 0; j < 4; j++) box(ctx, white, 339, 218 + j * 6, 262, 3);
  box(ctx, white, 615, 217, 35, 24);
  box(ctx, blue, 619, 220, 19, 13);
  box(ctx, white, 626, 225, 20, 12);
  box(ctx, blue, 629, 228, 15, 8);
  const progress = booting ? clamp((t - 1.15) / 4.25) : clamp((t - 6.5) / (AMIGA.run - 6.5));
  let message;
  if (booting) message = t < 3.2 ? 'Reading startup' : t < 5.4 ? 'Loading desktop' : 'Ready';
  else
    message =
      t < AMIGA.seek
        ? 'Insert game disk'
        : t < AMIGA.read
          ? 'Reading disk'
          : t < AMIGA.run
            ? 'Loading Skywake'
            : 'Starting Skywake';
  text(ctx, booting ? 'DF0:Workbench' : path, 126, 285, blue, 21);
  text(ctx, message, 126, 338, black, 20);
  box(ctx, black, 126, 390, 502, 37);
  box(ctx, white, 130, 394, 494, 29);
  box(ctx, orange, 133, 397, Math.round(progress * 488), 23);
  // Two-color pointer, initially parked on the desktop.
  const x = t > AMIGA.read ? 810 : 578,
    y = t > AMIGA.read ? 430 : 502;
  for (let row = 0; row < 13; row++) {
    const w = row < 9 ? row + 1 : 13 - row;
    box(ctx, black, x, y + row * 4, 4 * (w + 1), 4);
    if (w > 1) box(ctx, orange, x + 4, y + row * 4, 4 * (w - 1), 4);
  }
}

export function drawFloppy(ctx, machine, elapsed, media) {
  if (machine === 'c64') basic(ctx, elapsed);
  else if (machine === 'amiga') workbench(ctx, elapsed, media);
  else throw Error('Unsupported floppy drive');
}
