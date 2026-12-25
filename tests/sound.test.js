import test from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../src/sound.js';

test('a late audio resume cannot restart a stopped cassette', async (t) => {
  let resume,
    started = 0;
  globalThis.AudioContext = class {
    state = 'suspended';
    resume() {
      return new Promise((resolve) => {
        resume = resolve;
      });
    }
    createGain() {
      return { gain: {}, connect() {} };
    }
    createBuffer() {
      return { copyToChannel() {} };
    }
    createBufferSource() {
      return {
        connect() {},
        start() {
          started++;
        },
      };
    }
  };
  t.after(() => delete globalThis.AudioContext);
  const audio = createSound();
  const pending = audio.play({ pcm: new Float32Array(2), sampleRate: 48000 });
  audio.stop();
  resume();
  await pending;
  assert.equal(started, 0);
});

function installAudio(t, session) {
  const starts = [];
  let context;
  class Context {
    currentTime = 0;
    state = 'running';
    constructor() {
      context = this;
    }
    addEventListener(event, handle) {
      if (event === 'statechange') this.changed = handle;
    }
    createGain() {
      return { gain: { setTargetAtTime() {} }, connect() {} };
    }
    createBuffer() {
      return { copyToChannel() {} };
    }
    createBufferSource() {
      return {
        connect() {},
        start(...args) {
          starts.push(args);
        },
        stop() {},
        disconnect() {},
      };
    }
    async resume() {
      this.state = 'running';
      this.changed();
    }
  }
  const old = Object.getOwnPropertyDescriptor(navigator, 'audioSession');
  Object.defineProperty(navigator, 'audioSession', { value: session, configurable: true });
  globalThis.AudioContext = Context;
  t.after(() => {
    delete globalThis.AudioContext;
    if (old) Object.defineProperty(navigator, 'audioSession', old);
    else delete navigator.audioSession;
  });
  return {
    starts,
    get ctx() {
      return context;
    },
  };
}

const demo = { pcm: new Float32Array(48000), sampleRate: 48000, duration: 1 };
test('playback routing follows the exhibit through loading and play, and releases on mute and exit', async (t) => {
  const session = { type: 'auto' };
  installAudio(t, session);
  const audio = createSound();
  assert.equal(session.type, 'auto');
  assert.equal(await audio.play(demo), true);
  assert.equal(session.type, 'playback');
  audio.finishLoad();
  assert.equal(session.type, 'playback');
  audio.toggle();
  assert.equal(session.type, 'auto');
  audio.toggle();
  assert.equal(session.type, 'playback');
  audio.stop();
  assert.equal(session.type, 'auto');
});

test('WebKit interruption recovery continues the same clock and never restarts the disk', async (t) => {
  const runtime = installAudio(t, undefined);
  const blocked = [];
  const audio = createSound((value) => blocked.push(value));
  await audio.play(demo);
  runtime.ctx.currentTime = 0.35;
  runtime.ctx.state = 'interrupted';
  runtime.ctx.changed();
  assert.equal(blocked.at(-1), true);
  assert.equal(await audio.resume(), true);
  assert.equal(blocked.at(-1), false);
  assert.equal(audio.elapsed, 0.35);
  assert.equal(runtime.starts.length, 1);
  audio.stop();
});

test('an unsupported audio session type cannot prevent playback', async (t) => {
  const runtime = installAudio(t, Object.freeze({ type: 'auto' }));
  const audio = createSound();
  assert.equal(await audio.play(demo), true);
  assert.equal(runtime.starts.length, 1);
  audio.stop();
});
