import atariMaps from './angles.json';
import { drawSE } from './se-boot.js';
import { drawPerforma } from './performa.js';
import { drawKaypro } from './kaypro.js';
import { drawCartridge } from './cartridge.js';
import { drawHdd } from './hdd.js';
import { drawFloppy } from './floppy.js';

// A plane through four projected corners, using CSS's column-major convention.
function project(el, corners, w, h) {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = corners.map(([x, y]) => [x * w, y * h]);
  const det = (bx - cx) * (dy - cy) - (dx - cx) * (by - cy);
  const sx = ax - bx + cx - dx,
    sy = ay - by + cy - dy;
  const g = (sx * (dy - cy) - sy * (dx - cx)) / det;
  const k = ((bx - cx) * sy - (by - cy) * sx) / det;
  // Position the element at the tube or reel centre with layout. This
  // keeps desk offsets out of the perspective matrix, so a compositor
  // flattening it to 2D (e.g. WebKit) still draws a close approximation.
  const x = (bx * (1 + g) + dx * (1 + k)) / (2 + g + k);
  const y = (by * (1 + g) + dy * (1 + k)) / (2 + g + k);
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.style.transform =
    'matrix3d(' +
    [
      (bx - ax + g * (bx - x)) / el.width,
      (by - ay + g * (by - y)) / el.width,
      0,
      g / el.width,
      (dx - ax + k * (dx - x)) / el.height,
      (dy - ay + k * (dy - y)) / el.height,
      0,
      k / el.height,
      0,
      0,
      1,
      0,
      ax - x,
      ay - y,
      0,
      1,
    ].join(',') +
    ')';
}

// Match the visible boundary of the cylindrical faceplate exported from Blender.
function mask(glass, rows) {
  const [t, b] = rows;
  const border = [];
  // Overscan leaves room for the curve at the lower edge.
  const pad = 0.04;
  for (let j = 0; j <= 1; j++) {
    for (let i = 0; i <= 160; i++) {
      const x = j ? 1 - i / 160 : i / 160;
      const left = Math.min(31, Math.floor(x * 32));
      const [u, v] = rows[j][left].map((n, k) => n + (rows[j][left + 1][k] - n) * (x * 32 - left));
      const offset = (u - rows[j][0][0]) / (rows[j][32][0] - rows[j][0][0]);
      const edge = rows[j][0][1] + (rows[j][32][1] - rows[j][0][1]) * offset;
      const curve = (v - edge) / (b[left][1] - t[left][1]);
      const s = Math.min(1, Math.min(x, 1 - x) / 0.078);
      const round = 0.104 * (1 - Math.sqrt(1 - (1 - s) ** 2));
      const y = (j + curve + (j ? -1 : 1) * round + pad) / (1 + 2 * pad);
      border.push(x * 100 + '% ' + y * 100 + '%');
    }
  }
  const quad = [t[0], t[32], b[32], b[0]].map(([x, y], i) => {
    const p = i === 0 || i === 3 ? 0 : 32;
    const sign = i < 2 ? -1 : 1;
    return [x + sign * (b[p][0] - t[p][0]) * pad, y + sign * (b[p][1] - t[p][1]) * pad];
  });
  glass.style.clipPath = 'polygon(' + border.join(',') + ')';
  return quad;
}

export function fittings(container, glass, hubs, key) {
  let angle = 'desk',
    maps = atariMaps;
  const lamp = document.createElement('span');
  lamp.className = 'drive-lamp';
  const power = document.createElement('span');
  power.className = 'power-lamp';
  power.hidden = true;
  container.append(lamp, power);
  function fit() {
    const { crt, reels, key: button } = maps[angle];
    const w = container.clientWidth,
      h = container.clientHeight;
    if (!w || !h) return;
    // Keep an integrated or stacked monitor live when part of it is visible.
    glass.hidden = angle === 'deck' && crt[1][16][1] < 0;
    if (!glass.hidden) project(glass, mask(glass, crt), w, h);
    hubs.forEach((canvas, i) => {
      canvas.hidden = !reels || angle === 'play';
      if (!canvas.hidden) project(canvas, reels[i], w, h);
    });
    key.hidden = angle === 'play';
    key.style.left = button[0] * 100 + '%';
    key.style.top = button[1] * 100 + '%';
    key.style.width =
      h * (reels ? (angle === 'deck' ? 0.078 : 0.034) : angle === 'deck' ? 0.31 : 0.09) + 'px';
    key.style.height = h * (angle === 'deck' ? 0.087 : 0.033) + 'px';
  }
  new ResizeObserver(fit).observe(container);
  function turn(seconds) {
    hubs.forEach((canvas, i) => {
      if (canvas.hidden) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 96, 96);
      ctx.save();
      ctx.translate(48, 48);
      ctx.rotate((-seconds * 0.0476) / (i ? 0.012 : 0.021));
      ctx.fillStyle = angle === 'deck' ? '#514740' : '#3e3632';
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, 2 * Math.PI);
      ctx.fill();
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = '#efe4d4';
        ctx.fillRect(30, -7, 17, 14);
        ctx.rotate(Math.PI / 3);
      }
      ctx.fillStyle = '#292521';
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      for (let j = 0; j < 3; j++) {
        ctx.rotate((2 * Math.PI) / 3);
        ctx.fillRect(9, -5, 24, 10);
      }
      ctx.restore();
    });
  }
  return {
    room(value) {
      maps = value || atariMaps;
      lamp.hidden = power.hidden = true;
    },
    light(state) {
      const row = maps[angle];
      power.hidden = !(row.power && state);
      if (!power.hidden) {
        power.style.left = row.power[0] * 100 + '%';
        power.style.top = row.power[1] * 100 + '%';
      }
      const pos = state?.drive === 'DF0:' ? row.system : row.activity;
      lamp.hidden = !(pos && state?.active && pos[1] >= 0 && pos[1] <= 1);
      if (!lamp.hidden) {
        lamp.style.left = pos[0] * 100 + '%';
        lamp.style.top = pos[1] * 100 + '%';
      }
    },
    set(value) {
      angle = value;
      fit();
    },
    turn,
  };
}

// A small pixel alphabet for the BASIC prompt. The character generator and
// sprites are original artwork and require no Atari ROM or bitmap font.
const glyphs = {
  R: [124, 102, 102, 124, 120, 108, 102],
  E: [126, 96, 96, 124, 96, 96, 126],
  A: [24, 60, 102, 102, 126, 102, 102],
  D: [120, 108, 102, 102, 102, 108, 120],
  Y: [102, 102, 102, 60, 24, 24, 24],
  C: [60, 102, 96, 96, 96, 102, 60],
  L: [96, 96, 96, 96, 96, 96, 126],
  O: [60, 102, 102, 102, 102, 102, 60],
  N: [102, 118, 126, 126, 110, 102, 102],
  U: [102, 102, 102, 102, 102, 102, 60],
};

export function createDisplay(canvas, machine = 'atari') {
  const compact = machine === 'se';
  const mac = compact || machine === 'performa';
  // Leave a black margin around each Mac's native raster for the curved glass.
  canvas.width = compact ? 562 : mac ? 712 : 960;
  canvas.height = compact ? 404 : mac ? 558 : 720;
  const ctx = canvas.getContext('2d', { alpha: false });
  const game = document.createElement('canvas');
  if (mac) {
    game.width = compact ? 512 : 640;
    game.height = compact ? 342 : 480;
  }
  const screen = mac ? game.getContext('2d', { alpha: false }) : null;
  const glare = document.createElement('canvas');
  glare.width = 960;
  glare.height = 720;
  const overlay = glare.getContext('2d');
  overlay.scale(1, 0.75);
  const shade = overlay.createRadialGradient(449, 460, 225, 465, 470, 655);
  shade.addColorStop(0, '#00001200');
  shade.addColorStop(0.7, '#00031a36');
  shade.addColorStop(1, '#010217ce');
  overlay.fillStyle = shade;
  overlay.fillRect(0, 0, 960, 960);
  const g = overlay.createRadialGradient(145, 84, 20, 160, 40, 472);
  g.addColorStop(0, '#ceddff30');
  g.addColorStop(1, '#94c2ff00');
  overlay.fillStyle = g;
  overlay.fillRect(0, 0, 960, 960);
  overlay.setTransform(1, 0, 0, 1, 0, 0);
  const lines = document.createElement('canvas');
  lines.width = 960;
  lines.height = 720;
  const scan = lines.getContext('2d');
  scan.fillStyle = 'rgba(0,0,16,.11)';
  for (let y = 0; y < 720; y += 3) scan.fillRect(0, y, 960, 1);
  function print(text, y) {
    ctx.fillStyle = '#f0f9ff';
    ctx.shadowColor = '#98e6ff';
    ctx.shadowBlur = 9;
    for (let i = 0; i < text.length; i++) {
      glyphs[text[i]].forEach((bits, row) => {
        for (let x = 0; x < 8; x++)
          if (bits & (128 >> x)) ctx.fillRect(99 + (i * 8 + x) * 5, y + row * 5, 5, 5);
      });
    }
    ctx.shadowBlur = 0;
  }
  let last;
  function draw(mode, time, tape, now, session) {
    const cursor = now % 1050 < 690;
    const prompt = mode === 'loading' ? 'CLOAD' : '';
    const stamp = mode + ':' + cursor + ':' + document.body.dataset.view;
    if (mode === 'ready' && stamp === last) return;
    last = stamp;
    ctx.imageSmoothingEnabled = false;
    if (mac) {
      if (mode === 'desktop' || mode === 'story') session.draw(screen, now);
      else if (compact) drawSE(screen, mode === 'ready' ? -1 : time);
      else drawPerforma(screen, mode === 'ready' ? -1 : time);
      ctx.fillStyle = '#11131a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(game, (canvas.width - game.width) / 2, (canvas.height - game.height) / 2);
      ctx.globalAlpha = 0.42;
      ctx.drawImage(glare, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      return;
    }
    if (mode === 'basic') {
      session.draw(ctx, now);
    } else if (machine === 'kaypro') {
      drawKaypro(ctx, mode === 'ready' ? -1 : time);
    } else if (mode === 'game') {
      ctx.fillStyle = '#050513';
      ctx.fillRect(0, 0, 960, 720);
      ctx.drawImage(game, 0, 23, 960, 674);
    } else if (machine === 'ti') {
      drawCartridge(ctx, mode === 'ready' ? (cursor ? -1 : -2) : time);
    } else if (machine === 'dtk') {
      drawHdd(ctx, mode === 'ready' ? (cursor ? -1 : -2) : time);
    } else if (machine !== 'atari') {
      drawFloppy(ctx, machine, mode === 'ready' ? (cursor ? -1 : -2) : time, tape);
    } else {
      ctx.fillStyle = '#0f40a1';
      ctx.fillRect(0, 0, 960, 720);
      ctx.fillStyle = '#1b56c5';
      ctx.fillRect(45, 76, 870, 578);
      print('READY', 120);
      if (prompt) {
        print(prompt, 165);
        if (tape.progress(time).phase === 'data') {
          const pos = Math.floor(time * 60);
          for (let i = 0; i < 11; i++) {
            const y = 65 + Math.round((590 * ((pos * 7 + i * 19) % 173)) / 173);
            ctx.fillStyle = i % 2 ? '#1230aa5a' : '#5f9bff54';
            ctx.fillRect(0, y, 960, 2 + (i % 4));
          }
        }
      } else if (cursor) {
        ctx.fillStyle = '#f6ffff';
        ctx.fillRect(101, 165, 37, 40);
      }
    }
    ctx.drawImage(glare, 0, 0);
    if (document.body.dataset.view === 'play' && innerWidth > 730) ctx.drawImage(lines, 0, 0);
  }
  return { draw, game };
}
