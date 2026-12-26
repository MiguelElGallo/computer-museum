import test from 'node:test';
import assert from 'node:assert/strict';
import { createDesktop, drawDesktop } from '../src/mac-desktop.js';

function tap(mac, x, y) {
  mac.pointer('down', x, y);
  mac.pointer('up', x, y);
}

// The Node fallback draws directly into a context. Read pixels from the same
// rectangles that reach the browser's paint surface, independently of glare.
function capture(draw) {
  const words = [];
  const rows = [];
  draw({
    fillText(str) {
      words.push(str);
    },
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger));
      rows.push({ x, y, w, h, fill: this.fillStyle });
    },
  });
  return {
    words,
    at(x, y) {
      return rows.findLast((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.fill;
    },
  };
}

test('the 640×480 Blender portrait starts with the Launcher and the editable Paint scene', () => {
  const mac = createDesktop();
  const shot = capture(drawDesktop);
  assert.deepEqual(shot.words, capture(mac.draw).words);
  for (const name of ['Launcher', 'Paint', 'Calculator', 'Macintosh HD', 'Trash'])
    assert.ok(shot.words.includes(name));
  assert.equal(shot.at(408, 192), '#fff3c9');
  assert.equal(shot.at(516, 320), '#241e4b');
  assert.equal(mac.active, 'paint');
});

test('draws continuous strokes between touch samples, supports undo, clear and restore', () => {
  const mac = createDesktop();
  tap(mac, 352, 366); // Blue
  mac.pointer('down', 190, 151);
  mac.pointer('move', 380, 151);
  mac.pointer('up', 475, 151);
  assert.ok(mac.dirty);
  const scene = capture(mac.draw);
  for (let x = 190; x < 475; x++) assert.equal(scene.at(x, 151), '#227ce0');
  tap(mac, 505, 366);
  assert.equal(capture(mac.draw).at(205, 151), '#fff');
  tap(mac, 434, 366);
  assert.equal(capture(mac.draw).at(205, 151), '#227ce0');
  tap(mac, 434, 366);
  assert.ok(!mac.dirty);
  tap(mac, 505, 366);
  tap(mac, 67, 13); // File
  tap(mac, 101, 76); // Restore Picture
  assert.ok(!mac.dirty);
  assert.equal(capture(mac.draw).at(408, 192), '#fff3c9');
});

test('dragging a brush outside the window leaves the edge and reentry path clear', () => {
  const mac = createDesktop();
  tap(mac, 505, 366); // White canvas
  mac.pointer('down', 210, 170);
  mac.pointer('move', 220, 350);
  mac.pointer('move', 450, 390);
  mac.pointer('up', 450, 180);
  mac.pointer('leave', 450, 180); // Check the paint beneath the pointer.
  const scene = capture(mac.draw);
  assert.equal(scene.at(210, 170), '#e63741');
  assert.equal(scene.at(450, 180), '#e63741');
  for (const [x, y] of [
    [330, 174],
    [330, 334],
    [450, 250],
  ])
    assert.equal(scene.at(x, y), '#fff');
});

test('calculator accepts button presses and keyboard input without painting through its window', () => {
  const mac = createDesktop();
  tap(mac, 84, 203);
  assert.equal(mac.active, 'calculator');
  for (const [x, y] of [
    [379, 281],
    [439, 234],
    [259, 234],
    [439, 375],
  ])
    tap(mac, x, y);
  assert.equal(mac.result, '42');
  assert.ok(capture(mac.draw).words.includes('42'));
  assert.ok(!mac.dirty);
  for (const k of ['C', '1', '2', 'Backspace', '/', '0', 'Enter']) assert.equal(mac.key(k), true);
  assert.equal(mac.result, 'Error');
  for (const k of ['3', '.', '5', '+', '2', 'Enter']) mac.key(k);
  assert.equal(mac.result, '5.5');
  for (const key of ['C', '5', '0', '+', '2', '0', '%', '-', '3', 'Enter']) mac.key(key);
  assert.equal(mac.result, '57');
  mac.key('Escape');
  assert.equal(mac.active, 'launcher');
  assert.equal(mac.key('3'), false);
});

test('windows drag by the title bar and can be reopened after closing everything', () => {
  const mac = createDesktop();
  mac.pointer('down', 350, 83);
  mac.pointer('move', 410, 118);
  mac.pointer('up', 410, 118);
  tap(mac, 229, 119);
  assert.equal(mac.active, 'launcher');
  tap(mac, 38, 64);
  assert.equal(mac.active, 'finder');
  assert.equal(mac.key('Escape'), false);
  tap(mac, 21, 14);
  tap(mac, 99, 107);
  assert.equal(mac.active, 'launcher');
  tap(mac, 84, 285);
  assert.equal(mac.active, 'about');
  assert.ok(capture(mac.draw).words.includes('System 7.0.1P'));
  tap(mac, 588, 421);
  assert.equal(mac.active, 'trash');
  tap(mac, 586, 65);
  assert.equal(mac.active, 'disk');
  tap(mac, 231, 229);
  assert.equal(mac.active, 'launcher');
  tap(mac, 84, 121);
  assert.equal(mac.active, 'paint');
  mac.pointer('down', 301, 182);
  mac.pointer('cancel', 301, 182);
  mac.pointer('move', 450, 182);
  assert.equal(capture(mac.draw).at(301, 182), '#e63741');
  assert.notEqual(capture(mac.draw).at(450, 182), '#e63741');
  assert.ok(!createDesktop().dirty);
});
