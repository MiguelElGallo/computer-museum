import { asset } from './asset.js';

// Two interleaved signed 8-bit streams, 16 seconds at 10 kHz.
let music;
export function loadMusic() {
  music ??= fetch(asset('skywake.pcm'))
    .then(async (response) => {
      const pcm = new Int8Array(await response.arrayBuffer());
      if (pcm.length !== 320000) throw Error('Incomplete Skywake sample');
      return pcm;
    })
    .catch(() => {
      music = null;
      return null;
    });
  return music;
}
export function createArcadeAudio(ctx, bus, machine, pcm) {
  const mixer = ctx.createGain();
  mixer.connect(bus);
  const voices = [];
  let paused = false;
  const sound = (slot, node, dest = mixer) => {
    voices[slot]?.stop();
    voices[slot] = node;
    node.connect(dest);
    node.start();
  };
  function stop() {
    for (const node of voices) node?.stop();
    mixer.disconnect();
  }
  function pause(value) {
    if (value === paused) return;
    paused = value;
    mixer.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.015);
  }
  if (machine === 'ti') {
    // TMS9919-style mono effects. Each frame writes a 10-bit divider
    // and a volume attenuated in 2 dB steps to one of three tone channels.
    const clock = 3579545 / 32;
    const cues = {
      start: [0, 360, 1370, 13],
      jump: [0, 560, 970, 6],
      point: [1, 1540, 2230, 8],
      crash: [2, 710, 119, 18],
      win: [2, 420, 2610, 25],
    };
    const noise = ctx.createBuffer(1, 1024, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    let shift = 0x4000;
    for (let i = 0; i < samples.length; i++) {
      samples[i] = shift & 1 ? 1 : -1;
      shift = (shift >> 1) | (((shift ^ (shift >> 1)) & 1) << 14);
    }
    function fx(type) {
      const [slot, from, to, frames] = cues[type];
      const now = ctx.currentTime;
      const tone = ctx.createOscillator();
      tone.type = 'square';
      const env = ctx.createGain();
      for (let i = 0; i < frames; i++) {
        const f = i / (frames - 1);
        const divisor = Math.round(clock / (from * (to / from) ** f));
        tone.frequency.setValueAtTime(clock / divisor, now + i / 60);
        env.gain.setValueAtTime(0.074 * 10 ** (-Math.floor(10 * f * f) / 10), now + i / 60);
      }
      env.gain.linearRampToValueAtTime(0, now + frames / 60);
      env.connect(mixer);
      sound(slot, tone, env);
      tone.onended = () => env.disconnect();
      tone.stop(now + frames / 60);
      if (type === 'crash') {
        const burst = ctx.createBufferSource();
        burst.buffer = noise;
        burst.playbackRate.value = 3579545 / 512 / ctx.sampleRate;
        sound(3, burst, env);
      }
    }
    return { fx, pause, stop };
  }
  if (machine === 'dtk') {
    // One speaker, one square wave. Stepped timer divisors give the short
    // sweeps a distinctive PC buzz. A new effect cuts off the previous one.
    const cues = {
      start: [270, 1140, 0.14],
      hit: [540, 380, 0.058],
      wall: [860, 670, 0.032],
      point: [440, 1740, 0.18],
      crash: [370, 72, 0.32],
      win: [245, 1960, 0.4],
    };
    function fx(type) {
      const [from, to, duration] = cues[type];
      const now = ctx.currentTime;
      const osc = ctx.createOscillator(),
        envelope = ctx.createGain();
      osc.type = 'square';
      const steps = Math.ceil(duration / 0.014);
      for (let i = 0; i < steps; i++) {
        const hz = from * (to / from) ** (i / (steps - 1));
        const divisor = Math.round(1193182 / hz);
        osc.frequency.setValueAtTime(1193182 / divisor, now + (i * duration) / steps);
      }
      envelope.gain.setValueAtTime(0.053, now);
      envelope.gain.setValueAtTime(0.053, now + duration - 0.007);
      envelope.gain.linearRampToValueAtTime(0, now + duration);
      envelope.connect(mixer);
      sound(0, osc, envelope);
      osc.onended = () => envelope.disconnect();
      osc.stop(now + duration);
    }
    return { fx, pause, stop };
  }
  if (machine === 'c64') {
    // Two SID-like engine voices, one remaining oscillator for cues.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    filter.Q.value = 1.5;
    const volume = ctx.createGain();
    volume.gain.value = 0;
    filter.connect(volume).connect(mixer);
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      osc.type = i ? 'square' : 'sawtooth';
      osc.frequency.value = 42;
      sound(i, osc, filter);
    }
    function fx(type, rpm) {
      const t = ctx.currentTime;
      if (type === 'engine') {
        const gear = rpm > 0.84 ? 2 : rpm > 0.54 ? 1 : 0;
        const f = 36 + rpm * 136 - gear * 26;
        voices[0].frequency.setTargetAtTime(f, t, 0.048);
        voices[1].frequency.setTargetAtTime(f * 0.502, t, 0.056);
        filter.frequency.setTargetAtTime(190 + rpm * 490, t, 0.05);
        volume.gain.setTargetAtTime(rpm ? 0.033 + 0.021 * rpm : 0, t, 0.045);
        return;
      }
      const [a, b, d] = { start: [120, 375, 0.29], point: [450, 1080, 0.18], crash: [242, 30, 0.55] }[
        type
      ];
      const osc = ctx.createOscillator(),
        env = ctx.createGain();
      osc.type = type === 'crash' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(a, t);
      osc.frequency.exponentialRampToValueAtTime(b, t + d);
      env.gain.setValueAtTime(0.14, t);
      env.gain.exponentialRampToValueAtTime(0.001, t + d);
      env.connect(mixer);
      sound(2, osc, env);
      osc.stop(t + d);
    }
    return { fx, stop, pause };
  }
  // Paula-style hard routing. Music occupies 0 (left) and 1 (right).
  // Impacts use 2 (right), cannon pulses and launch use 3 (left).
  const pair = ctx.createChannelMerger(2);
  pair.connect(mixer);
  const lines = Array.from({ length: 4 }, (_, i) => {
    const line = ctx.createGain();
    line.gain.value = i < 2 ? 0.24 : 0.42;
    line.connect(pair, 0, i === 0 || i === 3 ? 0 : 1);
    return line;
  });
  const play = (slot, buffer, loop = false) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    sound(slot, source, lines[slot]);
  };
  if (pcm) {
    for (let i = 0; i < 2; i++) {
      const track = ctx.createBuffer(1, pcm.length / 2, 10000);
      const samples = track.getChannelData(0);
      for (let j = 0; j < samples.length; j++) samples[j] = pcm[2 * j + i] / 128;
      play(i, track, true);
    }
  }
  const bank = {};
  for (const [name, from, to, duration, noise, gain] of [
    ['start', 240, 1040, 0.37, 0.03, 0.35],
    ['laser', 1300, 155, 0.085, 0.025, 0.18],
    ['point', 301, 54, 0.22, 0.52, 0.52],
    ['hit', 198, 52, 0.28, 0.66, 0.62],
    ['crash', 154, 27, 0.7, 0.8, 0.76],
  ]) {
    const sample = ctx.createBuffer(1, Math.round(duration * 12000), 12000);
    const values = sample.getChannelData(0);
    let phase = 0,
      seed = 711,
      rumble = 0;
    for (let j = 0; j < values.length; j++) {
      const p = j / values.length;
      phase += (2 * Math.PI * from * (to / from) ** p) / 12000;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      rumble = 0.72 * rumble + 0.28 * (seed / 2147483648 - 1);
      const raw = (1 - noise) * Math.sin(phase) + noise * rumble * 1.6;
      values[j] = Math.max(-128, Math.min(127, Math.round(127 * gain * raw * (1 - p) ** 2))) / 128;
    }
    bank[name] = sample;
  }
  return {
    stop,
    pause,
    fx(type) {
      play(type === 'laser' || type === 'start' ? 3 : 2, bank[type]);
    },
  };
}
