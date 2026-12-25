import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const portable = pathToFileURL(resolve('dist/Computer Museum.html')).href;
const out = process.env.MUSEUM_SHOTS;
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const errors = [];
async function exercise(phone) {
  const page = await browser.newPage(
    phone
      ? {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
          deviceScaleFactor: 1,
        }
      : { viewport: { width: 1440, height: 900 } },
  );
  page.setDefaultTimeout(15000);
  const target = process.env.MUSEUM_URL || portable;
  page.on('pageerror', (err) => {
    errors.push(err.message);
    console.error(err.message.slice(0, 200));
  });
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text().slice(0, 200));
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url().slice(0, 250));
  });
  if (target === portable)
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('Offline build requested ' + req.url());
    });
  // Inspect the exact signal submitted to the browser's audio graph.
  await page.addInitScript(() => {
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const samples = this.buffer.getChannelData(0);
      window.clips.push({
        rate: this.buffer.sampleRate,
        duration: this.buffer.duration,
        active: samples.subarray(120000, 132000).some((v) => Math.abs(v) > 0.04),
      });
      return start.apply(this, args);
    };
  });
  const click = (sel) => (phone ? page.tap(sel) : page.click(sel));
  const shot = async (label) => {
    if (!out) return;
    await page.waitForTimeout(510);
    await page.screenshot({ path: out + '/' + (phone ? 'phone-' : 'web-') + label + '.png' });
  };
  const wait = async (mode, view) =>
    page.waitForSelector('body[data-mode="' + mode + '"][data-view="' + view + '"]');
  await page.goto(target, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('#photo').naturalWidth > 0);
  await shot('desk');
  await click('#info');
  await click('#timing');
  await click('#close');
  await click('#load');
  await wait('loading', 'deck');
  assert.equal(await page.evaluate(() => window.clips[0].duration), 28.45);
  await click('#stop');
  await wait('ready', 'desk');
  await click('#info');
  await click('#timing');
  const download = page.waitForEvent('download');
  await click('#download');
  assert.match((await download).suggestedFilename(), /\.wav$/);
  await click('#close');
  if (!phone) {
    await click('[data-angle=orbit]');
    await wait('ready', 'orbit');
    await page.mouse.move(700, 510);
    await page.mouse.down();
    await page.mouse.move(851, 650, { steps: 5 });
    await page.mouse.up();
    await shot('orbit');
    await click('#reset');
    await click('[data-angle=desk]');
    await wait('ready', 'desk');
    assert.equal(await page.locator('#orbit canvas').count(), 0);
  }
  await click('#load');
  await wait('loading', 'deck');
  await page.waitForFunction(() => document.querySelector('progress').value > 0.14);
  await shot('cassette');
  assert.deepEqual(await page.evaluate(() => window.clips[1]), {
    rate: 48000,
    duration: 9.7,
    active: true,
  });
  await wait('loading', 'desk');
  await shot('loading');
  await wait('game', 'play');
  await shot('title');
  await click('#sound');
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Enable sound');
  if (phone) await page.touchscreen.tap(200, 350);
  else await page.keyboard.press('Space');
  await page.waitForSelector('body.playing');
  assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Enable sound');
  await shot('flight');
  await page.waitForSelector('body:not(.playing)');
  await page.waitForTimeout(350);
  if (phone) await page.touchscreen.tap(200, 350);
  else await page.keyboard.press('ArrowUp');
  await page.waitForSelector('body.playing');
  await click('#eject');
  await wait('ready', 'desk');
  await page.close();
  console.log(phone ? 'Mobile touch' : 'Desktop and WebGL', 'passed with', target);
}
try {
  await Promise.all([exercise(false), exercise(true)]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
