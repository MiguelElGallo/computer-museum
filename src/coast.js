// Coast 64. A 759-byte disk file stores both cars, the colours and the route.
// Each row describes the left half of a sprite, reflected about its centre.
const coupe = [
  '        133444444444',
  '       1344222222222',
  '      13411111111111',
  '     134115555566666',
  '    1341155556666666',
  '   13411555666666666',
  '14413411111111111111',
  '13344444444444444444',
  ' 1322222222222222222',
  ' 1344444444444444444',
  '13443333333333333333',
  '14111111111111111111',
  '179999999a11eeeeeeee',
  '18aaaaaaa11111122222',
  '1333333333333332eeee',
  '13444444444444422222',
  '13333333333333333333',
  '11111111111111111111',
  ' 11111ff111111111111',
  ' 11111              ',
];
const van = [
  '   11111111111',
  '  122222222222',
  '  121111111111',
  ' 1211666666666',
  ' 1211555555555',
  '1f211111111111',
  ' 1222222222222',
  ' 1ffffffffff11',
  ' 1222222222222',
  ' 1999911111222',
  ' 1aaaafffff222',
  ' 1eeeeeeeeeeee',
  ' 1111111111111',
  ' 1111         ',
];
// Colodore approximation of VIC-II output, in game asset order.
// https://www.pagetable.com/c64ref/colors/
const palette = [
  '8e3c97',
  '000000',
  'ffffff',
  '553800',
  '75cec8',
  '2e2c9b',
  '706deb',
  'edf171',
  '8e5029',
  'c46c71',
  '813338',
  '56ac4d',
  'a9ff9f',
  '7b7b7b',
  '4a4a4a',
  'b2b2b2',
];
// Turn and crest are signed. Each 105 m leg also places a roadside landmark
// and sets the lane of a slower vehicle (+/- 50 or zero).
const route = [
  [0, 0, 1, -50],
  [0, -4, 2, 50],
  [55, 4, 0, 50],
  [24, 1, 1, -50],
  [-45, -7, 3, 50],
  [-74, -3, 2, -50],
  [0, 6, 1, 0],
  [56, 7, 0, 50],
  [81, -5, 2, -50],
  [-14, -3, 1, 50],
  [-50, 6, 3, -50],
  [-78, 0, 0, 0],
  [-12, 6, 1, 50],
  [51, -6, 2, 50],
  [72, -2, 3, -50],
  [10, 5, 0, 0],
  [-86, -5, 1, -50],
  [0, -8, 3, 50],
  [92, 7, 2, 0],
  [68, 1, 1, -50],
  [-16, -3, 0, 50],
  [-45, 3, 2, 0],
  [20, 5, 1, -50],
  [-80, -6, 3, -50],
  [0, 6, 0, 50],
  [62, 0, 2, 0],
  [76, 4, 1, -50],
  [-32, -4, 3, 50],
];
function pack(rows) {
  return rows.flatMap((row) => {
    const half = row.replaceAll(' ', '0');
    return (half + [...half].reverse().join('')).match(/../g).map((pair) => parseInt(pair, 16));
  });
}
export const payload = Uint8Array.of(
  67,
  54,
  52,
  ...palette.flatMap((hex) => hex.match(/../g).map((pair) => parseInt(pair, 16))),
  ...pack(coupe),
  ...pack(van),
  ...route.flat(),
);

function readDisk(bytes) {
  if (bytes.length !== 759 || bytes[0] !== 67 || bytes[1] !== 54 || bytes[2] !== 52)
    throw new Error('Unrecognized Coast 64 disk');
  const colors = [];
  for (let i = 3; i < 51; i += 3) colors.push(bytes.slice(i, i + 3));
  function sprite(start, end) {
    const pixels = [];
    for (const n of bytes.slice(start, end)) pixels.push(n >> 4, n & 15);
    return pixels;
  }
  return {
    colors,
    car: sprite(51, 451),
    traffic: sprite(451, 647),
    road: Int8Array.from(bytes.slice(647)),
  };
}

const letters = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  K: [17, 18, 20, 24, 20, 18, 17],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  X: [17, 17, 10, 4, 10, 17, 17],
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
  '+': [0, 4, 4, 31, 4, 4, 0],
};
const logo = [
  [63, 127, 96, 96, 96, 127, 63],
  [62, 127, 99, 99, 99, 127, 62],
  [62, 127, 99, 127, 127, 99, 99],
  [63, 127, 96, 62, 3, 127, 126],
  [127, 127, 28, 28, 28, 28, 28],
  [62, 126, 96, 126, 99, 127, 62],
  [102, 102, 102, 127, 127, 6, 6],
];
const leg = 105,
  interval = leg * 4,
  cruise = 35,
  boost = 49,
  lens = 16;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

// A 160×200 multicolour bitmap has 40×25 colour cells. Reserve one
// register globally for black. Derive the remaining three from each cell,
// mapping excess shades to the closest retained ink before drawing sprites.
function bitmap(canvas, colors) {
  canvas.width = 160;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(160, 200);
  const pixels = new Uint8Array(160 * 200);
  const histogram = new Uint8Array(16);
  const closest = colors.map((rgb) => {
    const distance = colors.map((other) => rgb.reduce((total, x, i) => total + (x - other[i]) ** 2, 0));
    return colors.map((_, i) => i).sort((a, b) => distance[a] - distance[b]);
  });
  function restrict() {
    for (let top = 0; top < 200; top += 8)
      for (let x = 0; x < 160; x += 4) {
        histogram.fill(0);
        let distinct = 0;
        for (let y = top; y < top + 8; y++) {
          const row = y * 160 + x;
          for (let i = row; i < row + 4; i++) {
            const c = pixels[i];
            if (c !== 1 && !histogram[c]++) distinct++;
          }
        }
        if (distinct <= 3) continue;
        let mask = 2;
        for (let slot = 0; slot < 3; slot++) {
          const c = histogram.indexOf(Math.max(...histogram));
          histogram[c] = 0;
          mask |= 1 << c;
        }
        for (let y = top; y < top + 8; y++) {
          const row = y * 160 + x;
          for (let i = row; i < row + 4; i++) {
            const c = pixels[i];
            if (!(mask & (1 << c))) pixels[i] = closest[c].find((k) => mask & (1 << k));
          }
        }
      }
  }
  // Layout coordinates are 320×240 to express the CRT's 4:3 aspect ratio.
  function box(x, y, w, h, c) {
    const left = Math.round(x / 2),
      top = Math.round((y * 5) / 6);
    const right = Math.min(160, Math.max(left + 1, Math.round((x + w) / 2)));
    const bottom = Math.min(200, Math.max(top + 1, Math.round(((y + h) * 5) / 6)));
    if (right <= 0 || left >= 160) return;
    for (let row = Math.max(0, top); row < bottom; row++)
      pixels.fill(c, row * 160 + Math.max(0, left), row * 160 + right);
  }
  function show() {
    for (let i = 0; i < pixels.length; i++) {
      const rgb = colors[pixels[i]];
      image.data[i * 4] = rgb[0];
      image.data[i * 4 + 1] = rgb[1];
      image.data[i * 4 + 2] = rgb[2];
      image.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  return { box, restrict, pixels, show };
}

export function createGame(canvas, decoded, onSound = () => {}) {
  const { colors, car, traffic, road } = readDisk(decoded);
  const { box, restrict, pixels, show } = bitmap(canvas, colors);
  function text(str, x, y, size, c) {
    x -= ((str.length * 6 - 1) * size) / 2;
    for (const ch of str) {
      letters[ch].forEach((bits, j) => {
        for (let i = 0; i < 5; i++) if (bits & (16 >> i)) box(x + i * size, y + j * size, size, size, c);
      });
      x += 6 * size;
    }
  }
  function title() {
    for (let layer = 0; layer < 3; layer++) {
      logo.forEach((glyph, g) => {
        glyph.forEach((bits, r) => {
          for (let col = 0; col < 7; col++) {
            if (!(bits & (64 >> col))) continue;
            const x = 15 + g * 40 + (g > 4 ? 8 : 0) + col * 4 + (6 - r) * 2;
            const y = 15 + r * 6;
            if (layer === 0) box(x - 4, y - 2, 11, 18, 1);
            else if (layer === 1) box(x - 1, y + 4, 4, 6, g > 4 ? 5 : 10);
            else box(x, y, 4, 6, g > 4 ? [2, 2, 4, 4, 4, 6, 6][r] : [2, 2, 7, 7, 7, 9, 9][r]);
          }
        });
      });
    }
  }
  let state = 'title',
    elapsed = 0,
    wasHeld = false,
    best = 0;
  let distance = 0,
    speed = 0,
    shift = 0,
    steer = 0,
    timer = 14,
    next = interval,
    flash = 0,
    reason,
    hitAt;
  const field = (i, column) => road[(4 * i + column) % road.length];
  function curve(meters, column = 0) {
    const pos = meters / leg;
    const i = Math.floor(pos),
      f = pos - i;
    return field(i, column) + (field(i + 1, column) - field(i, column)) * f * f * (3 - 2 * f);
  }
  // Vans enter one leg apart. Their world positions advance independently of
  // the player so slowing on the shoulder changes the closing speed.
  let trafficDistance = 0;
  function vehicles(visitor) {
    const relative = 167 + trafficDistance - distance;
    for (let i = Math.max(0, Math.ceil((-5 - relative) / leg)); relative + i * leg < 186; i++) {
      visitor(relative + i * leg, field(i, 3) / 100);
    }
  }
  function stop(message) {
    reason = message;
    hitAt = elapsed;
    state = 'crash';
    onSound('crash');
  }
  function drive(dt, held, axis) {
    const verge = Math.abs(shift) > 0.91;
    const target = verge ? 17 : held ? boost : cruise;
    speed += clamp(target - speed, -32 * dt, 24 * dt);
    distance += speed * dt;
    trafficDistance += 12 * dt;
    steer += (axis - steer) * (1 - Math.exp(-11 * dt));
    const drift = curve(distance) * 0.005 * (speed / cruise) ** 2;
    shift = clamp(shift + (steer * 1.35 - drift) * dt, -1.13, 1.13);
    timer -= dt;
    flash = Math.max(0, flash - dt);
    best = Math.max(best, Math.floor(distance));
    vehicles((z, lane) => {
      if (Math.abs(z) < 3.3 && Math.abs(shift - lane) < 0.38) stop('CRASH');
    });
    if (state === 'crash') return;
    if (timer <= 0) stop('TIME UP');
    else if (distance >= next) {
      next += interval;
      timer += 11;
      flash = 1.2;
      onSound('point');
    }
  }
  function update(dt, held, axis = 0) {
    if (held && !wasHeld && (state === 'title' || (state === 'crash' && elapsed - hitAt > 0.3))) {
      state = 'flying';
      distance = trafficDistance = shift = steer = speed = flash = 0;
      timer = 14;
      next = interval;
      onSound('start');
    }
    wasHeld = held;
    const delta = clamp(dt, 0, 0.25);
    elapsed += delta;
    if (state === 'title') {
      distance = elapsed * 26;
      trafficDistance = elapsed * 12;
    } else if (state === 'flying') {
      for (let left = delta; left > 0 && state === 'flying'; left -= 1 / 120)
        drive(Math.min(left, 1 / 120), held, clamp(axis, -1, 1));
      onSound('engine', state === 'flying' ? speed / boost : 0);
    }
  }

  function sea(horizon, bend) {
    box(0, 0, 320, horizon, 6);
    box(0, 0, 320, 31, 5);
    box(0, horizon - 22, 320, 22, 4);
    for (let i = 0; i < 6; i++) {
      const x = ((i * 89 + 420 - (Math.floor(elapsed * 3) % 420)) % 420) - 55;
      const y = 35 + ((i * 19) % 39);
      box(x, y, 52, 4, 2);
      box(x + 10, y - 4, 31, 4, 2);
      box(x + 22, y - 8, 11, 4, 2);
    }
    box(0, horizon - 5, 320, 245 - horizon, 5);
    box(0, horizon - 5, 320, 6, 6);
    for (let i = 0; i < 70; i++) {
      const y = (i * 17) % 47;
      box((i * 73 + Math.floor(distance * 0.4)) % 204, horizon - 3 + y, 3 + (i % 11), 1, i % 4 ? 4 : 2);
    }
    for (let x = 0; x < 320; x += 2) {
      const offset = x - bend * 0.22;
      const peak = 13 + 10 * Math.sin(offset * 0.052) + 6 * Math.cos(offset * 0.076);
      if (offset > 88) box(x, horizon - peak, 2, peak + 1, 5);
      if (offset > 140) box(x, horizon - peak * 0.7, 2, peak * 0.7 + 2, 11);
    }
    const island = 41 + bend * 0.23;
    box(island - 26, horizon + 4, 59, 3, 14);
    box(island - 16, horizon + 1, 37, 4, 11);
    box(island - 5, horizon - 20, 10, 22, 2);
    box(island - 5, horizon - 14, 10, 5, 9);
    box(island - 7, horizon - 22, 14, 3, 1);
    box(island - 4, horizon - 27, 8, 5, 7);
    box(island - 6, horizon - 29, 12, 3, 10);
    box(island - 3, horizon - 31, 6, 2, 9);
    const boat = 99 + (Math.floor(elapsed * 2) % 41);
    for (let i = 0; i < 12; i++) box(boat - i / 2, horizon - 12 + i, i / 2, 1, 2);
    box(boat - 8, horizon + 1, 13, 2, 10);
  }

  // Each VIC-II multicolour sprite spans 12×21, optionally doubled per
  // axis, with black and white shared. Four adjacent, vertically expanded
  // sprites carry the cyan car. Two smaller red overlays hold its lights.
  function player(x, y) {
    const left = Math.round(x / 2) - 20,
      top = Math.round((y * 5) / 6) - 40;
    for (let i = 0; i < car.length; i++) {
      const c = car[i];
      if (!c) continue;
      const color =
        c === 9 || c === 10 || c === 7 || c === 8
          ? 9
          : c === 3 || c === 4 || c === 6
            ? 4
            : c === 2 || c === 15
              ? 2
              : 1;
      const offset = (top + 2 * Math.floor(i / 40)) * 160 + left + (i % 40);
      pixels[offset] = pixels[offset + 160] = color;
    }
  }
  // At most two vans are visible. Each uses one sprite, with the shape
  // resampled inside its slot to simulate approaching the camera.
  function vanSprite(x, y, p) {
    const scale = p > 0.5 ? 2 : 1;
    const w = clamp(Math.round((24 * p) / scale), 3, 12);
    const h = clamp(Math.round((28 * p) / scale), 4, 21);
    const left = Math.round(x / 2 - (w * scale) / 2),
      top = Math.round((y * 5) / 6) - h * scale;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const c = traffic[Math.floor(((j + 0.5) * 14) / h) * 28 + Math.floor(((i + 0.5) * 28) / w)];
        if (!c) continue;
        const color = c === 2 || c === 15 ? 2 : c === 9 || c === 10 ? 9 : 1;
        for (let row = 0; row < scale; row++) {
          const start = (top + j * scale + row) * 160 + left + i * scale;
          pixels.fill(color, start, start + scale);
        }
      }
  }

  function roadside(x, y, s, kind, right) {
    const b = (dx, dy, w, h, c) => box(x + dx * s, y - dy * s, w * s, h * s, c);
    if (kind === 1 || kind === 3) {
      b(-4, 37, 8, 38, 10);
      b(-12, 63, 24, 48, 11);
      b(-8, 78, 16, 42, 11);
      b(-4, 88, 8, 35, 12);
      b(-12, 59, 6, 23, 12);
      b(5, 52, 7, 36, 3);
      if (kind === 3) b(-9, 33, 12, 10, 12);
    } else {
      b(-2, 43, 5, 44, 14);
      b(-18, 60, 36, 29, 1);
      b(-16, 58, 32, 25, 7);
      for (let j = -4; j <= 4; j++) b((4 - Math.abs(j)) * (right ? 2 : -2) - 4, 47 + j * 2, 8, 2, 1);
    }
  }

  function render() {
    const attract = state === 'title';
    const bend = attract ? 52 * Math.sin(1.1 + elapsed * 0.45) : curve(distance + 40);
    const horizon = Math.round(101 + curve(distance, 1));
    const floor = attract ? 201 : 218;
    const center = (p) => 160 - shift * 76 * p + bend * (1 - p) ** 2;
    sea(horizon, bend);

    for (let y = horizon; y < 240; y++) {
      const p = Math.max(0.005, (y - horizon) / (floor - horizon));
      const world = distance + lens * (1 / p - 1);
      const x = Math.round(center(p)),
        w = Math.round(142 * p),
        edge = Math.round(p * 11);
      const stripe = Math.floor(world / 4) % 2;
      const shore = Math.round(x - w - 35 * p - 2);
      box(shore, y, 320 - shore, 1, stripe ? 11 : 12);
      box(shore, y, 8 * p, 1, 14);
      box(x - w - edge, y, 2 * (w + edge), 1, stripe ? 2 : 9);
      box(x - w, y, 2 * w, 1, 13);
      if (stripe) box(x - 3 * p, y, 6 * p, 1, 2);
      if (!attract && world >= next && world < next + 3) {
        for (let i = 0; i < 16; i++)
          box(x - w + (i * w) / 8, y, Math.ceil(w / 8), 1, (i + Math.floor(world - next)) % 2 ? 1 : 2);
      }
    }

    for (let post = Math.floor((distance + 180) / 12); post * 12 >= distance; post--) {
      const z = post * 12 - distance;
      const p = lens / (lens + z),
        y = horizon + (floor - horizon) * p,
        x = center(p);
      const left = x - 163 * p;
      box(left - 3 * p, y - 26 * p, 6 * p, 26 * p, 2);
      box(left - 3 * p, y - 23 * p, 6 * p, 6 * p, 9);
      if (post % 2 === 0) {
        const kind = field(Math.floor((post * 12) / leg), 2);
        roadside(x + 183 * p, y, p, kind, bend >= 0);
      }
    }
    const carX = 160 + 66 * shift;
    const shake = Math.abs(shift) > 0.91 ? Math.floor(distance) % 3 : 0;
    if (state !== 'crash') box(carX - 44, floor - 5, 88, 7, 1);

    if (attract) {
      title();
      box(0, 208, 320, 32, 1);
      text('PRESS TO DRIVE', 160, 216, 2, 2);
      for (const x of [38, 263])
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 5; i++) if ((i + j) % 2 === 0) box(x + i * 4, 216 + j * 4, 4, 4, 7);
    } else if (state === 'crash') {
      box(31, 60, 258, 109, 1);
      box(31, 60, 258, 3, 4);
      box(31, 166, 258, 3, 3);
      text(reason, 160, 77, 4, 7);
      text(Math.floor(distance) + ' M', 160, 115, 2, 2);
      text('DRIVE AGAIN', 160, 139, 2, 4);
    } else {
      box(0, 0, 320, 31, 1);
      text('TIME ' + Math.ceil(timer), 52, 10, 2, timer < 4 ? 9 : 7);
      text(Math.ceil(next - distance) + ' M', 160, 10, 2, 4);
      text(Math.round(speed * 3.6) + ' KMH', 267, 10, 2, 2);
      if (flash) text('+11 SEC', 160, 46, 2, 7);
    }
    restrict();
    if (state === 'flying')
      vehicles((z, lane) => {
        if (z < 0) return;
        const p = lens / (lens + z);
        vanSprite(center(p) + lane * 142 * p, horizon + (floor - horizon) * p, p);
      });
    if (state !== 'crash') player(carX, floor + shake);
    show();
  }
  return {
    update,
    render,
    get state() {
      return state;
    },
    get score() {
      return state === 'title' ? 0 : Math.floor(distance);
    },
    get best() {
      return best;
    },
  };
}
