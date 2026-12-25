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
