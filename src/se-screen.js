import { createStory } from './long-tide.js';
import { drawSEMenu } from './se-boot.js';

// A one-bit harbor panorama. The tide rises with the years and Wren
// disappears from the bay. All coordinates are native Macintosh pixels.
function harbor(ctx, year, ended) {
  const age = ended ? 2 : (Number(year) - 1987) / 30;
  const water = 54 - age * 4;
  let seed = 41;
  const random = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
  function rect(x, y, w, h, white = false) {
    ctx.fillStyle = white ? '#fff' : '#000';
    ctx.fillRect(x, y, w, h);
  }
  ctx.save();
  ctx.translate(0, 20);
  rect(0, 0, 512, 78);
  // Cross-hatched sky and a low sun. Clouds are clusters of horizontal cuts.
  for (let y = 0; y < water; y++) {
    for (let x = 0; x < 512; x++) {
      if (
        (x - 367) ** 2 + (y - 32) ** 2 < 18 ** 2 ||
        Math.abs(y - 21) < (x - 96) * 0.075 ||
        (y > 27 ? (x + y) % 2 : (x + y * 3) % 4) === 0
      )
        rect(x, y, 1, 1, true);
    }
  }
  for (let i = 0; i < 42; i++) rect(random(511), 4 + random(37), 8 + random(54), 1);
  // A far shore with falling headlands.
  for (let x = 0; x < 512; x++) {
    const ridge = Math.round(3 + 3 * Math.sin(x / 22) + 2 * Math.cos(x / 10) + random(3));
    const h = Math.max(0, ridge + Math.floor((x - 415) / 5));
    rect(x, water - h, 1, h);
    if (x % 5 === 0 && h > 4) rect(x, water - h + 2, 1, 1, true);
  }
  for (let i = 0; i < 460; i++) {
    const y = water + random(77 - water);
    rect(random(512), y, 1 + random(9), 1, true);
    if (i % 4 === 0) rect(336 + random(49), y, random(14), 1, true);
  }
  // Light tower and lantern.
  for (let y = 22; y < 57; y++) {
    const w = 6 + Math.floor((y - 22) / 7);
    rect(95 - w, y, w * 2 + 1, 1);
    if (y < 33 || y > 39) rect(96 - w, y, w + 1, 1, true);
  }
  rect(91, 44, 2, 5);
  rect(88, 13, 15, 7);
  rect(90, 14, 4, 6, true);
  rect(95, 14, 4, 6, true);
  rect(85, 20, 21, 3);
  rect(95, 4, 1, 7);
  for (let y = 0; y < 6; y++) rect(95 - y * 2, 8 + y, 1 + y * 4, 1);
  rect(62, 43, 21, 10);
  rect(65, 46, 3, 4, true);
  rect(71, 46, 3, 4, true);
  for (let i = 0; i < 8; i++) rect(57 + i, 42 - i, 29 - i * 2, 1);
  for (let x = 0; x < 180; x++) {
    const y = Math.min(
      78,
      Math.round(51 + Math.max(0, x - 105) * 0.36 + 3 * Math.sin(x / 9) + random(4)),
    );
    rect(x, y, 1, 78 - y);
    if (x % 3 === 0) rect(x, y + random(5), 2, 1, true);
  }
  if (!age || ended) {
    const y = water + 6;
    for (let i = 0; i < 6; i++) rect(229 + i, y + i, 66 - 3 * i, 1);
    rect(241, y - 8, 34, 8);
    rect(237, y - 9, 43, 2);
    rect(249, y - 15, 12, 6);
    rect(254, y - 23, 1, 10);
    rect(266, y - 14, 4, 6);
    for (let i = 0; i < 5; i++) rect(244 + i * 6, y - 6, 4, 3, true);
    rect(231, y + 1, 58, 1, true);
  }
  for (const [x, y] of [
    [189, 22],
    [176, 17],
    [207, 15],
  ]) {
    rect(x - 5, y - 2, 3, 1);
    rect(x + 3, y - 2, 3, 1);
    rect(x - 3, y - 1, 7, 1);
    rect(x - 1, y, 3, 1);
  }
  ctx.restore();
}

function typeset(ctx, text) {
  // Fit each complete response on a single page, including its paragraph breaks.
  for (let size = 20; size >= 12; size--) {
    ctx.font = size + 'px "Times New Roman", Times, serif';
    const rows = [];
    let y = 0;
    for (const paragraph of text.split('\n')) {
      if (!paragraph) {
        y += 7;
        continue;
      }
      let line = '';
      for (const word of paragraph.split(' ')) {
        const candidate = line ? line + ' ' + word : word;
        if (ctx.measureText(candidate).width > 476) {
          rows.push([line, y]);
          y += size + 2;
          line = word;
        } else line = candidate;
      }
      rows.push([line, y]);
      y += size + 2;
    }
    if (y > 174) continue;
    for (const [line, offset] of rows) ctx.fillText(line, 17, 125 + size + offset);
    return;
  }
}

function page(ctx, story, text, command, input) {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 512, 342);
  drawSEMenu(ctx, 'File    Edit    Story');
  ctx.font = 'bold 15px "Times New Roman", Times, serif';
  ctx.fillText('The Long Tide', 411, 15);
  harbor(ctx, story.year, story.ended);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 98, 512, 24);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText(story.location, 16, 115);
  ctx.textAlign = 'right';
  ctx.fillText(story.year, 496, 115);
  ctx.font = 'bold 15px "Courier New", monospace';
  if (command) ctx.fillText('> ' + command.slice(0, 24), 405, 115);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#000';
  typeset(ctx, text);
  ctx.fillRect(0, 304, 512, 1);
  ctx.font = 'bold 18px "Courier New", monospace';
  const prompt = '> ' + input.slice(-40);
  ctx.fillText(prompt, 16, 329);
  const x = Math.round(16 + ctx.measureText(prompt).width);
  // Resolve browser font smoothing once per edit, retaining only black and white.
  const bits = ctx.getImageData(0, 0, 512, 342);
  for (let i = 0; i < bits.data.length; i += 4)
    bits.data[i] = bits.data[i + 1] = bits.data[i + 2] = bits.data[i] < 175 ? 0 : 255;
  ctx.putImageData(bits, 0, 0);
  return x;
}

export function createAdventure() {
  const story = createStory();
  let text = story.opening,
    command = '',
    previous,
    cursor;
  return {
    get log() {
      return story.location + ' · ' + story.year + '\n' + text;
    },
    get suggestions() {
      return story.suggestions;
    },
    submit(line) {
      text = story.submit(line);
      command = text === story.opening ? '' : line.trim().toUpperCase();
      previous = undefined;
    },
    draw(ctx, now, input = '') {
      if (previous !== input) {
        cursor = page(ctx, story, text, command, input);
        previous = input;
      }
      ctx.fillStyle = now % 1050 < 690 ? '#000' : '#fff';
      ctx.fillRect(cursor, 315, 9, 16);
    },
  };
}
