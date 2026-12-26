// Firefly • a cartridge-sized garden for the TI-99/4A.
// Rounded RGB approximations of TMS9918A colors 1–15. Code zero is transparent.
const palette = [
  0, 0x000000, 0x21c842, 0x5edc78, 0x5455ed, 0x7d76fc, 0xd4524d, 0x42ebf5, 0xfc5554, 0xff7978, 0xd4c154,
  0xe6ce80, 0x21b03b, 0xc95bba, 0xcccccc, 0xffffff,
];
const font = {
  A: '699f99',
  B: 'e9e99e',
  C: '788887',
  D: 'e9999e',
  E: 'f8e88f',
  F: 'f8e888',
  G: '788b97',
  H: '99f999',
  I: 'e4444e',
  J: '711196',
  K: '9aca99',
  L: '88888f',
  M: '9ff999',
  N: '9ddbb9',
  O: '699996',
  P: 'e99e88',
  Q: '6999b7',
  R: 'e99ea9',
  S: '78611e',
  T: 'f44444',
  U: '999996',
  V: '999996',
  W: '999ff9',
  X: '996699',
  Y: '996444',
  Z: 'f1248f',
  0: '69bd96',
  1: '4c444e',
  2: '69168f',
  3: 'e1611e',
  4: '99f111',
  5: 'f8e11e',
  6: '68e996',
  7: 'f12444',
  8: '696996',
  9: '699716',
};
const alphabet = Object.keys(font);
// Each row contains six leaf centers (from the pond up), then two spider anchors.
// The top leaf carries the garden's flower. Leap to it to visit the next pond.
const gardens = [
  [128, 160, 197, 150, 108, 140, 93, 220],
  [128, 82, 42, 94, 144, 106, 135, 31],
  [128, 174, 128, 76, 122, 178, 78, 180],
];
const header = [70, 76, 89, 1];
const letters = Object.values(font).flatMap((rows) => Array.from(rows, (n) => parseInt(n, 16)));
export const payload = Uint8Array.of(...header, ...gardens.flat(), ...letters);

const width = 256,
  height = 192;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const top = (level) => 168 - level * 26;
const half = (pond) => 24 - pond * 3;

function display(canvas, shapes) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  const image = ctx.createImageData(width, height);
  const pixels = new Uint8Array(width * height);
  // Graphics II: one bitmap byte and a foreground/background pair per 8 × 1 strip.
  // Reserve black for the background. Later ink recolors the whole group of eight.
  const bits = new Uint8Array(32 * height),
    ink = new Uint8Array(bits.length);
  function bar(x, y, w, color) {
    y = Math.round(y);
    x = Math.round(x);
    if (y < 0 || y >= height) return;
    const end = Math.min(width, x + w);
    for (let i = Math.max(0, x); i < end;) {
      const offset = 32 * y + (i >> 3),
        n = Math.min(end - i, 8 - (i & 7));
      const mask = ((1 << n) - 1) << (i & 7);
      if (color === 1) bits[offset] &= ~mask;
      else {
        bits[offset] |= mask;
        ink[offset] = color;
      }
      i += n;
    }
  }
  function background() {
    for (let i = 0; i < bits.length; i++) {
      const mask = bits[i],
        c = ink[i];
      for (let b = 0; b < 8; b++) pixels[8 * i + b] = mask & (1 << b) ? c : 1;
    }
    bits.fill(0);
  }
  function text(word, center, y, color, size = 1) {
    let x = Math.round(center - ((word.length * 5 - 1) * size) / 2);
    for (const c of word) {
      const p = alphabet.indexOf(c) * 6;
      if (p >= 0)
        for (let row = 0; row < 6; row++)
          for (let col = 0; col < 4; col++) {
            if (shapes[p + row] & (8 >> col))
              for (let s = 0; s < size; s++) bar(x + col * size, y + row * size + s, size, color);
          }
      x += size * 5;
    }
  }
  // Each object is a pair of overlapping 16 × 16 single-color sprites.
  // The spiders occupy different rows, leaving two slots free for the firefly.
  function sprite(x, y, rows, a, b) {
    x = Math.round(x) - 8;
    y = Math.round(y) - 8;
    for (let i = 0; i < rows.length; i++) {
      if (y + i < 0 || y + i >= height) continue;
      for (let j = 0; j < rows[i].length; j++) {
        const c = rows[i][j];
        if (c !== '.' && x + j >= 0 && x + j < width)
          pixels[(y + i) * width + x + j] = c === '+' ? a : b;
      }
    }
  }
  function show() {
    for (let i = 0, j = 0; i < pixels.length; i++) {
      const rgb = palette[pixels[i]];
      image.data[j++] = rgb >> 16;
      image.data[j++] = (rgb >> 8) & 255;
      image.data[j++] = rgb & 255;
      image.data[j++] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  return { bar, text, background, sprite, show };
}

const fly = [
  '.....+....+.....',
  '......+..+......',
  '......++++......',
  '.....++++++.....',
  '.....+.++.+.....',
  '.....++++++.....',
  '......++++......',
  '.......++.......',
  '......++++......',
  '.....++++++.....',
  '.....++++++.....',
  '......++++......',
];
const wings = [
  ['.xxx........xxx.', 'xxxxx......xxxxx', 'xxxxx......xxxxx', '.xxxx......xxxx.', '...xxx....xxx...'],
  ['................', '................', '.xxx........xxx.', 'xxxxx......xxxxx', '.xxxxx....xxxxx.'],
].map((rows) =>
  fly.map((row, i) => {
    const wing = rows[i - 3];
    return wing ? Array.from(row, (c, x) => (wing[x] === 'x' ? 'x' : c)).join('') : row;
  }),
);
const spider = [
  '................',
  '...+........+...',
  '..+..++++++..+..',
  '..+.++++++++.+..',
  '...++++++++++...',
  '.+++.xx++xx.+++.',
  '+..+.xx++xx.+..+',
  '..++++++++++++..',
  '.+..++++++++..+.',
  '.+.++..++..++.+.',
  '...+........+...',
  '....+......+....',
];

function gardenArt({ bar, text }) {
  function star(x, y, c, size) {
    bar(x - size, y, size * 2 + 1, c);
    for (let i = 1; i <= size + 1; i++) {
      bar(x, y - i, 1, c);
      bar(x, y + i, 1, c);
    }
  }
  function stars(t) {
    for (let i = 0; i < 61; i++) {
      const x = 5 + ((i * 137) % 246),
        y = 9 + ((i * i * 31 + 21 * i) % 119);
      const lit = (Math.floor(t * 4) + i) % 16;
      if (lit === 0) star(x, y, 11, 1);
      else bar(x, y, 1, lit < 3 ? 15 : lit < 6 ? 7 : 4);
    }
  }
  function moon(x, y, r) {
    for (let i = -r; i <= r; i++) {
      const w = Math.round(Math.sqrt(r * r - i * i));
      bar(x - w, y + i, 2 * w + 1, i < 0 ? 15 : i < r * 0.62 ? 11 : 10);
      if (i > -r * 0.85 && i < r * 0.85) bar(x - w + 1, y + i, Math.floor(w * 0.12), 1);
    }
  }
  function pond(t, line) {
    // Broken moonlight between banks of reeds.
    for (let i = 0; i < height - line; i++) {
      const y = line + i;
      const phase = Math.round(5 * Math.sin(i * 3 + t * 4));
      for (let j = 0; j < 6; j++) {
        const x = (i * 41 + j * 97 + phase) % 256;
        bar(x, y, 6 + ((i * 39 + j * 11) % 16), i % 4 === 0 ? 5 : 4);
      }
      if (i % 3 !== 2) {
        const w = 2 + ((i * 7) % 21);
        bar(128 - w + phase, y, 2 * w, i % 3 === 0 ? 11 : 7);
      }
    }
  }
  function reeds(side, base, limit) {
    for (let i = 0; i < limit; i++) {
      const h = 7 + ((i * 61) % 35);
      const angle = Math.sin(i * 13.1) * 0.39;
      const root = side > 0 ? i * 4 : 255 - i * 4;
      for (let j = 0; j < h; j++) {
        const x = root + Math.round((j * j * angle) / h);
        bar(x, base - j, j < h * 0.47 ? 3 : 1, i % 4 === 0 ? 3 : 12);
        if (i % 7 === 1 && j > h - 9) bar(x - 1, base - j, 4, 10);
      }
    }
  }
  function leaf(x, y, w, c) {
    for (let i = 0; i < 7; i++) {
      const r = w - [3, 0, 0, 2, 5, 8, 12][i];
      bar(x - r, y + i, 2 * r + 1, i === 0 ? 3 : i < 4 ? c : 12);
      if (i < 4) bar(x + Math.floor(w * 0.27) + i, y + i, 2 + i, 1);
      if (i > 2) bar(x - 6 - i, y + i, 1, 1);
    }
  }
  function lotus(x, y, tint) {
    for (let i = 0; i < 8; i++) {
      const w = i < 4 ? 1 + i : 8 - i;
      bar(x - w, y - 8 + i, 2 * w + 1, i < 5 ? 9 : tint);
      if (i > 1) {
        const d = 9 - i;
        bar(x - d - 2, y - 8 + i, 4, tint);
        bar(x + d - 1, y - 8 + i, 4, tint);
      }
    }
    bar(x - 4, y - 1, 9, 11);
  }
  function logo() {
    // Seven hand-cut letters with a sloping edge and a gold-to-red fill.
    const letters = {
      F: [127, 127, 96, 124, 124, 96, 96, 96],
      I: [126, 126, 24, 24, 24, 24, 126, 126],
      R: [126, 127, 99, 99, 126, 124, 110, 103],
      E: [127, 127, 96, 124, 124, 96, 127, 127],
      L: [96, 96, 96, 96, 96, 96, 127, 127],
      Y: [99, 99, 99, 54, 28, 28, 28, 28],
    };
    for (let i = 0; i < 32; i++) {
      const color = i < 2 ? 15 : i < 12 ? 11 : i < 14 ? 15 : i < 20 ? 10 : i < 26 ? 9 : 8;
      for (let j = 0; j < 7; j++) {
        const row = letters['FIREFLY'[j]][i >> 2];
        const x = 14 + j * 32 + Math.floor((31 - i) / 4);
        for (let bit = 0; bit < 7; bit++) if (row & (64 >> bit)) bar(x + bit * 4, 20 + i, 4, color);
      }
    }
    star(13, 20, 7, 2);
    star(239, 49, 7, 2);
  }
  function cover(t, state, score, best) {
    stars(t);
    moon(128, 96, 31);
    // Violet foothills, black pine silhouettes, then a narrow lake.
    for (let x = 0; x < width; x++) {
      const slope = Math.abs(x - 128);
      const summit = Math.round(119 - 0.19 * slope + Math.sin(x * 0.17) * 5 + Math.cos(x * 0.07) * 4);
      for (let y = summit; y < 125; y++) bar(x, y, 1, y < 112 ? 5 : 13);
      const bank = Math.round(123 - 0.14 * slope + Math.sin(x * 0.11) * 4);
      for (let y = bank; y < 125; y++) bar(x, y, 1, 1);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 41) % 96;
      const h = 39 - Math.floor(x / 3) + (i % 8);
      const center = i % 2 ? x : 255 - x;
      for (let j = 0; j < h; j++) {
        const w = Math.floor(j * 0.17) - (j % 5 === 0 ? 1 : 0);
        bar(center - w, 125 - h + j, Math.max(1, w * 2 + 1), 1);
      }
    }
    pond(t, 125);
    for (let i = 148; i < height; i++) bar(0, i, width, 1);
    reeds(1, 151, 15);
    reeds(-1, 151, 15);
    for (const x of [38, 211]) {
      leaf(x, 140, 21, 2);
      lotus(x, 140, 13);
    }
    for (let i = 0; i < 40; i++) bar(8, 15 + i, 240, 1);
    if (state === 'title') {
      logo();
      text('LEAP TO THE MOON', 128, 156, 11);
    } else {
      text(state === 'clear' ? 'MOONLIT' : 'LIGHTS OUT', 128, 27, state === 'clear' ? 3 : 9, 4);
      text('SCORE ' + score + '   BEST ' + best, 128, 156, 11);
    }
    text('SPACE OR TAP', 128, 169, Math.floor(t * 2) % 2 ? 15 : 7, 2);
    star(53, 175, 11, 3);
    star(203, 175, 11, 3);
  }
  return { star, stars, moon, pond, reeds, leaf, lotus, cover };
}

export function createGame(canvas, decoded, fx = () => {}) {
  if (decoded.length !== payload.length || header.some((byte, i) => decoded[i] !== byte))
    throw Error('Invalid Firefly cartridge');
  const course = decoded.slice(header.length, header.length + gardens.length * 8);
  const shapes = decoded.slice(header.length + course.length);
  if (course.some((x) => x < 28 || x > 228) || shapes.some((n) => n > 15))
    throw Error('Damaged Firefly cartridge');
  const video = display(canvas, shapes);
  const { bar, text, sprite, background, show } = video;
  const art = gardenArt(video);
  let state = 'title',
    time = 0,
    heldLast = false,
    score = 0,
    best = 0;
  let pond, level, lives, x, y, velocity, delay;
  const center = (n) => course[pond * 8 + n];
  function obstacle(i) {
    const t = time * (1.8 + pond * 0.42) + i * 2;
    return [
      center(6 + i) + Math.round(Math.sin(t) * 16),
      126 - 52 * i + Math.round(Math.cos(t * 2) * 4),
    ];
  }
  function launch(wait) {
    delay = wait;
    x = center(0);
    y = top(0);
    velocity = -180;
  }
  function lose() {
    fx('crash');
    if (--lives === 0) state = 'crash';
    else launch(0.75);
  }
  function bounce(next) {
    y = top(next);
    velocity = -180;
    if (next <= level) {
      fx('jump');
      return;
    }
    level = next;
    score += 100;
    best = Math.max(score, best);
    if (next < 5) {
      fx('point');
      return;
    }
    if (pond + 1 === gardens.length) {
      state = 'clear';
      fx('win');
    } else {
      pond++;
      level = 0;
      fx('point');
      launch(0.62);
    }
  }
  function step(dt, axis) {
    if (delay > 0) {
      delay = Math.max(0, delay - dt);
      return;
    }
    x = clamp(x + axis * 110 * dt, 8, 247);
    const old = y;
    y += velocity * dt + 225 * dt * dt;
    velocity += 450 * dt;
    for (let i = 0; i < 2; i++) {
      const [sx, sy] = obstacle(i);
      if (Math.abs(x - sx) < 9 && Math.abs(y - 8 - sy) < 9) {
        lose();
        return;
      }
    }
    if (y >= height + 10) {
      lose();
      return;
    }
    if (velocity < 0) return;
    for (let i = 5; i >= 0; i--) {
      if (old <= top(i) && y >= top(i) && Math.abs(x - center(i)) <= half(pond) + 2) {
        bounce(i);
        return;
      }
    }
  }
  function update(dt, held = false, axis = 0) {
    time += dt;
    const press = held && !heldLast;
    heldLast = held;
    if (state !== 'flying') {
      if (press) {
        state = 'flying';
        pond = level = score = 0;
        lives = 3;
        time = 0;
        launch(0);
        fx('start');
      }
      return;
    }
    const ticks = Math.ceil(dt * 60);
    for (let i = 0; i < ticks && state === 'flying'; i++) step(dt / ticks, clamp(axis, -1, 1));
  }
  function firefly(x, y) {
    sprite(x, y, wings[Math.floor(time * 12) % 2], Math.floor(time * 4) % 3 === 0 ? 15 : 11, 7);
  }
  function board() {
    art.stars(time);
    for (let i = 0; i < 16; i++) bar(0, i, 256, 1);
    text('SCORE ' + String(score).padStart(4, '0'), 42, 7, 11);
    text('GARDEN ' + (pond + 1), 128, 7, 7);
    text('LIVES ' + lives, 218, 7, 15);
    bar(9, 16, 238, 4);
    art.moon(center(5), 28, 9);
    art.pond(time, 175);
    art.reeds(1, 182, 6);
    art.reeds(-1, 182, 6);
    for (let i = 0; i < 2; i++) {
      const [sx, sy] = obstacle(i);
      for (let j = 20; j < sy; j += 2) bar(sx, j, 1, 4);
    }
    for (let i = 0; i <= 5; i++) {
      const px = center(i),
        py = top(i);
      for (let row = 0; row < 8; row++) bar(px - half(pond) - 4, py + row, half(pond) * 2 + 8, 1);
      art.leaf(px, py, half(pond), i <= level ? 12 : 2);
      if (i === level + 1) {
        art.lotus(px, py, 13);
        art.star(px - 14, py - 6, 11, (Math.floor(time * 3) % 2) + 1);
      }
    }
    background();
    for (let i = 0; i < 2; i++) {
      const [sx, sy] = obstacle(i);
      sprite(sx, sy, spider, 8, 15);
    }
    if (!delay || Math.floor(delay * 10) % 2 === 0) firefly(x, y - 5);
  }
  function render() {
    if (state === 'flying') board();
    else {
      art.cover(time, state, score, best);
      const x = 128 + Math.round(Math.cos(time * 1.6) * 47),
        y = 93 + Math.round(Math.cos(time * 3.2) * 5);
      // Knock out the silhouette in the moon for stronger sprite contrast.
      for (let i = 0; i < 12; i++) {
        const w = [4, 3, 3, 6, 9, 9, 9, 8, 7, 4, 4, 3][i];
        bar(x - w, y + i - 8, 2 * w, 1);
      }
      background();
      firefly(x, y);
    }
    show();
  }
  return {
    update,
    render,
    get state() {
      return state;
    },
    get score() {
      return score;
    },
    get best() {
      return best;
    },
  };
}
