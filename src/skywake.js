// SKYWAKE. A compact disk payload supplies the indexed sprites, ten ink
// registers and stage formations. The landscape uses the other 22 registers.
import { createSky, skyPalette } from './skyscape.js';
const inks = [
  '111133',
  '332255',
  '663388',
  'aa2255',
  'ee3355',
  'ff7733',
  'ffcc22',
  'ffff55',
  '33ffff',
  'ddddff',
];
const interceptor = [
  '     11111',
  '     176541111',
  '      15444554111',
  '       144444545511',
  '        1345555555511',
  '        133344455455511    1111111',
  '   11111122222223334444111a999991111',
  '   1aaaaa1aaaaaaaaaaaaaaa199998882211',
  '  1222222222a7777777777aa1988833222a111',
  '  18888999a122222222222222aaaaaaaaaaaaa111',
  '  1aa9999aa144444444444455555555555555555511',
  '  12222222226666666666666666666666555554441',
  '   111111111111222333322a22222222222221111',
  '      1aaa99882222211a199aaa1111111111',
  '      12222222111aaa199aaa11',
  '       1111111aa5555aaaa11',
  '           1aa555545aa11',
  '         1aa554445aa11',
  '       1aa654445aa11',
  '      15554444aa11',
  '     14444455511',
  '     111111111',
];
const wasp = [
  '           111      11',
  '        1114511  11151',
  '     1114555111114551',
  '    1655544155565441',
  '  11654443344443331',
  ' 1764443333333222211',
  '17643332222222345661',
  '17222111112223111111',
  '12119777891122225541',
  '12117888991122356651',
  ' 121111111222311111',
  '  122223344444441',
  '    11155443333551',
  '       114443111551',
  '         114451 111',
  '           1111',
];
const pack = (rows, width) =>
  rows.flatMap((row) =>
    row
      .padEnd(width)
      .replaceAll(' ', '0')
      .match(/../g)
      .map((s) => parseInt(s, 16)),
  );
export const payload = Uint8Array.of(
  83,
  75,
  89,
  1,
  ...inks.flatMap((s) => s.match(/../g).map((n) => parseInt(n, 16))),
  ...pack(interceptor, 44),
  ...pack(wasp, 22),
  // Altitude, vertical excursion and number of ships in a formation.
  114,
  11,
  3,
  69,
  18,
  3,
  160,
  20,
  3,
  102,
  45,
  4,
  50,
  12,
  4,
  175,
  20,
  3,
  117,
  60,
  5,
  96,
  44,
  4,
);
const alphabet = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15],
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
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  Y: [17, 17, 10, 4, 4, 4, 4],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
};
function unpack(bytes) {
  if (bytes.length !== 718 || bytes[0] !== 83 || bytes[1] !== 75 || bytes[2] !== 89 || bytes[3] !== 1)
    throw Error('Invalid Skywake disk');
  const palette = [null];
  for (let i = 4; i < 34; i += 3)
    palette.push(
      '#' + Array.from(bytes.slice(i, i + 3), (v) => v.toString(16).padStart(2, '0')).join(''),
    );
  const pixels = [];
  for (const n of bytes.slice(34, 694)) pixels.push(n >> 4, n & 15);
  if (pixels.some((p) => p > 10)) throw Error('Invalid sprite color');
  return { palette, hero: pixels.slice(0, 968), wasp: pixels.slice(968), stage: bytes.slice(694) };
}

export function createGame(canvas, decoded, fx = () => {}) {
  const { palette: pal, hero, wasp, stage } = unpack(decoded);
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  const background = createSky(canvas);
  const dark = pal[1],
    white = skyPalette[10];
  const box = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  function letters(str, x, y, scale, color) {
    for (const ch of str) {
      alphabet[ch].forEach((bits, j) => {
        for (let i = 0; i < 5; i++)
          if (bits & (16 >> i)) box(x + i * scale, y + j * scale, scale, scale, color);
      });
      x += 6 * scale;
    }
  }
  function text(str, cx, y, size = 1, color = white) {
    const x = cx - ((str.length * 6 - 1) * size) / 2;
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 2],
      [0, 1],
    ])
      letters(str, x + a, y + b, size, dark);
    letters(str, x, y, size, color);
  }
  const glyphs = [
    [63, 127, 96, 62, 3, 127, 126],
    [99, 102, 108, 120, 124, 110, 103],
    [99, 99, 54, 28, 8, 8, 8],
    [99, 99, 107, 107, 127, 119, 99],
    [28, 54, 99, 99, 127, 99, 99],
    [99, 102, 108, 120, 124, 110, 103],
    [127, 127, 96, 126, 96, 127, 127],
  ];
  function title() {
    const shine = [
      white,
      pal[10],
      skyPalette[4],
      skyPalette[2],
      skyPalette[0],
      pal[2],
      pal[1],
      pal[6],
      pal[7],
      pal[8],
      white,
    ];
    for (const pass of [0, 1, 2]) {
      for (let k = 0; k < 7; k++)
        for (let row = 0; row < 42; row++) {
          const bits = glyphs[k][Math.floor(row / 6)];
          for (let col = 0; col < 7; col++)
            if (bits & (64 >> col)) {
              const x = 14 + 40 * k + col * 5 + Math.floor((41 - row) / 3);
              const y = 39 + row;
              if (!pass) box(x - 4, y - 3, 11, 13, dark);
              else if (pass === 1) box(x - 1, y + 1, 7, 5, pal[4]);
              else box(x, y, 5, 1, shine[Math.floor(row / 4)]);
            }
        }
    }
    for (const x of [51, 136, 260]) {
      const r = 2 + Math.floor(2 * Math.sin(t * 5 + x));
      box(x - r, 40, 2 * r + 1, 1, white);
      box(x, 40 - r * 2, 1, r * 4 + 1, white);
    }
  }
  function sprite(pix, w, x, y, s, flash = false) {
    x = Math.round(x - (w * s) / 2);
    y = Math.round(y - ((pix.length / w) * s) / 2);
    for (let i = 0; i < pix.length; i++) {
      const c = pix[i];
      if (c) box(x + (i % w) * s, y + Math.floor(i / w) * s, s, s, flash && c > 1 ? white : pal[c]);
    }
  }
  function jet(x, y, s) {
    for (let i = 0; i < 5; i++) {
      const n = (9 - 2 * Math.abs(i - 2) + Math.floor(Math.sin(t * 34 + i) * 2)) * s;
      box(x - 19 * s - n, y + (i - 3) * s, n, s, [pal[5], pal[6], white, pal[7], pal[5]][i]);
    }
    sprite(hero, 44, x, y, s);
  }
  let state = 'title',
    score = 0,
    record = 0,
    t = 0,
    y,
    v,
    lives,
    prev = false,
    ended = 0;
  let next, group, shots, bolts, enemies, debris, cooldown, shield;
  const heroX = 56;
  function burst(x, y, n) {
    for (let i = 0; i < n; i++)
      debris.push({
        x,
        y,
        vx: Math.cos(i * 2.4) * (30 + i * 3),
        vy: Math.sin(i * 2.4) * (30 + i * 3),
        life: 0.22 + 0.016 * i,
      });
  }
  function damage() {
    if (shield > 0) return;
    shield = 1.6;
    burst(heroX, y, 18);
    if (--lives === 0) {
      state = 'crash';
      ended = t;
      fx('crash');
    } else fx('hit');
  }
  function tick(dt, held) {
    next -= dt;
    shield -= dt;
    cooldown -= dt;
    if (next <= 0 && group < stage.length) {
      const n = stage[group + 2];
      for (let i = 0; i < n; i++)
        enemies.push({
          x: 338 + i * 36,
          base: stage[group],
          amp: stage[group + 1],
          phase: i * 0.42,
          fire: i === 0 && group >= 3,
        });
      group += 3;
      next = n * 0.4 + 1.6;
    }
    if (group === stage.length && !enemies.length) {
      if (next <= 0) {
        group += 3;
        enemies.push({ x: 370, y: 120, base: 117, amp: 68, phase: 0, hp: 18, fireAt: 1, hit: 0 });
      }
    } else if (group > stage.length && !enemies.length) {
      state = 'clear';
      ended = t;
      return;
    }
    v += ((held ? -121 : 121) - v) * (1 - Math.exp(-11 * dt));
    y = Math.min(209, Math.max(34, y + dt * v));
    if (cooldown <= 0) {
      shots.push({ x: 74, y });
      cooldown = 0.19;
      fx('laser');
    }
    for (const b of shots) b.x += dt * 244;
    for (const b of bolts) {
      b.x -= dt * 90;
      b.y += dt * b.vy;
      if (Math.abs(b.x - heroX) < 13 && Math.abs(b.y - y) < 7) {
        damage();
        b.x = -99;
      }
    }
    for (const e of enemies) {
      const boss = !!e.hp;
      e.x = boss ? Math.max(259, e.x - dt * 50) : e.x - dt * 81;
      e.y = e.base + e.amp * Math.sin(t * (boss ? 1.82 : 2.4) + e.phase);
      if (boss) {
        e.hit -= dt;
        e.fireAt -= dt;
      }
      if ((e.fire && e.x < 219) || (boss && e.fireAt <= 0)) {
        e.fire = false;
        e.fireAt = 0.93;
        bolts.push({ x: e.x - 9, y: e.y, vy: Math.max(-52, Math.min(52, (y - e.y) * 0.55)) });
      }
      for (const b of shots)
        if (Math.abs(e.x - b.x) < (boss ? 28 : 12) && Math.abs(e.y - b.y) < (boss ? 20 : 8)) {
          b.x = 999;
          if (boss && --e.hp) {
            e.hit = 0.08;
            burst(e.x - 22, b.y, 6);
            fx('hit');
            continue;
          }
          burst(e.x, e.y, boss ? 38 : 14);
          score += boss ? 2000 : 100;
          record = Math.max(score, record);
          e.x = -99;
          fx('point');
          break;
        }
      if (Math.abs(e.x - heroX) < 20 && Math.abs(e.y - y) < 12) {
        damage();
        e.x = -99;
      }
    }
    enemies = enemies.filter((e) => e.x > -44);
    bolts = bolts.filter((b) => b.x > 0);
    shots = shots.filter((b) => b.x < 328);
  }
  function update(dt, held) {
    if (held && !prev && (state === 'title' || (state !== 'flying' && t - ended > 0.38))) {
      state = 'flying';
      score = group = cooldown = v = 0;
      lives = 3;
      y = 114;
      next = 0.12;
      shield = 0.55;
      shots = [];
      bolts = [];
      debris = [];
      enemies = [];
      fx('start');
    }
    prev = held;
    for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 100) {
      const d = Math.min(left, 1 / 100);
      t += d;
      if (state === 'flying') tick(d, held);
      if (debris)
        for (const p of debris) {
          p.x += d * p.vx;
          p.y += d * p.vy;
          p.vy += 150 * d;
          p.life -= d;
        }
    }
    if (debris) debris = debris.filter((p) => p.life > 0);
  }
  function render() {
    background(t);
    if (state === 'title') {
      title();
      jet(146, 139 + Math.sin(t * 3) * 4, 3);
      text('PRESS FIRE', 160, 201, 2, Math.sin(t * 4) > 0 ? pal[8] : white);
      return;
    }
    for (const b of shots) {
      box(b.x - 8, b.y - 2, 12, 4, pal[2]);
      box(b.x - 8, b.y - 1, 13, 2, pal[9]);
      box(b.x, b.y - 1, 5, 2, white);
    }
    for (const e of enemies) {
      sprite(wasp, 22, e.x, e.y, e.hp ? 3 : 1, e.hit > 0);
      if (e.hp) {
        box(e.x - 19, e.y - 30, 38, 5, dark);
        box(e.x - 18, e.y - 29, e.hp * 2, 3, pal[5]);
      }
    }
    for (const b of bolts) {
      box(b.x - 3, b.y - 3, 7, 7, pal[1]);
      box(b.x - 2, b.y - 2, 5, 5, pal[5]);
      box(b.x - 1, b.y - 1, 3, 3, pal[8]);
    }
    for (const p of debris) box(p.x, p.y, 3, 3, pal[5 + (Math.floor(p.life * 18) % 4)]);
    if (state === 'flying' && (shield <= 0 || Math.floor(t * 14) % 2)) jet(heroX, y, 1);
    text(String(score).padStart(6, '0'), 66, 12, 2);
    for (let i = 0; i < lives; i++) {
      const x = 239 + i * 17;
      box(x, 14, 15, 9, dark);
      box(x + 2, 16, 11, 5, pal[5]);
      box(x + 2, 16, 11, 2, white);
    }
    if (state !== 'flying') {
      box(65, 75, 190, 92, dark);
      box(67, 77, 186, 88, pal[2]);
      box(68, 78, 184, 86, dark);
      text(state === 'crash' ? 'GAME OVER' : 'SKY CLEAR', 160, 88, 3, pal[7]);
      text('BEST ' + record, 160, 117, 2, pal[9]);
      text('PRESS FIRE', 160, 143, 2);
    }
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
      return record;
    },
  };
}
