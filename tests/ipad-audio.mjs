// MUSEUM_URL=https://miguelelgallo.github.io/computer-museum/ node tests/ipad-audio.mjs
// Set MUSEUM_INTERRUPT=1 to suspend Web Audio during SE, Performa, Kaypro, TI, DTK and Amiga loads.
// This measures browser output. iPadOS audio routing and speakers require a real device.
import assert from 'node:assert/strict';
import { devices, webkit, chromium } from 'playwright';

const url = process.env.MUSEUM_URL || 'http://127.0.0.1:5173/';
const interrupt = process.env.MUSEUM_INTERRUPT === '1';
const engine = process.env.MUSEUM_BROWSER === 'chromium' ? chromium : webkit;
const browser = await engine.launch();

// Observe the final signal in parallel. Keep the original speaker connection intact.
function attachMeter() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    const result = connect.call(this, target, ...args);
    const ctx = this.context;
    if (target === ctx.destination) {
      const meter = ctx.createAnalyser();
      connect.call(this, meter);
      const samples = new Float32Array(meter.fftSize);
      const blocks = [];
      window.audioProbe = { ctx, blocks };
      setInterval(() => {
        if (ctx.state !== 'running') return;
        meter.getFloatTimeDomainData(samples);
        let power = 0;
        for (const sample of samples) power += sample * sample;
        blocks.push({
          time: ctx.currentTime,
          rms: Math.sqrt(power / samples.length),
          mode: document.body.dataset.mode,
          playing: document.body.classList.contains('playing'),
        });
      }, 20);
    }
    return result;
  };
}

async function checkRoom(room) {
  // A fresh tab checks the initial gesture even when the previous room worked.
  const page = await browser.newPage(devices['iPad Pro 11']);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.setDefaultTimeout(20000);
  await page.addInitScript(attachMeter);
  const mark = () => page.evaluate(() => window.audioProbe?.blocks.length ?? 0);
  async function measure(label, start, mode, silent = false) {
    // Capture short Atari effects even when they finish before the tap returns.
    const reading = await page.waitForFunction(
      ({ start, mode, silent }) => {
        const probe = window.audioProbe;
        if (probe?.ctx.state !== 'running') return;
        const blocks = probe.blocks
          .slice(start)
          .filter((b) => b.mode === mode && (mode !== 'game' || b.playing));
        if (blocks.length < 2) return;
        // Allow mute ramps and the analyser's lookback window to drain.
        const first = blocks[0].time + (silent ? 0.25 : 0);
        if (blocks.at(-1).time - first < 0.24) return;
        const rms = Math.max(...blocks.filter((b) => b.time >= first).map((b) => b.rms));
        if (silent || rms > 0.001) return { rms, rate: probe.ctx.sampleRate };
      },
      { start, mode, silent },
      { timeout: 5000 },
    );
    const { rms, rate } = await reading.jsonValue();
    if (silent) assert.ok(rms < 0.00001, room + ' still audible during ' + label);
    console.log(room, label, rate + ' Hz, maximum block RMS', rms.toFixed(5));
  }
  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.tap('a[href="#' + room + '"]');
    if (room === 'performa') {
      await page.tap('[data-angle=deck]');
      await page.waitForSelector('body[data-view=deck]');
      await page.tap('#piano');
    } else await page.tap('#load');
    await measure('loading', 0, 'loading');
    await page.tap('#sound');
    await measure('muted', await mark(), 'loading', true);
    await page.tap('#sound');
    await measure('restored', await mark(), 'loading');
    if (interrupt && ['amiga', 'dtk', 'ti', 'kaypro', 'performa', 'se'].includes(room)) {
      // Simulate an interruption without changing any system audio settings.
      await page.evaluate(() => window.audioProbe.ctx.suspend());
      await page.waitForSelector('#resumeAudio');
      const restart = await mark();
      await page.tap(room !== 'amiga' ? '#resumeAudio' : '[data-angle=desk]');
      await measure('resumed after suspension', restart, 'loading');
      assert.equal(await page.isVisible('#resumeAudio'), false);
    }
    if (room === 'kaypro') {
      await page.waitForSelector('body[data-mode=basic][data-view=play] #basicInput');
      const start = await mark();
      await page.tap('#basicInput');
      await page.fill('#basicInput', 'PRINT 6*7');
      await page.tap('#basicForm button[type=submit]');
      assert.match(await page.textContent('#basicLog'), /\n\s*42\s*\nOk\s*$/);
      await measure('BASIC prompt', start, 'basic', true);
    } else if (room === 'se') {
      await page.waitForSelector('body[data-mode=story][data-view=play] #storyChoices button');
      await measure('story opening', await mark(), 'story', true);
      await page.tap('#storyChoices button:text-is("TUNE")');
      assert.match(await page.textContent('#basicLog'), /2017/);
      await page.tap('#storyChoices button:text-is("EAST")');
      assert.match(await page.textContent('#basicLog'), /Ferry Pier/);
    } else if (room === 'performa') {
      await page.waitForSelector('body[data-mode=desktop][data-view=play] #glass');
      const rect = await page.locator('#glass').boundingBox();
      assert.ok(
        Math.abs(rect.x + rect.width / 2 - page.viewportSize().width / 2) < 3,
        'Focusing the display switch must not scroll the desktop off screen',
      );
      const start = await mark();
      await page.tap('#glass'); // The center of the CRT lands in the open painting.
      await page.waitForSelector('#glass[aria-label*="Paint"][aria-label*="modified"]');
      await measure('desktop', start, 'desktop', true);
    } else {
      await page.waitForSelector('body[data-mode=game][data-view=play]');
      const playStart = await mark();
      await page.tap('#glass');
      await page.waitForSelector('body.playing');
      await measure('playing', playStart, 'game');
    }
    await page.tap('#eject');
    await page.waitForSelector('body[data-mode=ready][data-view=desk]');
    await measure('reset', await mark(), 'ready', true);
    await page.tap('#info');
    const beforeTest = await mark();
    await page.tap('#testSound');
    await measure('test tones', beforeTest, 'ready');
    await page.waitForTimeout(540);
    await measure('after test', await mark(), 'ready', true);
    await page.tap('#close');
    await page.tap('#back');
    await page.waitForSelector('#gallery');
    assert.deepEqual(errors, []);
  } catch (err) {
    const state = await page.evaluate(() => ({
      context: window.audioProbe?.ctx.state,
      mode: document.body.dataset.mode,
      sound: document.querySelector('#sound')?.getAttribute('aria-label'),
      latest: window.audioProbe?.blocks.at(-1),
    }));
    console.error(room, state, errors);
    throw err;
  } finally {
    await page.close();
  }
}

try {
  console.log(engine.name(), browser.version(), 'with iPad Pro 11 touch emulation', url);
  for (const room of ['se', 'performa', 'kaypro', 'ti', 'dtk', 'amiga', 'c64', 'atari'])
    await checkRoom(room);
} finally {
  await browser.close();
}
