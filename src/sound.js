import { createArcadeAudio } from './arcade-audio.js';

// WebKit can treat Web Audio as ambient sound on iPad. Request the same
// routing as media playback while an exhibit is audible, then give it back.
function playbackSession() {
  let previous;
  return (active) => {
    try {
      const session = globalThis.navigator?.audioSession;
      if (!session) return;
      if (active && previous === undefined && session.type !== 'playback') {
        previous = session.type;
        session.type = 'playback';
      } else if (!active && previous !== undefined) {
        if (session.type === 'playback') session.type = previous;
        previous = undefined;
      }
    } catch {
      // The session API is optional. A browser may expose it read-only.
      previous = undefined;
    }
  };
}

// One hardware clock for the sound, progress indicator and tape reels.
export function createSound(onBlocked = () => {}) {
  const route = playbackSession();
  let arcade, ctx, bus, source, started, wallStart, pending, testTone;
  let muted = false,
    active = false,
    generation = 0;

  function updateSession() {
    route(!muted && (active || !!testTone));
  }

  function stateChanged() {
    onBlocked(active && !!ctx && ctx.state !== 'running');
    if (ctx?.state === 'running') startPending();
  }

  function prepare() {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.gain.value = muted ? 0 : 0.75;
      bus.connect(ctx.destination);
      ctx.addEventListener?.('statechange', stateChanged);
    }
  }

  // A tap may unblock a pending resume long after the original request.
  // Never replay a cancelled clip or start the same buffer twice.
  function startPending() {
    if (!pending || ctx.state !== 'running') return;
    const tape = pending;
    pending = null;
    const delay = (performance.now() - wallStart) / 1000;
    const offset = delay > 0.25 ? delay : 0;
    if (offset >= tape.duration) return;
    const clip = ctx.createBuffer(1, tape.pcm.length, tape.sampleRate);
    clip.copyToChannel(tape.pcm, 0);
    const player = ctx.createBufferSource();
    player.buffer = clip;
    player.connect(bus);
    started = ctx.currentTime - offset;
    player.start(ctx.currentTime, offset);
    source = player;
  }

  async function resume() {
    if (!active) return true;
    const request = generation;
    try {
      updateSession();
      prepare();
      if (ctx.state !== 'running') {
        onBlocked(true);
        await ctx.resume();
      }
      if (request !== generation) return true;
      stateChanged();
      return ctx.state === 'running';
    } catch {
      if (request !== generation) return true;
      onBlocked(true);
      return false;
    }
  }

  function play(tape) {
    generation++;
    active = true;
    pending = tape;
    wallStart = performance.now();
    return resume();
  }

  function finishLoad() {
    generation++;
    pending = null;
    source?.stop();
    source?.disconnect();
    source = null;
  }

  // The diagnostic uses the same gain and speaker connection as the games.
  // Run directly from the button gesture, even when the exhibit is paused.
  async function test() {
    if (muted) return false;
    const request = generation;
    try {
      route(true);
      prepare();
      if (ctx.state !== 'running') await ctx.resume();
      if (request !== generation || muted || ctx.state !== 'running') return false;
      testTone?.stop();
      const tone = ctx.createOscillator(),
        envelope = ctx.createGain();
      const now = ctx.currentTime;
      tone.frequency.setValueAtTime(440, now);
      tone.frequency.setValueAtTime(660, now + 0.22);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(0.14, now + 0.018);
      envelope.gain.linearRampToValueAtTime(0.14, now + 0.38);
      envelope.gain.linearRampToValueAtTime(0, now + 0.49);
      tone.connect(envelope).connect(bus);
      testTone = tone;
      tone.onended = () => {
        envelope.disconnect();
        if (testTone === tone) {
          testTone = null;
          updateSession();
        }
      };
      tone.start(now);
      tone.stop(now + 0.5);
      return true;
    } catch {
      return false;
    } finally {
      updateSession();
    }
  }

  function fx(type, value) {
    if (arcade) return arcade.fx(type, value);
    if (!ctx || !bus || muted) return;
    const [a, b, d] = { start: [195, 640, 0.14], point: [640, 1280, 0.1], crash: [170, 36, 0.38] }[type];
    const osc = ctx.createOscillator(),
      envelope = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type === 'crash' ? 'sawtooth' : 'square';
    osc.frequency.value = a;
    osc.frequency.exponentialRampToValueAtTime(b, t + d);
    envelope.gain.setValueAtTime(0.052, t);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(envelope).connect(bus);
    osc.start(t);
    osc.stop(t + d);
  }

  return {
    play,
    resume,
    finishLoad,
    test,
    fx,
    get muted() {
      return muted;
    },
    get elapsed() {
      return source ? ctx.currentTime - started : (performance.now() - wallStart) / 1000;
    },
    arcade(machine, pcm) {
      if (!ctx || !bus || machine === 'atari') return;
      arcade = createArcadeAudio(ctx, bus, machine, pcm);
    },
    pause(value) {
      arcade?.pause(value);
    },
    stop() {
      active = false;
      arcade?.stop();
      arcade = null;
      testTone?.stop();
      testTone = null;
      finishLoad();
      updateSession();
      onBlocked(false);
    },
    toggle() {
      muted = !muted;
      updateSession();
      if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.75, ctx.currentTime, 0.009);
      if (!muted) void resume();
      return muted;
    },
  };
}
