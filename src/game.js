// STAR RUN: the browser supplies the engine. The tape supplies the artwork
// and course, packed as 3 magic bytes, 11 RGB triples, 24×14 nibbles, 36 gates.
const colors = [
  'fffbe8',
  'b8dafa',
  '5da2ef',
  '284396',
  'ff414d',
  'af274e',
  'ff952e',
  'fff47b',
  '11133b',
  '41eeff',
  '0870bb',
];
const fighter = [
  '  555',
  '  15555',
  '   11555     1111',
  '    11555  11aaa41',
  '    2111551aaab4441',
  '  4441111111111111111',
  '  839555555555555555511',
  '  7396111111111111111111',
  '  444222222222222222223',
  '    99433331111444449',
  '       32111149',
  '      1555149',
  '    1555149',
  '   55559',
];
const course = [
  120, 97, 119, 147, 108, 88, 125, 146, 156, 108, 80, 101, 143, 125, 96, 123, 158, 109, 84, 125, 151,
  129, 83, 106, 141, 98, 79, 119, 154, 105, 117, 153, 113, 78, 105, 143,
];

export const payload = Uint8Array.of(
  0x53,
  0x52,
  1,
  ...colors.flatMap((rgb) => rgb.match(/../g).map((c) => parseInt(c, 16))),
  ...fighter.flatMap((row) =>
    row
      .padEnd(24)
      .replaceAll(' ', '0')
      .match(/../g)
      .map((c) => parseInt(c, 16)),
  ),
  ...course,
);

function unpack(data) {
  if (data.length !== 240 || data[0] !== 0x53 || data[1] !== 0x52 || data[2] !== 1) {
    throw new Error('Unrecognized Star Run tape');
  }
  const palette = [null];
  for (let i = 3; i < 36; i += 3) {
    palette.push(`rgb(${data[i]},${data[i + 1]},${data[i + 2]})`);
  }
  const pixels = [];
  for (const byte of data.slice(36, 204)) pixels.push(byte >> 4, byte & 15);
  return { palette, pixels, gates: data.slice(204) };
}

// Each integer is one row of a five-pixel-wide display character.
const font = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  L: [16, 16, 16, 16, 16, 16, 31],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  Y: [17, 17, 17, 10, 4, 4, 4],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
};
const logo = {
  S: [63, 127, 96, 62, 3, 127, 126],
  T: [127, 127, 28, 28, 28, 28, 28],
  A: [62, 127, 99, 127, 127, 99, 99],
  R: [126, 127, 99, 126, 124, 110, 103],
  U: [99, 99, 99, 99, 99, 127, 62],
  N: [99, 115, 123, 127, 111, 103, 99],
};
const ink = '#0c1031';
const sky = [
  '#0a1039',
  '#10164d',
  '#161f63',
  '#24277c',
  '#392b8d',
  '#592f8b',
  '#7c338b',
  '#a53888',
  '#cc427d',
  '#f34e75',
  '#ff7864',
  '#ffad57',
];

// A fixed star field and ridges keep frame-to-frame motion coherent.
const stars = Array.from({ length: 68 }, (_, i) => [
  (i * 197 + i * i * 11) % 320,
  (i * 79 + i * i * 13) % 113,
]);
const ridges = [0, 1, 2].map((layer) =>
  Array.from({ length: 240 }, (_, i) => {
    const x = ((i + layer * 29) * Math.PI) / 120;
    return Math.round(
      160 +
        layer * 21 +
        11 * Math.sin(x * 6) +
        7 * Math.cos(x * 13) +
        4 * Math.sin(x * 23) +
        Math.cos(x * 49),
    );
  }),
);
const clouds = [
  [24, 97, 30],
  [73, 124, 46],
  [66, 130, 23],
  [300, 103, 27],
  [129, 106, 19],
  [262, 127, 44],
];

export function createGame(canvas, decoded, onSound = () => {}) {
  const { palette, pixels, gates } = unpack(decoded);
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function label(text, centerX, y, color, size = 2) {
    let x = centerX - ((text.length * 6 - 1) * size) / 2;
    for (const ch of text) {
      font[ch].forEach((bits, row) => {
        for (let i = 0; i < 5; i++) {
          if (bits & (16 >> i)) box(x + i * size, y + row * size, size, size, color);
        }
      });
      x += 6 * size;
    }
  }

  function drawLogo() {
    const gold = ['#fffdf2', '#fffaa8', '#ffeb60', '#ffcd38', '#ffa431', '#ff7928', '#ff4951'];
    // Drop shadow, extruded edge, then the seven gold bands.
    for (let layer = 0; layer < 3; layer++) {
      let x = 26;
      for (const ch of 'STAR RUN') {
        if (ch === ' ') {
          x += 10;
          continue;
        }
        logo[ch].forEach((bits, row) => {
          for (let col = 0; col < 7; col++) {
            if (!(bits & (64 >> col))) continue;
            const px = x + col * 4.5 + (6 - row) * 2;
            const py = 39 + row * 6;
            if (layer === 0) box(px - 4, py - 2, 11, 17, ink);
            if (layer === 1) box(px - 1, py + 4, 5, 6, '#bd2467');
            if (layer === 2) box(px, py, 5, 6, gold[row]);
          }
        });
        x += 36;
      }
    }
  }

  function scenery(scroll) {
    sky.forEach((color, i) => box(0, i * 15, 320, 15, color));
    for (const [x, y] of stars) {
      const px = (((x - Math.floor(scroll / 12)) % 320) + 320) % 320;
      if (Math.sin(t * 3 + x) > 0.84) {
        box(px - 2, y, 5, 1, '#66deff');
        box(px, y - 2, 1, 5, '#66deff');
      }
      box(px, y, 1, 1, '#fffbea');
    }
    for (let dy = -36; dy < 36; dy++) {
      const r = Math.round(Math.sqrt(36 ** 2 - dy ** 2));
      if (dy > 0 && dy % 6 < 1 + dy / 16) continue;
      const color = dy < -13 ? '#fffaa6' : dy < 0 ? '#ffeb5d' : '#ffae45';
      box(234 - r, 134 + dy, 2 * r, 1, color);
    }
    for (const [x, y, width] of clouds) {
      const start = (((x - Math.floor(scroll / 8)) % 320) + 320) % 320;
      box(start, y, width, 2, '#f764844d');
      box(start - 320, y, width, 2, '#f764844d');
    }
    ridges.forEach((ridge, layer) => {
      const offset = Math.floor((scroll * (layer + 1)) / 10);
      for (let x = 0; x < 160; x++) {
        const index = (x + offset) % ridge.length;
        const y = ridge[index];
        box(x * 2, y, 2, 240 - y, ['#763477', '#352063', ink][layer]);
        const highlight = ridge[(index + 5) % ridge.length] - y;
        if (highlight > 0) {
          box(x * 2, y, 2, Math.ceil(highlight * 0.7), ['#b84278', '#552670', '#1d194f'][layer]);
        }
      }
    });
  }

  function ship(x, y, scale) {
    const left = Math.round(x) - 12 * scale;
    const top = Math.round(y) - 7 * scale;
    for (let i = 0; i < 3; i++) {
      const length = (i === 1 ? 10 : 6) + Math.floor(2 * Math.sin(t * 32 + i));
      box(
        left + (2 - length) * scale,
        top + (5 + i) * scale,
        length * scale,
        scale,
        i === 1 ? '#fff97c' : '#ff722d',
      );
    }
    pixels.forEach((p, i) => {
      if (p) box(left + (i % 24) * scale, top + Math.floor(i / 24) * scale, scale, scale, palette[p]);
    });
  }

  function tower(x, edge, up) {
    function stripe(dx, dy, width, height, color) {
      box(x + dx, up ? edge - dy - height : edge + dy, width, height, color);
    }
    stripe(-9, 0, 18, 240, ink);
    stripe(-7, 0, 7, 240, '#294497');
    stripe(-5, 0, 2, 240, '#37bfff');
    for (let dy = 18; dy < 168; dy += 20) stripe(-9, dy, 18, 4, ink);
    stripe(-12, 0, 24, 13, ink);
    stripe(-10, 2, 20, 8, '#eb3b64');
    stripe(-10, 2, 20, 4, '#ffde53');
    stripe(-8, 2, 5, 4, '#fff7be');
  }

  let state = 'title',
    t = 0,
    score = 0,
    best = 0,
    wasHeld = false;
  let y, velocity, distance, crashedAt;
  const shipX = 72;
  function gate(index) {
    const x = Math.round(320 + index * 149 - distance);
    const center = gates[index % gates.length];
    const radius = Math.max(34, 55 - index);
    return { x, top: center - radius, bottom: center + radius };
  }

  function fly(dt, held) {
    velocity += ((held ? -91 : 91) - velocity) * (1 - Math.exp(-7 * dt));
    y = Math.max(22, Math.min(218, y + velocity * dt));
    distance += dt * Math.min(132, 78 + score * 2);
    const { x, top, bottom } = gate(score);
    if (Math.abs(x - shipX) <= 21 && (y - 4 < top || y + 4 > bottom)) {
      state = 'crash';
      crashedAt = t;
      onSound('crash');
    } else if (x + 21 < shipX) {
      best = Math.max(best, ++score);
      onSound('point');
    }
  }

  function update(dt, held) {
    const pressed = held && !wasHeld;
    wasHeld = held;
    if (pressed && (state === 'title' || (state === 'crash' && t - crashedAt >= 0.25))) {
      state = 'flying';
      distance = score = velocity = 0;
      y = 120;
      onSound('start');
    }
    // Substeps prevent crossing a gate without testing both edges on slow devices.
    let remaining = Math.min(dt, 0.25);
    while (remaining > 0) {
      const step = Math.min(remaining, 1 / 120);
      t += step;
      if (state === 'flying') fly(step, held);
      remaining -= step;
    }
  }

  function prompt(text) {
    label(text, 160, 205, ink);
    label(text, 160, 203, '#fff9cb');
    const left = 160 - text.length * 6 - 16 + Math.round(2 * Math.sin(6 * t));
    for (let i = 0; i < 4; i++) {
      box(left + 2 * i, 203 + i * 2, 2, 14 - 4 * i, '#ffb137');
      box(318 - left - 2 * i, 203 + i * 2, 2, 14 - 4 * i, '#ffb137');
    }
  }

  function render() {
    if (state === 'title') {
      scenery(t * 24);
      drawLogo();
      ship(138, 132 + 3 * Math.sin(t * 2.8), 4);
      prompt('PRESS TO FLY');
      return;
    }
    scenery(distance);
    for (let i = Math.max(0, score - 1); i <= score + 2; i++) {
      const { x, top, bottom } = gate(i);
      if (x < -12 || x > 332) continue;
      tower(x, top, true);
      tower(x, bottom, false);
    }
    if (state === 'crash') {
      box(0, 0, 320, 240, 'rgba(6,5,45,.63)');
      label('CRASH', 160, 65, ink, 5);
      label('CRASH', 160, 61, '#ffba3c', 5);
      label(`SCORE ${score}`, 160, 119, '#fffbe8');
      label(`BEST ${best}`, 160, 143, '#52deff');
      prompt('FLY AGAIN');
      return;
    }
    ship(shipX, y, 1);
    label(String(score).padStart(3, '0'), 160, 19, ink);
    label(String(score).padStart(3, '0'), 160, 17, '#fffbe8');
  }

  return {
    render,
    update,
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
