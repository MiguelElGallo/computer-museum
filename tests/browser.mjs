import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const portable = pathToFileURL(resolve('dist/Computer Museum.html')).href;
const out = process.env.MUSEUM_SHOTS;
const machines = [
  { room: 'atari', duration: 9.7 },
  { room: 'c64', duration: 8.4 },
  { room: 'amiga', duration: 10.8 },
  { room: 'dtk', duration: 7.8 },
  { room: 'ti', duration: 5.4 },
  { room: 'kaypro', duration: 6 },
  { room: 'performa', duration: 7 },
  { room: 'se', duration: 6.5 },
];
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
  page.setDefaultTimeout(60000);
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
    window.engines = [];
    const playOsc = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if (document.body.dataset.room === 'c64') window.engines.push(this);
      return playOsc.apply(this, args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const samples = this.buffer.getChannelData(0);
      // Check the Atari data burst specifically. A prompt beep alone would be insufficient.
      const listeningWindow =
        document.body.dataset.room === 'atari' ? samples.subarray(120000, 132000) : samples;
      window.clips.push({
        rate: this.buffer.sampleRate,
        duration: this.buffer.duration,
        active: listeningWindow.some((v) => Math.abs(v) > 0.04),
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
  const wait = (mode, view) =>
    page.waitForSelector(`body[data-mode="${mode}"]` + (view ? `[data-view="${view}"]` : ''), {
      state: 'attached',
    });
  async function gallery() {
    await page.waitForSelector('body[data-room="rooms"]', { state: 'attached' });
    for (const { room } of machines) await page.waitForSelector(`a[href="#${room}"]`);
    const portraits = page.locator('#gallery img[data-portrait]');
    assert.equal(await portraits.count(), 8);
    await portraits.evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  }
  async function downloadSound(duration) {
    const pending = page.waitForEvent('download');
    await click('#download');
    const download = await pending;
    assert.match(download.suggestedFilename(), /\.wav$/);
    const wav = readFileSync(await download.path());
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert.equal(wav.readUInt32LE(24), 48000);
    assert.equal((wav.length - 44) / wav.readUInt32LE(28), duration);
  }
  async function explore(prefix) {
    await click('[data-angle=orbit]');
    await wait('ready', 'orbit');
    await page.mouse.move(700, 510);
    await page.mouse.down();
    await page.mouse.move(851, 650, { steps: 5 });
    await page.mouse.up();
    await shot(prefix + 'orbit');
    await click('#reset');
    await click('[data-angle=desk]');
    await wait('ready', 'desk');
    assert.equal(await page.locator('#orbit canvas').count(), 0);
  }
  async function enter(line) {
    await click('#basicInput');
    if (phone) {
      await page.fill('#basicInput', line);
      await click('#basicForm button[type=submit]');
    } else {
      await page.keyboard.type(line);
      await page.keyboard.press('Enter');
    }
    assert.equal(await page.inputValue('#basicInput'), '');
  }
  async function programKaypro() {
    await wait('basic', 'play');
    await page.waitForSelector('#basicForm');
    assert.equal(await page.locator('body.playing').count(), 0);
    assert.match(await page.textContent('#basicLog'), /A0>USER 7\nA7>MBASIC\nBASIC-80.*\nOk\s*$/s);
    await shot('kaypro-prompt');
    await click('#glass');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'basicInput');
    await enter('PRINT 6*7');
    assert.match(await page.textContent('#basicLog'), /\n\s*42\s*\nOk\s*$/);
    await enter('10 FOR I=1 TO 3');
    await enter('20 PRINT I*I');
    await enter('30 NEXT I');
    await click('[data-angle=deck]');
    await wait('basic', 'deck');
    const { width, height } = page.viewportSize();
    await page.setViewportSize({ width, height: height - 20 });
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    assert.ok(await page.isVisible('#glass'));
    assert.ok(await page.isVisible('.power-lamp'));
    assert.ok(await page.isVisible('.drive-lamp'));
    await page.setViewportSize({ width, height });
    await shot('kaypro-panel');
    await click('[data-angle=desk]');
    await wait('basic', 'desk');
    await click('[data-angle=play]');
    await wait('basic', 'play');
    await enter('RUN');
    assert.match(await page.textContent('#basicLog'), /\nRUN\n\s*1\s*\n\s*4\s*\n\s*9\s*\nOk\s*$/);
    await shot('kaypro-run');
    await click('#eject');
    await wait('ready', 'desk');
    assert.equal(await page.isVisible('#basicForm'), false);
    assert.equal(await page.isVisible('.power-lamp'), false);
    assert.equal(await page.isVisible('.drive-lamp'), false);
    // Reset must clear program memory as well as the visible terminal.
    await click('#load');
    await wait('basic', 'play');
    await enter('LIST');
    const log = await page.textContent('#basicLog');
    assert.doesNotMatch(log, /10 FOR/);
    assert.match(log, /\nLIST\nOk\s*$/);
  }
  async function usePerforma() {
    await wait('desktop', 'play');
    const glass = page.locator('#glass');
    const rect = await glass.boundingBox();
    // The Mac raster sits inside the CRT's overscan border.
    const select = (x, y) => {
      const px = rect.x + rect.width * (0.05 + (0.9 * x) / 640);
      const py = rect.y + rect.height * (0.07 + (0.86 * y) / 480);
      return phone ? page.touchscreen.tap(px, py) : page.mouse.click(px, py);
    };
    const expectScreen = (pattern) => glass.and(page.getByLabel(pattern)).waitFor({ timeout: 2500 });
    assert.equal(await page.isVisible('#basicForm'), false);
    await expectScreen(/Paint(?!.*modified)/);
    await shot('performa-desktop');
    await select(290, 205);
    await expectScreen(/Paint.*modified/);
    await select(84, 203); // Launcher → Calculator
    await expectScreen(/Calculator/);
    if (phone) {
      await select(379, 281); // 6
      await select(439, 234); // ×
      await select(259, 234); // 7
      await select(439, 375); // =
    } else {
      for (const key of ['6', 'Shift+Digit8', '7', 'Enter']) await page.keyboard.press(key);
    }
    await expectScreen(/Calculator.*\b42\b/);
    await shot('performa-calculator');
    await select(84, 121); // The drawing should survive switching applications.
    await expectScreen(/Paint.*modified/);
    await select(432, 366); // Undo
    await expectScreen(/Paint(?!.*modified)/);
  }
  async function readStory() {
    await wait('story', 'play');
    await page.waitForSelector('#basicInput');
    await page.waitForSelector('#storyChoices button');
    const choices = page.locator('#storyChoices button');
    const log = () => page.textContent('#basicLog');
    assert.match(await log(), /Lantern Room/);
    assert.match(await log(), /1987/);
    assert.deepEqual(await choices.allTextContents(), ['TUNE', 'EAST', 'WEST']);
    await shot('se-opening');
    // Both the native command field and the suggested actions advance the same story.
    await enter('tune');
    assert.match(await log(), /2017/);
    async function chooseFirst(command) {
      assert.equal(await choices.first().textContent(), command);
      await click('#storyChoices button:first-of-type');
    }
    await chooseFirst('EAST');
    assert.match(await log(), /Ferry Pier/);
    await shot('se-pier');
    await click('[data-angle=deck]');
    await wait('story', 'deck');
    assert.equal(await page.isVisible('#basicForm'), false);
    assert.equal(await page.isVisible('.drive-lamp'), false);
    await click('[data-angle=play]');
    await wait('story', 'play');
    assert.match(await log(), /Ferry Pier/);
    for (const command of ['LISTEN', 'TUNE', 'WEST', 'WEST', 'LISTEN', 'EAST', 'TUNE'])
      await chooseFirst(command);
    assert.deepEqual(await choices.allTextContents(), ['SCHOOL', 'GARDEN', 'NOTES']);
    if (phone) await click('#storyChoices button:nth-of-type(2)');
    else await chooseFirst('SCHOOL');
    assert.match(await log(), phone ? /apple of autumn/ : /class roll/);
    assert.match(await log(), /The End/);
    await shot('se-ending');
    await chooseFirst('RESTART');
    assert.deepEqual(await choices.allTextContents(), ['TUNE', 'EAST', 'WEST']);
    assert.match(await log(), /You keep the light/);
  }
  await page.goto(target, { waitUntil: 'networkidle' });
  await gallery();
  await shot('gallery');
  for (const { room, duration } of machines) {
    const atari = room === 'atari';
    const prefix = atari ? '' : room + '-';
    await click(`a[href="#${room}"]`);
    await page.waitForSelector(`body[data-room="${room}"] #back[href="#rooms"]`);
    await wait('ready', 'desk');
    await page.waitForFunction(() => document.querySelector('#photo').naturalWidth > 0);
    const title = {
      atari: 'Star Run',
      c64: 'Coast 64',
      amiga: 'Skywake',
      dtk: 'Volt',
      ti: 'Firefly',
      kaypro: 'BASIC-80',
      performa: 'System 7.0.1P',
      se: 'The Long Tide',
    }[room];
    assert.equal(await page.textContent('.tape-label span'), title);
    assert.equal(await page.textContent('#loadTitle'), title);
    await shot(prefix + 'desk');
    await click('#info');
    if (atari) {
      await click('#timing');
      await click('#close');
      await click('#load');
      await wait('loading', 'deck');
      assert.equal(await page.evaluate(() => window.clips[0].duration), 28.45);
      await click('#stop');
      await wait('ready', 'desk');
      await click('#info');
      await click('#timing');
    }
    if (room === 'dtk') {
      assert.equal(await page.textContent('#load span'), 'Boot from HDD');
      assert.equal(await page.locator('#notes-dtk').isVisible(), true);
    }
    if (room === 'ti') {
      assert.equal(await page.textContent('#load span'), 'Insert cartridge');
      assert.ok(await page.locator('#notes-ti').isVisible());
    }
    if (room === 'kaypro') {
      assert.equal(await page.textContent('#load span'), 'Start BASIC');
      assert.equal(await page.textContent('[data-angle=deck] span'), 'Panel');
      assert.ok(await page.isVisible('#notes-kaypro'));
    }
    if (room === 'performa') {
      assert.equal(await page.textContent('#load span'), 'Start Macintosh');
      assert.equal(await page.textContent('[data-angle=deck] span'), 'Case');
      assert.ok(await page.isVisible('#notes-performa'));
    }
    if (room === 'se') {
      assert.equal(await page.textContent('#load span'), 'Open story');
      assert.equal(await page.textContent('#formatDetail'), '20 MB SCSI');
      assert.ok(await page.isVisible('#notes-se'));
    }
    await downloadSound(duration);
    await click('#close');
    if (!phone && (atari || process.env.MUSEUM_ALL_3D === '1')) await explore(prefix);

    if (room === 'dtk') {
      await click('[data-angle=deck]');
      await wait('ready', 'deck');
      await click('#piano');
      await wait('loading', 'deck');
      await page.waitForSelector('.drive-lamp:not([hidden])', { timeout: 3500 });
      assert.equal(await page.locator('.insertion').isVisible(), false);
      await click('#stop');
      await wait('ready', 'desk');
      assert.equal(await page.locator('.drive-lamp').isVisible(), false);
    }
    if (room === 'ti') {
      await click('[data-angle=deck]');
      await wait('ready', 'deck');
      await shot('ti-module');
      await click('#piano');
      await page.waitForSelector('.insertion:not([hidden])', { timeout: 3000 });
      await click('#stop');
      await wait('ready', 'desk');
      assert.equal(await page.locator('.insertion').isVisible(), false);
    }
    // Verify a fresh clip on every load, even if a previous room used the same sound graph.
    const clipIndex = await page.evaluate(() => window.clips.length);
    await click('#load');
    await wait('loading', atari || room === 'kaypro' ? 'deck' : undefined);
    await page.waitForFunction(() => document.querySelector('progress').value > 0.14);
    if (room === 'amiga') {
      assert.match(await page.textContent('#phase'), /DF0:/);
      assert.ok(await page.locator('.drive-lamp').isVisible());
    }
    if (room === 'kaypro') {
      assert.ok(await page.isVisible('.power-lamp'));
      assert.equal(await page.isVisible('.insertion'), false);
      await page.waitForSelector('.drive-lamp:not([hidden])', { timeout: 2500 });
    }
    await shot(prefix + (atari ? 'cassette' : 'drive'));
    assert.deepEqual(await page.evaluate((i) => window.clips[i], clipIndex), {
      rate: 48000,
      duration,
      active: true,
    });
    if (atari) await wait('loading', 'desk');
    else await page.waitForFunction(() => document.querySelector('progress').value > 0.65);
    if (room === 'dtk') {
      await wait('loading', 'play');
      assert.match(await page.textContent('#phase'), /VOLT|HDD|Volt/);
      assert.equal(await page.locator('.insertion').isVisible(), false);
    } else if (room === 'ti') {
      await wait('loading', 'play');
      assert.match(await page.textContent('#phase'), /Firefly/);
      assert.equal(await page.locator('.drive-lamp').isVisible(), false);
    } else if (room === 'kaypro' || room === 'performa' || room === 'se') {
      await wait('loading', 'play');
      const expected = { kaypro: /BASIC/, performa: /System/, se: /Finder|The Long Tide/ };
      assert.match(await page.textContent('#phase'), expected[room]);
      assert.equal(await page.isVisible('.insertion'), false);
      await shot(prefix + 'loading');
      if (room === 'kaypro') await programKaypro();
      else if (room === 'se') await readStory();
      else await usePerforma();
      await click('#eject');
      await wait('ready', 'desk');
      assert.equal(await page.isVisible('#basicForm'), false);
      assert.equal(await page.isVisible('#storyChoices'), false);
      await click('#back');
      await gallery();
      continue;
    } else if (!atari) {
      assert.match(await page.textContent('#phase'), room === 'amiga' ? /DF1:/ : /1541/);
      assert.ok(await page.locator('.drive-lamp').isVisible());
    }
    await shot(prefix + 'loading');
    await wait('game', 'play');
    await shot(prefix + 'title');
    if (room === 'amiga') {
      const stereo = await page.evaluate(() =>
        window.clips.filter((c) => c.rate === 10000 && c.duration === 16 && c.active),
      );
      assert.equal(stereo.length, 2, 'stereo sample voices');
    }
    if (atari) {
      await click('#sound');
      assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Enable sound');
    }
    if (phone) await page.touchscreen.tap(200, 350);
    else await page.keyboard.press('Space');
    await page.waitForSelector('body.playing');
    if (room === 'c64' && !phone) await page.keyboard.down('ArrowLeft');
    await shot(prefix + 'flight');
    if (room === 'c64') {
      if (!phone) await page.keyboard.up('ArrowLeft');
      await page.waitForFunction(
        () => window.engines.length === 3 && window.engines[0].frequency.value > 42,
      );
    }
    if (room === 'amiga') {
      await page.waitForFunction(() =>
        window.clips.some((c) => c.rate === 12000 && c.duration < 0.1 && c.active),
      );
    }
    if (atari) {
      assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Enable sound');
      await page.waitForSelector('body:not(.playing)');
      await page.waitForTimeout(350);
      if (phone) await page.touchscreen.tap(200, 350);
      else await page.keyboard.press('ArrowUp');
      await page.waitForSelector('body.playing');
      await click('#sound');
    }
    await click('#eject');
    await wait('ready', 'desk');
    await click('#back');
    await gallery();
  }
  await page.close();
  console.log(phone ? 'Mobile touch' : 'Desktop and WebGL', 'passed with', target);
}
try {
  await Promise.all([exercise(false), exercise(true)]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
