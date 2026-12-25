import { createArcadeAudio } from './arcade-audio.js';
// One hardware clock for the sound, progress indicator and tape reels.
export function createSound() {
  let arcade,
    ctx,
    bus,
    source,
    started,
    wallStart,
    muted = false,
    generation = 0;
  async function play(tape) {
    const request = ++generation;
    wallStart = performance.now();
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bus = ctx.createGain();
        bus.gain.value = muted ? 0 : 0.75;
        bus.connect(ctx.destination);
      }
      if (ctx.state !== 'running') await ctx.resume();
      if (request !== generation) return true;
      const clip = ctx.createBuffer(1, tape.pcm.length, tape.sampleRate);
      clip.copyToChannel(tape.pcm, 0);
      source = ctx.createBufferSource();
      source.buffer = clip;
      source.connect(bus);
      started = ctx.currentTime;
      source.start(started);
      return true;
    } catch {
      return false;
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
    fx,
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
      arcade?.stop();
      arcade = null;
      generation++;
      source?.stop();
      source?.disconnect();
      source = null;
    },
    toggle() {
      muted = !muted;
      if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.75, ctx.currentTime, 0.009);
      return muted;
    },
  };
}
