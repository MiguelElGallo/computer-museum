// An original, mouse-driven System 7 exhibit. Coordinates and hit regions are
// in the Performa display's 640 × 480 raster, independent of the CRT projection.
const ink = '#12121c',
  paper = '#fff',
  chrome = '#d7d7df',
  shade = '#91919c';
const colors = [
  ink,
  paper,
  '#e63741',
  '#ff902e',
  '#fcdc26',
  '#27ab50',
  '#227ce0',
  '#8e36bd',
  '#31285b',
  '#574c91',
  '#8575be',
  '#df94bf',
  '#ffb290',
  '#ffdc89',
  '#fff3c9',
  '#241e4b',
  '#f37876',
  '#597ac4',
  '#61add0',
  '#a8ddee',
];

// Draw the sample picture directly in the same indexed paint buffer that
// receives brush strokes. Undoing the first stroke restores every pixel.
const W = 180,
  H = 110;
function landscape() {
  const pixels = new Uint8Array(W * H);
  const dot = (x, y, color) => {
    if (x >= 0 && x < W && y >= 0 && y < H) pixels[y * W + x] = color;
  };
  let seed = 92;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // Violet sky and reflected sunset, with alternating dithered bands.
      const blend = ((x + y) & 1) * 3;
      let c =
        y < 64
          ? [9, 10, 11, 16, 12, 13][Math.min(5, Math.floor((y + blend) / 10))]
          : [19, 18, 17, 9, 8][Math.floor((y - 64 + blend) / 10)];
      if ((x - 119) ** 2 + (y - 38) ** 2 < 18 ** 2) c = 14;
      if (y >= 64) {
        if (noise() < 0.065) c = c === 8 ? 9 : 19;
        if (Math.abs(x - 119) < 19 - (y - 64) * 0.3 + noise() * 10 && noise() > 0.4)
          c = noise() > 0.45 ? 13 : 12;
      }
      dot(x, y, c);
    }
  for (const [x, y, length] of [
    [4, 21, 45],
    [8, 23, 22],
    [74, 28, 44],
    [112, 41, 38],
    [146, 22, 22],
    [150, 20, 28],
  ]) {
    for (let i = 0; i < length; i++) dot(x + i, y, 13);
  }
  // The mountains use two different slopes on the sunlit and shaded sides.
  for (const [peak, top, light, dark] of [
    [93, 34, 11, 10],
    [156, 31, 11, 10],
    [58, 14, 10, 9],
    [24, 27, 9, 8],
    [182, 35, 9, 8],
  ]) {
    for (let x = 0; x < W; x++) {
      const dx = x - peak,
        ridge = Math.floor(top + Math.abs(dx) * (dx < 0 ? 0.94 : 0.75) + noise() * 2);
      for (let y = ridge; y < 64; y++) {
        const east = dx + (y - ridge) * 0.32 + Math.sin(y * 0.62) * 2 > 0;
        const snow = y - ridge < (48 - top) * 0.34 - Math.abs(dx) * 0.44 + noise() * 3;
        dot(x, y, snow ? (east ? 14 : 19) : east ? light : dark);
      }
    }
  }
  function pine(x, y, height, c) {
    for (let i = 0; i < height; i++) {
      const r = Math.floor(i * (i % 4 === 0 ? 0.12 : 0.22));
      for (let dx = -r; dx <= r; dx++) dot(x + dx, y - height + i, c);
    }
    for (let j = 0; j < 3; j++) dot(x, y + j, c);
  }
  for (let x = 0; x < W; x++) {
    const trees = Math.abs(x - 103) / 6;
    for (let y = 0; y < trees; y++) dot(x, 63 - y, 8);
    if (x % 2 === 0) pine(x, 62 - Math.floor(trees), Math.floor(noise() * trees * 0.72) + 2, 8);
    const bank = Math.floor(110 - Math.max(0, 51 - x, x - 133) * 0.55 + noise() * 2);
    for (let y = bank; y < 110; y++) dot(x, y, 15);
    if (x % 5 === 0) pine(x, bank, Math.floor((110 - bank) * noise() * 1.8), 15);
  }
  pine(21, 96, 59, 15);
  pine(39, 107, 48, 15);
  pine(157, 100, 44, 15);
  pine(169, 94, 58, 15);
  // A single red-hulled boat in the warmer reflection.
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < y * 0.58; x++) dot(107 - x, 55 + y, 14);
    for (let x = 0; x < (y - 5) * 0.51; x++) dot(110 + x, 55 + y, 2);
    dot(108, 55 + y, 8);
  }
  for (let y = 0; y < 4; y++) for (let x = 94 + y; x < 121 - y; x++) dot(x, 76 + y, y === 0 ? 2 : 15);
  return pixels;
}

const windows = {
  launcher: ['Launcher', 24, 53, 120, 362],
  paint: ['Paint', 155, 72, 390, 328],
  calculator: ['Calculator', 218, 74, 264, 338],
  about: ['About This Macintosh', 166, 134, 370, 211],
  disk: ['Macintosh HD', 162, 104, 371, 202],
  trash: ['Trash', 204, 155, 255, 124],
};
const apps = ['paint', 'calculator', 'about', 'disk'];
const shortcuts = ['Paint', 'Calculator', 'About', 'Hard Disk'];
const buttons = [
  ['C', '+/-', '%', '/'],
  ['7', '8', '9', '*'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['0', '.', '⌫', '='],
].flat();
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

function calculator() {
  let value = '0',
    left,
    op,
    fresh = true;
  function show(n) {
    value = Number.isFinite(n) ? String(Number(n.toPrecision(12))) : 'Error';
    fresh = true;
  }
  function press(key) {
    if (key === 'C' || value === 'Error') {
      value = '0';
      left = op = null;
      fresh = true;
    }
    if (/^[0-9.]$/.test(key)) {
      if (fresh) value = '0';
      fresh = false;
      if (value.length >= 14 || (key === '.' && value.includes('.'))) return;
      value = value === '0' && key !== '.' ? key : value + key;
    } else if (key === '⌫') {
      if (!fresh) value = value.slice(0, -1).replace(/^-$/, '') || '0';
    } else if (key === '+/-' || key === '%') {
      // Percent is relative to the first operand for sums and differences.
      const base = op === '+' || op === '-' ? left : 1;
      show(key === '+/-' ? -Number(value) : (Number(value) * base) / 100);
      if (op) fresh = false;
    } else if (['+', '-', '*', '/', '='].includes(key)) {
      if (op && (!fresh || key === '=')) {
        const right = Number(value);
        show({ '+': left + right, '-': left - right, '*': left * right, '/': left / right }[op]);
      }
      op = key === '=' || value === 'Error' ? null : key;
      left = Number(value);
      fresh = true;
    }
  }
  return {
    press,
    get value() {
      return value;
    },
  };
}

export function createDesktop() {
  const calc = calculator(),
    picture = landscape(),
    undo = [];
  const panes = Object.fromEntries(
    Object.entries(windows).map(([id, [title, x, y, w, h]]) => [id, { title, x, y, w, h }]),
  );
  const order = ['launcher', 'paint'];
  const active = () => order.at(-1) || 'finder';
  const open = (id) => {
    close(id);
    order.push(id);
  };
  function close(id) {
    if (order.includes(id)) order.splice(order.indexOf(id), 1);
  }
  const pointer = { x: 401, y: 329 };
  const labels = new Map();
  let pattern;
  let drag = null,
    menu = null,
    swatch = 2,
    dirty = false,
    repaint = true,
    buffer;
  function remember() {
    undo.push({ data: picture.slice(), dirty });
    if (undo.length > 16) undo.shift();
    dirty = true;
  }
  function revert() {
    const snapshot = undo.pop();
    if (snapshot) {
      picture.set(snapshot.data);
      dirty = snapshot.dirty;
    }
  }
  function clear() {
    remember();
    picture.fill(1);
  }
  function stroke(x, y) {
    const { x: ox, y: oy } = panes.paint;
    const px = Math.floor((x - ox - 15) / 2);
    const py = Math.floor((y - oy - 44) / 2);
    if (px < 0 || px >= W || py < 0 || py >= H) {
      // Pointer capture continues outside the picture. Start a fresh segment
      // on re-entry so the brush doesn't draw along the window border.
      drag.px = drag.py = null;
      return;
    }
    const dx = px - (drag.px ?? px),
      dy = py - (drag.py ?? py);
    const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
    for (let i = 0; i <= steps; i++) {
      const u = px - Math.round((i * dx) / steps),
        v = py - Math.round((i * dy) / steps);
      for (let j = Math.max(v - 1, 0); j <= Math.min(v + 1, H - 1); j++) {
        picture.fill(swatch, j * W + Math.max(0, u - 1), j * W + Math.min(W, u + 2));
      }
    }
    drag.px = px;
    drag.py = py;
  }

  // The same layout generates drawing commands and pointer targets. A hit
  // passes through overlapping windows in their inverse drawing order.
  function layout(ctx) {
    const targets = [];
    let inMenu = false;
    const hit = (x, y, w, h, action) => targets.push({ x, y, w, h, action, inMenu });
    function box(x, y, w, h, c = ink) {
      if (!ctx) return;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    }
    function frame(x, y, w, h, c = paper) {
      box(x, y, w, h);
      box(x + 1, y + 1, w - 2, h - 2, c);
    }
    function text(str, x, y, align = 'center', size = 15, color = ink, bold = true) {
      if (!ctx) return;
      ctx.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif';
      // Map glyph edges to four coverage levels so text antialiasing cannot
      // exhaust the indexed display palette. Cache the small label bitmaps.
      if (!ctx.drawImage || !buffer) {
        ctx.fillText(str, x, y);
        return;
      }
      const key = ctx.font + '|' + color + '|' + str;
      let image = labels.get(key);
      if (!image) {
        image = surface(ctx, Math.ceil(ctx.measureText(str).width) + 4, size * 2);
        const pen = image.getContext('2d', { willReadFrequently: true });
        pen.font = ctx.font;
        pen.fillStyle = color;
        pen.textBaseline = 'middle';
        pen.fillText(str, 2, size);
        const raster = pen.getImageData(0, 0, image.width, image.height);
        for (let i = 3; i < raster.data.length; i += 4)
          raster.data[i] = Math.round(raster.data[i] / 85) * 85;
        pen.putImageData(raster, 0, 0);
        if (labels.size >= 96) labels.delete(labels.keys().next().value);
        labels.set(key, image);
      }
      const offset =
        align === 'left' ? 2 : align === 'right' ? image.width - 2 : Math.round(image.width / 2);
      ctx.drawImage(image, x - offset, y - size);
    }
    function bevel(x, y, w, h) {
      frame(x, y, w, h, shade);
      box(x + 1, y + 1, w - 4, h - 4, paper);
      box(x + 3, y + 3, w - 6, h - 6, chrome);
    }
    function badge(x, y) {
      box(x + 8, y, 4, 2, '#44a44a');
      box(x + 7, y + 2, 3, 2, '#44a44a');
      ['#44a44a', '#ffbd27', '#ff7e0b', '#e24438', '#a642a6', '#358ce1'].forEach((c, i) => {
        const inset = [2, 0, 0, 0, 1, 3][i];
        box(x + inset, y + 5 + i * 2, 15 - inset * 2 - (i === 1 || i === 2 ? 3 : 0), 2, c);
      });
    }
    function icon(id, x, y) {
      if (id === 'paint') {
        frame(x - 20, y - 16, 40, 32);
        frame(x - 16, y - 12, 32, 24, colors[17]);
        box(x + 5, y - 9, 7, 7, colors[4]);
        for (let i = 0; i < 14; i++) box(x - 14, y + 10 - i, Math.floor((14 - i) * 1.6), 1, colors[5]);
        for (let i = 0; i < 22; i++) {
          box(x + i - 3, (y + 11 - i * 1.35) | 0, 6, 5);
          box(x + i - 2, (y + 12 - i * 1.35) | 0, 4, 3, colors[3]);
        }
        frame(x - 9, y + 8, 9, 9, colors[2]);
      } else if (id === 'calculator') {
        bevel(x - 15, y - 20, 31, 41);
        frame(x - 10, y - 15, 21, 9, '#a4bf9e');
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 3; i++)
            frame(x - 10 + i * 7, y - 3 + j * 7, 6, 6, i === 2 ? colors[3] : paper);
      } else if (id === 'disk') {
        for (let i = 0; i < 16; i++)
          box(x - 20 + (i >> 2), y - i, 41 - 2 * (i >> 2), 1, i === 15 ? ink : shade);
        for (let i = 1; i < 15; i++)
          box(x - 19 + (i >> 2), y - i, 39 - 2 * (i >> 2), 1, i < 3 ? paper : chrome);
        bevel(x - 21, y, 43, 14);
        box(x - 13, y + 6, 10, 2, shade);
        box(x + 9, y + 5, 5, 4, colors[5]);
      } else if (id === 'trash') {
        frame(x - 16, y - 14, 32, 32, chrome);
        for (let i = -11; i < 14; i += 5) box(x + i, y - 10, 2, 25, shade);
        frame(x - 6, y - 22, 12, 5);
        bevel(x - 19, y - 18, 38, 7);
      } else {
        frame(x - 15, y - 21, 31, 38, chrome);
        frame(x - 12, y - 17, 25, 20, ink);
        box(x - 10, y - 15, 21, 16, paper);
        box(x - 6, y - 12, 2, 4);
        box(x + 4, y - 12, 2, 4);
        box(x - 5, y - 5, 10, 1);
        box(x - 6, y - 7, 1, 2);
        box(x + 5, y - 7, 1, 2);
        box(x + 2, y + 8, 10, 2);
        box(x - 11, y + 7, 4, 5, colors[2]);
        box(x - 13, y + 17, 27, 4);
      }
    }
    function shortcut(id, label, x, y) {
      bevel(x, y, 100, 76);
      icon(id, x + 50, y + 30);
      text(label, x + 50, y + 61);
      hit(x, y, 100, 76, () => open(id));
    }
    function paint(x, y) {
      frame(x + 14, y + 43, 362, 222);
      if (ctx) {
        for (let i = 0; i < picture.length;) {
          const start = i,
            color = picture[i++],
            end = start - (start % W) + W;
          while (i < end && picture[i] === color) i++;
          box(
            x + 15 + 2 * (start % W),
            y + 44 + 2 * Math.floor(start / W),
            (i - start) * 2,
            2,
            colors[color],
          );
        }
      }
      hit(x + 15, y + 44, 360, 220, (mx, my) => {
        remember();
        drag = { stroke: true };
        stroke(mx, my);
      });
      for (let i = 0; i < 8; i++) {
        const sx = x + 16 + i * 28;
        if (i === swatch) frame(sx - 2, y + 276, 28, 35, ink);
        frame(sx, y + 278, 24, 31);
        box(sx + 2, y + 280, 20, 27, colors[i]);
        hit(sx - 2, y + 274, 28, 40, () => (swatch = i));
      }
      for (const [i, name] of ['Undo', 'Clear'].entries()) {
        const xx = x + 246 + i * 68;
        bevel(xx, y + 276, 62, 35);
        text(name, xx + 31, y + 294, 'center', 15, i || undo.length ? ink : shade);
        hit(xx, y + 273, 62, 41, i ? clear : revert);
      }
    }
    function contents(id, x, y, w) {
      if (id === 'launcher') {
        apps.forEach((item, i) => shortcut(item, shortcuts[i], x + 10, y + 30 + i * 82));
      } else if (id === 'paint') paint(x, y);
      else if (id === 'calculator') {
        frame(x + 12, y + 36, w - 24, 46, '#e1ead5');
        text(calc.value, x + w - 23, y + 60, 'right', calc.value.length > 13 ? 18 : 24);
        buttons.forEach((key, i) => {
          const u = x + 12 + 60 * (i % 4),
            v = y + 91 + 47 * Math.floor(i / 4);
          bevel(u, v, 58, 44);
          if (i % 4 === 3) box(u + 3, v + 3, 52, 38, '#ffcb83');
          text({ '/': '÷', '*': '×' }[key] || key, u + 29, v + 23, 'center', 21);
          hit(u, v, 58, 44, () => calc.press(key));
        });
      } else if (id === 'about') {
        icon('about', x + 43, y + 70);
        text('Macintosh Performa 400', x + 80, y + 56, 'left', 19);
        text('System 7.0.1P', x + 81, y + 82, 'left', 16, ink, false);
        box(x + 15, y + 110, w - 30, 1);
        for (const [i, s] of [
          'Motorola 68030 at 16 MHz',
          '4 MB memory     •     80 MB SCSI disk',
          '640 × 480     •     256 colors',
        ].entries())
          text(s, x + 25, y + 134 + i * 27, 'left', 16, ink, false);
      } else if (id === 'disk') {
        text('3 items', x + 18, y + 42, 'left', 14, ink, false);
        text('80 MB disk', x + w - 18, y + 42, 'right', 14, ink, false);
        box(x + 1, y + 57, w - 2, 1);
        ['launcher', 'paint', 'calculator'].forEach((item, i) =>
          shortcut(item, panes[item].title, x + 19 + i * 116, y + 87),
        );
      } else {
        icon('trash', x + 44, y + 73);
        text('Trash is empty.', x + 79, y + 75, 'left', 17);
      }
    }
    function pane(id) {
      const { x, y, w, h, title } = panes[id];
      box(x + 2, y + 2, w, h);
      frame(x, y, w, h, id === 'paint' || id === 'calculator' || id === 'launcher' ? chrome : paper);
      hit(x, y, w, h, () => open(id));
      contents(id, x, y, w);
      box(x + 1, y + 1, w - 2, 22, paper);
      box(x, y + 23, w, 1);
      const center = x + (w >> 1) + 7;
      if (active() === id) {
        for (let i = 0; i < 6; i++) box(x + 5, y + 4 + i * 3, w - 10, 1);
        if (ctx) ctx.font = 'bold 15px Arial, sans-serif';
        const span = Math.ceil(ctx?.measureText?.(title).width || title.length * 8);
        box(center - Math.ceil(span / 2) - 5, y + 2, span + 10, 20, paper);
      }
      text(title, center, y + 13);
      box(x + 5, y + 2, 19, 20, paper);
      frame(x + 8, y + 5, 14, 14);
      hit(x, y, w, 24, (mx, my) => (drag = { id, dx: mx - x, dy: my - y }));
      hit(x, y, 28, 24, () => close(id));
    }
    if (ctx) {
      // Repeat a two-pixel tile so dragging windows stays cheap on touch screens.
      if (!pattern && ctx.createPattern) {
        const tile = surface(ctx, 2, 2);
        const pen = tile.getContext('2d');
        pen.fillStyle = '#a6a8b2';
        pen.fillRect(0, 0, 2, 2);
        pen.fillStyle = '#686974';
        pen.fillRect(0, 0, 1, 1);
        pen.fillRect(1, 1, 1, 1);
        pattern = ctx.createPattern(tile, 'repeat');
      }
      box(0, 0, 640, 480, pattern || '#a6a8b2');
    }
    for (const [id, y] of [
      ['disk', 57],
      ['trash', 418],
    ]) {
      const width = id === 'disk' ? 87 : 56;
      icon(id, 592, y);
      box(592 - Math.floor(width / 2), y + 24, width, 20, paper);
      text(panes[id].title, 592, y + 35, 'center', 12, ink, false);
      hit(530, y - 24, 108, 70, () => open(id));
    }
    for (const id of order) pane(id);
    const tools = [
      [
        '',
        42,
        [
          ['About This Macintosh', () => open('about')],
          ['Calculator', () => open('calculator')],
          ['Launcher', () => open('launcher')],
        ],
      ],
      [
        'File',
        53,
        [
          [
            'New Picture',
            () => {
              open('paint');
              clear();
            },
          ],
          [
            'Restore Picture',
            () => {
              open('paint');
              remember();
              picture.set(landscape());
              dirty = false;
            },
          ],
          ['Close Window', () => close(active())],
        ],
      ],
      [
        'Edit',
        55,
        [
          [
            'Undo',
            () => {
              open('paint');
              revert();
            },
          ],
          [
            'Clear Picture',
            () => {
              open('paint');
              clear();
            },
          ],
        ],
      ],
      ['Window', 83, ['launcher', ...apps].map((id) => [panes[id].title, () => open(id)])],
    ];
    frame(-1, -1, 642, 26);
    inMenu = true;
    let mx = 0;
    for (const [name, width, items] of tools) {
      const start = mx;
      if (name === menu) {
        box(mx, 0, width, 24);
        const top = 25;
        box(mx + 1, top + 2, 203, items.length * 32 + 4);
        frame(mx, top, 202, items.length * 32 + 4);
        items.forEach(([label, run], i) => {
          text(label, mx + 14, top + 18 + i * 32, 'left');
          hit(start, top + 2 + i * 32, 202, 32, () => {
            menu = null;
            run();
          });
        });
      }
      if (name) text(name, mx + Math.round(width / 2), 13, 'center', 16, menu === name ? paper : ink);
      else badge(mx + 14, 3);
      hit(start, 0, width, 26, () => (menu = menu === name ? null : name));
      mx += width;
    }
    const now = active();
    const label = now === 'calculator' ? 'Calculator' : now === 'paint' ? 'Paint' : 'Finder';
    const right = label === 'Calculator' ? 505 : 547;
    text(label, right + 15, 13, 'left');
    badge(right - 15, 3);
    hit(right - 25, 0, 665 - right, 25, () => (menu = menu === 'Window' ? null : 'Window'));
    return targets;
  }

  function handle(type, x, y) {
    pointer.x = Math.round(x);
    pointer.y = Math.round(y);
    if (type === 'leave' || type === 'cancel') {
      pointer.x = -32;
      drag = null;
      return;
    }
    if (type === 'down') {
      drag = null;
      const targets = layout(null);
      const target = targets
        .reverse()
        .find((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
      if (menu !== null && !target?.inMenu) menu = null;
      else if (target) {
        for (const id of [...order].reverse()) {
          const p = panes[id];
          if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h && menu === null) {
            open(id);
            break;
          }
        }
        target.action(x, y);
      }
      repaint = true;
    } else if (drag && (type === 'move' || type === 'up')) {
      if (drag.stroke) stroke(x, y);
      else {
        const pane = panes[drag.id];
        pane.x = clamp(Math.round(x - drag.dx), 0, 640 - pane.w - 2);
        pane.y = clamp(Math.round(y - drag.dy), 25, 480 - pane.h - 2);
      }
      repaint = true;
      if (type === 'up') drag = null;
    }
  }

  function key(key) {
    if (key === 'Escape') {
      if (menu === null && !order.length) return false;
      drag = null;
      if (menu !== null) menu = null;
      else close(active());
    } else if (active() === 'calculator' && /^(?:[0-9+*.=/%-]|Enter|Backspace|Delete|c|C)$/.test(key)) {
      calc.press({ Enter: '=', Backspace: '⌫', Delete: 'C', c: 'C' }[key] || key);
    } else return false;
    repaint = true;
    return true;
  }
  function surface(ctx, w, h) {
    const canvas =
      ctx.canvas?.ownerDocument?.createElement('canvas') ??
      (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : null);
    if (canvas) {
      canvas.width = w;
      canvas.height = h;
    }
    return canvas;
  }
  function draw(ctx) {
    buffer ??= surface(ctx, 640, 480)?.getContext('2d');
    if (repaint || !buffer) {
      layout(buffer || ctx);
      repaint = false;
    }
    if (buffer) ctx.drawImage(buffer.canvas, 0, 0);
    if (pointer.x < 0) return;
    for (const [i, bits] of arrow.entries()) {
      for (let j = 0; j < bits.length; j++)
        if (bits[j] !== '.') {
          ctx.fillStyle = bits[j] === '+' ? paper : ink;
          ctx.fillRect(pointer.x + j, pointer.y + i, 1, 1);
        }
    }
  }
  return {
    draw,
    pointer: handle,
    key,
    get active() {
      return active();
    },
    get result() {
      return calc.value;
    },
    get dirty() {
      return dirty;
    },
  };
}

const arrow = [
  '++',
  '+#+',
  '+##+',
  '+###+',
  '+####+',
  '+#####+',
  '+######+',
  '+#######+',
  '+########+',
  '+#########+',
  '+##########+',
  '+#######++++',
  '+##++###+',
  '+#+.+###+',
  '++...+###+',
  '.....+###+',
  '......+###+',
  '......++++',
];

let portrait;
export function drawDesktop(ctx) {
  portrait ??= createDesktop();
  portrait.draw(ctx);
}
