// The remaining ten OCS color registers are reserved for sprites and lettering.
export const skyPalette = [
  '#335599',
  '#4477bb',
  '#4499cc',
  '#55bbdd',
  '#77dddd',
  '#aaeecc',
  '#ffdd99',
  '#ffaa77',
  '#ff8866',
  '#ffffbb',
  '#ffffee',
  '#cc88aa',
  '#9977aa',
  '#665599',
  '#443377',
  '#223355',
  '#225566',
  '#228877',
  '#55bb66',
  '#bbdd55',
  '#bb99cc',
  '#ffbb99',
];

const W = 320,
  H = 240,
  horizon = 198;
const { floor, sin, cos, sqrt, abs, max, min, round } = Math;

// Each strip is painted once and repeated at its own rate, in whole pixels.
export function createSky(canvas) {
  const view = canvas.getContext('2d');
  let ctx,
    seed = 5041;
  const rand = (n) => floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n);
  function layer(width, paint) {
    const strip = document.createElement('canvas');
    strip.width = width;
    strip.height = H;
    ctx = strip.getContext('2d');
    paint();
    return strip;
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = skyPalette[color];
    ctx.fillRect(floor(x), floor(y), floor(w), floor(h));
    if (ctx !== view && ctx.canvas.width > W) {
      if (x < 0) ctx.fillRect(floor(x) + ctx.canvas.width, floor(y), floor(w), floor(h));
      if (x + w > ctx.canvas.width)
        ctx.fillRect(floor(x) - ctx.canvas.width, floor(y), floor(w), floor(h));
    }
  }
  function oval(x, y, rx, ry, c) {
    for (let d = -ry; d <= ry; d++) {
      const r = round(rx * sqrt(1 - (d * d) / (ry + 0.25) ** 2));
      box(x - r, y + d, 2 * r + 1, 1, c);
    }
  }

  // Ordered transitions evoke the dithered bands of an Amiga copper sky.
  const sunset = layer(W, () => {
    let last = 0;
    box(0, 0, W, H, last);
    for (const [y, c] of [
      [5, 1],
      [19, 2],
      [36, 3],
      [56, 4],
      [73, 5],
      [90, 9],
      [104, 6],
      [122, 21],
      [143, 7],
      [165, 8],
      [182, 11],
      [198, 6],
      [201, 4],
      [207, 3],
      [215, 2],
      [224, 1],
      [234, 0],
    ]) {
      box(0, y, W, H - y, c);
      const n = y >= horizon ? 1 : 3;
      for (let d = -n; d < n; d++) {
        for (let x = 0; x < W; x += 4) {
          box(x + ((d + 4) % 2) * 2, y + d, 1, 1, d < 0 ? c : last);
        }
      }
      last = c;
    }
    const sx = 227,
      sy = 98;
    for (let i = 0; i < 60; i++) {
      const dy = rand(65) - 32;
      const r = rand(23) + 24 - abs(dy) / 3;
      box(sx - r, sy + dy, r * 2, 1, 9);
    }
    oval(sx, sy, 29, 29, 9);
    oval(sx, sy, 24, 24, 10);
    box(sx - 28, 112, 41, 1, 9);
    box(sx - 12, 117, 43, 2, 6);
    box(sx - 29, 120, 38, 1, 6);

    for (let i = 0; i < 880; i++) {
      const y = rand(42);
      const shades = [9, 5, 4, 3, 2, 1];
      box(rand(W), y + horizon, 1 + rand(4 + y * 0.24), 1, shades[floor(y / 7)]);
    }
    for (let i = 0; i < 156; i++) {
      const y = rand(42);
      box(
        sx + (rand(33) - 16) * (1 + y * 0.032) - 6,
        y + horizon,
        rand(14) + 1,
        1,
        [10, 6, 9, 21][rand(4)],
      );
    }
  });

  // Clustered billows, lit on the upper edge with a cooler, flat anvil shadow.
  function cloud(x, y, size, scheme) {
    const [rim, light, base, shade] = scheme;
    const puffs = [];
    for (let i = 0; i < 26; i++) {
      const dx = rand(2 * size) - size;
      const h = max(2, floor(size * (0.06 + rand(15) * 0.01)));
      const rise = floor((1 - abs(dx) / size) * size * (0.15 + rand(40) * 0.01));
      puffs.push([x + dx, y - rise, h, h + rand(3)]);
    }
    oval(x, y - 2, size, max(2, floor(size * 0.18)), base);
    puffs.sort((a, b) => a[1] - b[1]);
    // Break the bank into overlapping tiers of backlit scallops.
    for (let i = 0; i < puffs.length; i += 7) {
      const swell = puffs.slice(i, i + 7);
      for (const [dy, c] of [
        [0, rim],
        [1, light],
        [3, base],
        [6, shade],
      ]) {
        for (const [px, py, rx, ry] of swell) {
          const inset = dy === 6 ? 1 : 0;
          oval(px - dy * 0.45, py + dy * 0.82, rx + 2 - inset, ry - inset, c);
        }
      }
    }
    for (let i = 0; i < 14; i++) {
      const w = rand(size) + size * 0.5;
      box(x - w / 2 + rand(size * 2) - size, y + rand(8) - 4, w, 1, i % 3 ? base : light);
    }
  }
  const ivory = [10, 9, 6, 21],
    rose = [9, 6, 21, 11],
    plum = [6, 21, 11, 12];
  const high = layer(640, () => {
    for (let i = 0; i < 49; i++) box(rand(600), rand(51) + 17, rand(28) + 2, 1, rand(2) ? 5 : 4);
    for (const offset of [0, 320]) {
      cloud(84 + offset, 116, 43, ivory);
      cloud(192 + offset, 131, 38, rose);
      cloud(280 + offset, 57, 20, [5, 5, 4, 3]);
      cloud(30 + offset, 48, 18, [5, 5, 4, 3]);
    }
  });
  const cumulus = layer(960, () => {
    for (const x of [0, 320, 640]) {
      cloud(x + 20, 112, 58, ivory);
      cloud(x + 289, 120, 49, ivory);
      cloud(x + 72, 142, 54, rose);
      cloud(x + 256, 153, 58, plum);
      cloud(x + 165, 165, 61, plum);
      cloud(x + 39, 172, 46, plum);
    }
  });

  function ridge(width, peaks, shades) {
    return layer(width, () => {
      for (let x = 0; x < width; x++) {
        let height = 0,
          light = false;
        for (const [px, h, w] of peaks) {
          const d = ((x - px + width * 1.5) % width) - width / 2;
          const rise = h * max(0, 1 - abs(d) / w) ** 1.4;
          if (rise > height) {
            height = rise;
            light = d > 0;
          }
        }
        const n = 2 * sin(x * 0.31) + sin(x * 0.83) + rand(2);
        const h = floor(4 + height + n);
        box(x, horizon - h, 1, h, light ? shades[1] : shades[0]);
        const face = floor(h * (0.5 + 0.21 * sin(x * 0.37) + 0.15 * cos(x * 0.99)));
        box(x, horizon - face, 1, face, light ? shades[0] : shades[1]);
        const bottom = floor(h * 0.53 + n);
        box(x, horizon - bottom, 1, bottom, shades[2]);
        if (h > 12 && x % 3 === 0) box(x, horizon - bottom, 1, 1, shades[1]);
      }
    });
  }
  const far = ridge(
    480,
    [
      [8, 67, 48],
      [58, 39, 54],
      [114, 52, 43],
      [150, 35, 67],
      [208, 20, 45],
      [310, 60, 55],
      [359, 44, 55],
      [401, 29, 45],
      [456, 39, 64],
    ],
    [12, 11, 20],
  );
  const near = ridge(
    512,
    [
      [18, 33, 45],
      [75, 18, 46],
      [102, 23, 22],
      [167, 27, 30],
      [274, 25, 78],
      [300, 50, 53],
      [362, 32, 28],
      [450, 30, 87],
    ],
    [0, 2, 1],
  );

  function tree(x, y, h) {
    box(x - 1, y - h, 3, h, 15);
    for (let i = 0; i < 9; i++) {
      const dx = rand(h) - floor(h / 2);
      const r = rand(4) + floor(h / 4);
      const py = y - h + abs(dx) * 0.7 + rand(4);
      oval(x + dx, py, r, r, 16);
      oval(x + dx, py - 2, r, r - 1, 17);
      oval(x + dx + 1, py - 3, r - 1, r - 2, 18);
      box(x + dx, py - r - 1, r, 1, 19);
    }
  }
  function temple(x, y) {
    for (let i = 0; i < 4; i++) {
      const a = x - 13 + i * 8;
      const h = i === 3 ? 9 : 19;
      box(a, y - h, 5, h, 13);
      box(a + 2, y - h + 1, 3, h - 1, 21);
      box(a + 4, y - h + 1, 1, h - 1, 9);
      box(a - 1, y - h - 2, 7, 3, 12);
      box(a - 1, y - h - 2, 7, 1, 9);
      box(a - 1, y - 4, 7, 3, 6);
    }
    box(x - 16, y - 24, 27, 4, 12);
    box(x - 16, y - 24, 27, 2, 6);
    box(x - 17, y - 25, 29, 1, 9);
    box(x - 15, y - 27, 19, 2, 21);
    box(x - 18, y - 2, 36, 3, 12);
    box(x - 18, y - 2, 36, 1, 9);
    for (let i = 0; i < 8; i++) box(x - 15 + rand(11), y - 25, 1, rand(9) + 1, 17);
  }

  // Hanging basalt columns with a broken grass lip and trailing lianas.
  const falls = [];
  function island(x, y, r, ruins) {
    const lip = (d) => y + floor(1.7 * sin(d * 0.16) + 0.8 * cos(d * 0.41) + 4 * (d / r) ** 4);
    if (ruins) temple(x + 7, y);
    else tree(x + 6, y, 16);
    tree(x - 18, y + 2, 12);
    tree(x + r - 12, y + 4, 10);
    for (let d = -r; d < r;) {
      const w = 3 + rand(7),
        bottom = floor(7 + (r * 0.4 + rand(11)) * (1 - abs(d) / r));
      const c = [13, 14, 16][rand(3)];
      for (let j = 0; j < w; j++) {
        const h = bottom + rand(4) - floor(abs(j - w / 2));
        const start = lip(d + j);
        const px = x + d + j;
        box(px, start, 1, h, j < w * 0.52 ? 15 : c);
        if (j >= w - 2) box(px, start, 1, h * 0.66, j === w - 1 ? 11 : 12);
        box(px, start, 1, rand(6) + 6, 16);
        box(px, start - 2, 1, rand(5) + 4, 17);
        box(px, start - 3, 1, rand(3) + 3, 18);
        box(px, start - 3 - rand(2), 1, rand(3) + 1, 19);
        if (!rand(8)) {
          const len = 7 + rand(15);
          box(px, start, 1, len, 17);
          for (let k = 0; k < len; k += 3) box(px + rand(3) - 1, start + k, 1, 2, 18);
        }
      }
      d += w;
    }
    const a = x - 9,
      b = lip(-9) - 3;
    falls.push([a, b]);
    box(a, b, 6, horizon - b + 3, 2);
    box(a + 2, b, 4, horizon - b + 3, 4);
    box(a + 4, b, 1, horizon - b, 10);
    box(a - 1, b, 8, 2, 10);
    box(a - 1, b + 3, 1, 16, 5);
    box(a + 8, b + 1, 1, 24, 4);
    oval(a + 3, horizon + 2, 12, 2, 5);
    box(a - 10, horizon + 2, 27, 1, 10);
  }
  const islands = layer(800, () => {
    island(70, 136, 49, false);
    island(309, 145, 52, true);
    island(513, 122, 44, false);
    island(708, 146, 56, true);
  });
  function scroll(layer, dx) {
    let x = -(((floor(dx) % layer.width) + layer.width) % layer.width);
    for (; x < W; x += layer.width) view.drawImage(layer, x, 0);
  }
  return function draw(t) {
    ctx = view;
    view.drawImage(sunset, 0, 0);
    scroll(high, t * 2);
    scroll(cumulus, t * 4);
    scroll(far, t * 7);
    scroll(near, t * 12);
    const shift = (floor(t * 23) + 39) % islands.width;
    scroll(islands, shift);
    for (const [x, y] of falls) {
      const a = ((x - shift + 40 + islands.width) % islands.width) - 40;
      if (a > W + 20) continue;
      for (let i = 0; i < 14; i++) {
        const h = (floor(t * 68) + i * 13) % (horizon - y - 3);
        box(a + ((i * 5) % 7), y + h, 1, 2 + (i % 4), i % 2 ? 10 : 5);
        box(a - 8 + ((i * 8) % 21), horizon - abs(round(sin(i + 5 * t) * 4)), 2, 2, 10);
      }
    }
    for (let i = 0; i < 85; i++) {
      const y = (i * 29) % 41;
      const glow = sin(i * 101 + t * 4);
      if (glow > 0.45)
        box((i * 97 + floor(t * 7)) % W, horizon + 1 + y, 2 + glow * 4, 1, glow > 0.92 ? 10 : 4);
    }
    for (let i = 0; i < 5; i++) {
      const x = 340 - ((floor(18 * t) + 157 + i * 10) % 360);
      const y = floor(127 + sin(t * 1.2 + i * 0.6) * 4 + abs(2 - i) * 4);
      const dy = round(sin(t * 9 + i));
      box(x, y, 3, 1, 13);
      box(x - 2, y + dy, 2, 1, 13);
      box(x + 3, y + dy, 2, 1, 13);
    }
  };
}
