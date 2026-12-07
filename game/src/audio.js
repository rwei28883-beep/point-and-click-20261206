// audio.js — a tiny synthesized soundscape: river hush, plucked notes, small foley.
// No samples, no files; every sound is oscillators and filtered noise, made on the spot.

let ctx = null;
let master = null;
let muted = false;
let riverStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}

export function isMuted() {
  return muted;
}

// Browsers only let audio start from a gesture, so the first click calls this.
export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startRiver();
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.94 + white * 0.06; // brown-ish, so the river sounds low and soft
    data[i] = last * 3.2;
  }
  return buf;
}

function startRiver() {
  if (!ctx || riverStarted) return;
  riverStarted = true;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.055;
  const swell = ctx.createOscillator(); // slow breathing of the current against the posts
  swell.frequency.value = 0.09;
  const swellDepth = ctx.createGain();
  swellDepth.gain.value = 0.02;
  swell.connect(swellDepth).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  swell.start();
}

function tone(freq, { type = 'sine', gain = 0.12, attack = 0.008, decay = 0.5, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + decay);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + decay + 0.05);
}

function noiseBurst({ gain = 0.1, decay = 0.15, freq = 1200, q = 0.8, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.4);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
  src.stop(t0 + decay + 0.05);
}

// Named cues the story calls. A five-note dusk scale keeps every cue in the same key.
const SCALE = { c: 261.6, d: 293.7, e: 329.6, g: 392.0, a: 440.0, c5: 523.3, e5: 659.3 };

export const sfx = {
  step() { noiseBurst({ gain: 0.028, decay: 0.07, freq: 300, q: 0.6 }); },
  blip() { tone(SCALE.e, { type: 'triangle', gain: 0.05, decay: 0.12 }); },
  pickup() { tone(SCALE.g, { type: 'triangle', gain: 0.1, decay: 0.35 }); tone(SCALE.c5, { type: 'triangle', gain: 0.08, decay: 0.45, delay: 0.07 }); },
  unlock() { noiseBurst({ gain: 0.12, decay: 0.06, freq: 2600, q: 4 }); tone(1180, { gain: 0.05, decay: 0.18, delay: 0.05 }); },
  clank() { tone(196, { type: 'square', gain: 0.035, decay: 0.22 }); noiseBurst({ gain: 0.07, decay: 0.1, freq: 1900, q: 3 }); },
  squeak() { tone(840, { type: 'sawtooth', gain: 0.02, decay: 0.28, slide: -420 }); },
  pour() { noiseBurst({ gain: 0.09, decay: 0.7, freq: 700, q: 0.7 }); noiseBurst({ gain: 0.05, decay: 0.5, freq: 1100, q: 0.7, delay: 0.18 }); },
  rustle() { noiseBurst({ gain: 0.08, decay: 0.35, freq: 2400, q: 0.5 }); },
  match() { noiseBurst({ gain: 0.16, decay: 0.22, freq: 3400, q: 0.6 }); tone(90, { gain: 0.05, decay: 0.5, delay: 0.1 }); },
  bell() { tone(SCALE.e5, { gain: 0.09, decay: 1.6 }); tone(SCALE.e5 * 2.76, { gain: 0.02, decay: 0.7 }); },
  deny() { tone(SCALE.d, { type: 'triangle', gain: 0.07, decay: 0.25, slide: -60 }); },
  win() {
    [SCALE.c, SCALE.e, SCALE.g, SCALE.c5, SCALE.e5].forEach((f, i) =>
      tone(f, { type: 'triangle', gain: 0.11, decay: 1.1, delay: i * 0.16 }));
    tone(SCALE.g / 2, { gain: 0.08, decay: 2.2, delay: 0.1 });
  },
};
