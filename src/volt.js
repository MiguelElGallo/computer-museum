// Volt • 320 × 200 with the 16 standard EGA inks. The installed file
// contains the fuse panel and a seven-scanline typeface for all on-screen text.
const panel = ['01111211110', '12111111111', '01111111210', '11121111111', '01101112010'];
export const glyphs = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [30, 1, 1, 14, 16, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
};
const alphabet = Object.keys(glyphs);
const header = [86, 79, 76, 84];
export const payload = Uint8Array.of(
  ...header,
  ...panel.join('').split('').map(Number),
  ...Object.values(glyphs).flat(),
);

const width = 320,
  height = 200,
  rows = panel.length,
  columns = panel[0].length;
const left = 14,
  right = width - left,
  top = 22,
  paddleY = 176,
  half = 26,
  radius = 3;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const padded = (score) => String(score).padStart(5, '0');

function graphics(canvas, font) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  const image = ctx.createImageData(width, height);
  const screen = new Uint8Array(width * height);
  const inks = [
    0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555, 0x5555ff,
    0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
  ];
  function show() {
    const data = image.data;
    for (let i = 0, j = 0; i < screen.length; i++) {
      const c = inks[screen[i]];
      data[j++] = c >> 16;
      data[j++] = (c >> 8) & 255;
      data[j++] = c & 255;
      data[j++] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  function box(x, y, w, h, c) {
    x = Math.round(x);
    y = Math.round(y);
    const x0 = Math.max(x, 0),
      x1 = Math.min(x + w, width);
    if (x1 <= x0) return;
    for (let j = Math.max(y, 0); j < Math.min(y + h, height); j++)
      screen.fill(c, j * width + x0, j * width + x1);
  }
  function text(str, center, y, c, size = 1) {
    let x = Math.floor(center - ((str.length * 6 - 1) * size) / 2);
    for (const ch of str) {
      const offset = alphabet.indexOf(ch) * 7;
      if (offset >= 0)
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 5; j++)
            if (font[offset + i] & (16 >> j)) box(x + j * size, y + i * size, size, size, c);
      x += 6 * size;
    }
  }
  return { screen, show, box, text };
}

// Cut the slant, bevels and chrome reflections one scanline at a time.
function logo(box) {
  const chrome = [15, 11, 3, 9, 1, 15, 13, 5, 4, 12, 14].flatMap((color, i) =>
    Array([2, 4, 6, 4, 4, 2, 3, 9, 4, 4, 2][i]).fill(color),
  );
  for (let depth = 6; depth >= 0; depth--) {
    for (let i = 0; i < 44; i++) {
      const y = 24 + i + depth;
      const x = 58 + Math.floor((44 - i) * 0.34);
      const shade = chrome[i];
      const bar = (start, end) => {
        const w = end - start;
        if (w <= 0) return;
        if (depth) box(x + start - 2, y - 2, w + 4, 5, depth > 4 ? 0 : 1);
        else {
          box(x + start, y, w, 1, shade);
          box(x + start, y, 2, 1, 15);
          box(x + end - 2, y, 2, 1, 8);
        }
      };
      const v = Math.floor(i * 0.36);
      bar(v, v + 15);
      bar(34 - v, 49 - v);
      const bevel = Math.max(0, 7 - Math.min(i, 43 - i));
      if (i < 10 || i >= 34) bar(53 + bevel, 98 - bevel);
      else {
        bar(53, 66);
        bar(85, 98);
      }
      bar(104, i < 33 ? 119 : 144);
      if (i < 11) bar(135, 184);
      else bar(152, 167);
    }
  }
  // Lightning through the counter of the O.
  for (let i = 0; i < 71; i++) {
    const a = i < 40 ? 158 - Math.floor(i * 1.04) : 138 - Math.floor((i - 40) * 0.78);
    const b = i < 32 ? 177 - Math.floor(i * 1.19) : 158 - Math.floor((i - 32) * 1.13);
    const w = Math.max(1, b - a);
    box(a - 2, i + 10, w + 4, 1, 0);
    box(a, i + 10, w, 1, 14);
    box(a, i + 10, 1, 1, 15);
    box(a + w - 1, i + 10, 1, 1, 6);
  }
}

function scenery(box, title) {
  const horizon = title ? 126 : 181;
  for (let i = 0; i < 110; i++) box((i * 73) % 320, (i * 37 + i * i * 3) % horizon, 1, 1, i % 7 ? 1 : 9);
  if (title) {
    // Halftone bands, then a striped solar disc behind the power station.
    for (let y = 65; y < horizon; y++) {
      box(0, y, width, 1, y < 78 ? 0 : y < 98 ? 1 : 5);
      if (y < 78 || (y >= 90 && y < 98))
        for (let x = y % 2; x < width; x += 2) box(x, y, 1, 1, y < 78 ? 1 : 5);
      const h = horizon - y;
      if (h >= 49 || (h < 32 && h % 6 < 2)) continue;
      const r = Math.round(Math.sqrt(49 * 49 - h * h) * 1.16);
      box(160 - r, y, r * 2, 1, h > 39 ? 14 : h > 22 ? 12 : 4);
    }
  }
  for (let layer = 0; layer <= 1; layer++) {
    for (let i = 0; i < 26; i++) {
      const x = 13 * i - 5 * layer,
        h = ((i * i * 3 + i * 5 + layer * 7) % 23) + Math.floor(Math.abs(x - 160) / 10);
      const y = horizon - h + layer * 6;
      box(x, y, 13, h, layer ? 0 : 1);
      box(x + 2, y - 4, 9, 4, layer ? 0 : 1);
      for (let j = y + 2; j < horizon - 1; j += 4)
        for (let k = 2; k < 12; k += 3)
          if ((k * j + x) % 7 < 3) box(x + k, j, 1, 2, layer ? 1 : title ? 9 : 0);
    }
  }
  if (!title) return;
  for (const x of [30, 290]) {
    for (let i = 0; i < 64; i++) {
      const w = 2 + Math.floor((i * i) / 320);
      box(x - w, 64 + i, 2, 1, 0);
      box(x + w, 64 + i, 2, 1, 0);
      box(x + Math.sin(i * 0.26) * w, 64 + i, 2, 1, 0);
      if (i % 11 === 5 && i < 32) box(x - 15, 64 + i, 32, 3, 0);
    }
    for (let i = 0; i < 32; i++)
      for (let dy = 0; dy < 3; dy++)
        box(x + (x < 160 ? -i : i), 70 + dy * 11 + Math.sin(i * 0.09) * 5, 1, 1, 0);
    box(x, 59, 2, 8, 0);
    box(x - 1, 58, 4, 2, 12);
  }
  logo(box);
}

export function createGame(canvas, decoded, fx = () => {}) {
  if (decoded.length !== payload.length || header.some((v, i) => decoded[i] !== v))
    throw new Error('Unrecognized Volt file');
  const end = header.length + rows * columns;
  const level = decoded.slice(header.length, end);
  for (let i = 0; i < level.length; i += columns) {
    const row = level.slice(i, i + columns);
    if (row.some((c) => c > 2) || row.filter((c) => c === 2).length !== 1)
      throw new Error('Invalid Volt fuse panel');
  }
  const { screen, show, box, text } = graphics(canvas, decoded.subarray(end));
  scenery(box, true);
  const title = screen.slice();
  screen.fill(0);
  scenery(box, false);
  const grid = screen.slice();
  let state = 'title',
    score = 0,
    best = 0,
    heldLast = false,
    time = 0;
  let cells, paddle, x, y, vx, vy, speed, lives, fuses, delay, arc;
  const sparks = [],
    trail = [];
  function burst(px, py, color) {
    for (let i = 0; i < 12; i++)
      sparks.push({
        x: px,
        y: py,
        vx: Math.sin(i * 2.7) * 63,
        vy: Math.cos(i * 2.7) * 54 - 22,
        color: i % 3 ? color : 15,
        life: 0.18 + (i % 5) * 0.05,
      });
  }
  function serve() {
    x = paddle;
    y = paddleY - radius - 1;
    vx = x > 160 ? -54 : 54;
    vy = -Math.sqrt(speed * speed - vx * vx);
    trail.length = 0;
  }
  function start() {
    state = 'flying';
    score = 0;
    lives = 3;
    paddle = 160;
    speed = 116;
    cells = level.slice();
    fuses = rows;
    delay = 0;
    arc = null;
    sparks.length = 0;
    serve();
    fx('start');
  }
  function strike(i, bx, by) {
    if (cells[i] === 2) {
      const start = i - (i % columns);
      cells.fill(0, start, start + columns);
      fuses--;
      score += 250;
      arc = { y: by + 5, life: 0.25 };
      for (let j = 0; j < columns; j += 2) burst(30 + j * 26, by + 5, 14);
      if (!fuses) state = 'clear';
      fx(fuses ? 'point' : 'win');
    } else {
      cells[i] = 0;
      score += 25;
      burst(bx + 12, by + 5, 11);
      fx('hit');
    }
    best = Math.max(score, best);
  }
  function move(dt) {
    const oldX = x,
      oldY = y;
    x += vx * dt;
    y += vy * dt;
    if (x < left + radius || x > right - radius) {
      x = clamp(x, left + radius, right - radius);
      vx = -vx;
      fx('wall');
    }
    if (y < top + radius) {
      y = top + radius;
      vy = Math.abs(vy);
      fx('wall');
    }
    if (oldY + radius <= paddleY && y + radius >= paddleY && Math.abs(x - paddle) <= half + radius) {
      y = paddleY - radius;
      const side = clamp((x - paddle) / half, -1, 1);
      speed = Math.min(175, speed + 3);
      vx = speed * (Math.abs(side) < 0.12 ? Math.sign(vx) * 0.15 : side * 0.84);
      vy = -Math.sqrt(speed * speed - vx * vx);
      burst(x, y, 11);
      fx('hit');
    }
    if (y > height) {
      burst(x, paddleY + 10, 12);
      fx('crash');
      lives--;
      if (lives === 0) state = 'crash';
      else delay = 0.85;
      return;
    }
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i]) continue;
      const bx = 18 + (i % columns) * 26,
        by = 36 + Math.floor(i / columns) * 12;
      if (x + radius <= bx || x - radius >= bx + 24 || y + radius <= by || y - radius >= by + 10)
        continue;
      if (oldX + radius <= bx || oldX - radius >= bx + 24) {
        vx = -vx;
        x = oldX;
      } else {
        vy = -vy;
        y = oldY;
      }
      strike(i, bx, by);
      return;
    }
  }
  function update(dt, held = false, axis = 0) {
    time += dt;
    const press = held && !heldLast;
    heldLast = held;
    if (state !== 'flying') {
      if (press) start();
      return;
    }
    if (arc) arc.life -= dt;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += dt * 180;
      p.life -= dt;
      if (p.life <= 0) sparks.splice(i, 1);
    }
    paddle = clamp(paddle + clamp(axis, -1, 1) * 200 * dt, left + half, right - half);
    if (delay > 0) {
      delay = Math.max(0, delay - dt);
      serve();
      if (delay === 0) fx('start');
      return;
    }
    trail.unshift([x, y]);
    if (trail.length > 5) trail.pop();
    // Bound a substep to one pixel, including returns at maximum speed.
    const steps = Math.ceil(speed * dt);
    for (let i = 0; i < steps && state === 'flying' && delay === 0; i++) move(dt / steps);
  }
  function stripe(x, y, w) {
    for (let i = 0; i < 5; i++) for (let j = 0; j < w; j += 10) box(x + j + 4 - i, y + i, 5, 1, 14);
  }
  function prompt(y, str) {
    stripe(35, y + 4, 40);
    stripe(245, y + 4, 40);
    text(str, 160, y, Math.sin(time * 5) > -0.7 ? 15 : 11, 2);
  }
  function titleScreen() {
    screen.set(title);
    for (const dir of [-1, 1]) {
      let last = 58;
      for (let i = 0; i < 35; i++) {
        const d = Math.sin(i * 0.87 + Math.floor(time * 8)) * Math.sin(i * 0.09) * 5;
        const y = Math.round(58 - i * 0.55 + d);
        box(160 + dir * (130 - i), Math.min(y, last), 1, Math.abs(y - last) + 1, i % 5 ? 11 : 15);
        last = y;
      }
    }
    for (let j = 0; j < 20; j++) {
      const x = (j * 31 + Math.floor(time * 28)) % 260;
      box(30 + x, 130 + (j % 3), 6, 1, j % 2 ? 9 : 13);
    }
    box(0, 136, width, 64, 0);
    text('BREAK THE 5 GOLD FUSES', 160, 138, 14);
    prompt(157, 'SPACE OR TAP');
    text('ARROWS OR HOLD EITHER SIDE', 160, 181, 11);
  }
  function rail(x) {
    box(x, top, 12, 164, 1);
    box(x + 1, top, 1, 164, 7);
    box(x + 3, top, 6, 164, 0);
    box(x + 10, top, 1, 164, 3);
    for (let j = 0; j < 8; j++) {
      const y = top + j * 21;
      box(x, y, 12, 3, 7);
      box(x, y + 3, 12, 2, 8);
      box(x + 4, y + 6, 4, 11, 3);
      box(x + 5, y + 6, 2, 11, (Math.floor(time * 8) + j) % 8 === 0 ? 15 : 11);
    }
  }
  function cell(i, c) {
    const row = Math.floor(i / columns);
    const x = 18 + (i % columns) * 26,
      y = 36 + row * 12;
    const dark = c === 2 ? 6 : [4, 5, 1, 3, 2][row];
    const bright = c === 2 ? 14 : [12, 13, 9, 11, 10][row];
    box(x, y, 24, 10, dark);
    box(x, y, 23, 8, bright);
    box(x + 1, y + 1, 22, 1, 15);
    box(x + 1, y + 1, 1, 6, 15);
    box(x + 3, y + 3, 2, 4, dark);
    box(x + 19, y + 3, 2, 4, dark);
    if (c === 2) {
      for (let j = 0; j < 8; j++) {
        const bolt = j < 4 ? 12 - j : 13 - (j - 4);
        box(x + bolt, y + j, 3, 1, 0);
      }
      box(x + 9, y + 3, 7, 2, 0);
      if (Math.sin(time * 9) > 0.5) box(x + 6, y + 1, 2, 6, 15);
    } else {
      box(x + 6, y + 4, 12, 2, dark);
      box(x + 6, y + 6, 12, 1, bright);
    }
  }
  function board() {
    screen.set(grid);
    box(0, 0, width, top, 0);
    box(0, top - 3, width, 1, 7);
    box(0, top - 2, width, 2, 8);
    rail(2);
    rail(306);
    text('SCORE', 50, 8, 11);
    text(padded(score), 90, 8, 15);
    text('FUSES ' + fuses, 161, 8, 14);
    text('BALLS', 226, 8, 11);
    for (let i = 0; i < lives; i++) {
      box(249 + i * 11, 8, 7, 7, 9);
      box(249 + i * 11, 8, 6, 5, 15);
    }
    for (let i = 0; i < cells.length; i++) if (cells[i]) cell(i, cells[i]);
    if (arc?.life > 0) {
      for (let j = left; j < right; j++) {
        const d = Math.sin(j * 0.24 + time * 28) * Math.cos(j * 0.51) * 4;
        box(j, arc.y + d, 1, 3, arc.life > 0.1 ? 14 : 11);
      }
    }
    for (const p of sparks) box(p.x, p.y, 2, 1, p.color);
    for (let i = trail.length - 1; i >= 0; i--)
      box(trail[i][0] - 1, trail[i][1] - 1, 3, 3, i < 2 ? 11 : 9);
    box(x - 3, y - 2, 7, 5, 11);
    box(x - 2, y - 3, 5, 7, 11);
    box(x - 2, y - 2, 5, 5, 15);
    const px = Math.round(paddle) - half;
    box(px, paddleY, 52, 7, 1);
    box(px, paddleY, 52, 2, 15);
    box(px + 3, paddleY + 2, 46, 2, 11);
    box(px + 5, paddleY + 4, 42, 1, 3);
    for (const i of [px, px + 43]) {
      box(i, paddleY - 1, 9, 8, 4);
      box(i + 1, paddleY - 1, 7, 6, 12);
      box(i + 1, paddleY, 7, 1, 14);
    }
    box(0, 186, width, 14, 0);
    stripe(15, 188, 50);
    stripe(255, 188, 50);
    const hint =
      state === 'flying' ? (delay > 0 ? 'RECHARGING' : 'BREAK THE GOLD FUSES') : 'SPACE OR TAP';
    text(hint, 160, 187, delay > 0 ? 14 : 7);
  }
  function render() {
    if (state === 'title') titleScreen();
    else {
      board();
      if (state !== 'flying') {
        box(12, 53, 296, 101, 0);
        box(12, 53, 296, 2, 11);
        box(12, 152, 296, 2, 11);
        text(state === 'clear' ? 'POWER ON' : 'POWER OUT', 160, 66, state === 'clear' ? 10 : 12, 3);
        text('SCORE ' + padded(score) + '   BEST ' + padded(best), 160, 100, 14);
        prompt(121, 'PLAY AGAIN');
      }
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
