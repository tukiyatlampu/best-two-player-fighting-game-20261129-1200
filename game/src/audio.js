// Audio: tiny synthesized harbour-fight sounds from WebAudio — no files,
// no network. Everything is generated from oscillators and noise bursts
// the first time the player interacts (browser autoplay rules).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, seconds, type = 'square', gain = 0.05, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

function noise(seconds, gain = 0.08) {
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(amp).connect(ctx.destination);
  src.start();
}

/** Play the sound for one simulation event. */
export function playEvent(event) {
  if (!ctx || muted) return;
  switch (event.type) {
    case 'hit': noise(0.09, 0.12); tone(160, 0.08, 'square', 0.05, 70); break;
    case 'blocked': tone(320, 0.05, 'triangle', 0.06); break;
    case 'cast': tone(500, 0.16, 'sine', 0.05, 980); break;
    case 'snare': tone(240, 0.2, 'sawtooth', 0.05, 90); noise(0.12, 0.05); break;
    case 'trapdown': tone(190, 0.07, 'triangle', 0.04); break;
    case 'cleared': noise(0.07, 0.09); tone(700, 0.06, 'square', 0.04, 900); break;
    case 'ko': tone(392, 0.5, 'square', 0.07); setTimeout(() => tone(523, 0.6, 'square', 0.07), 120); break;
    case 'fight': tone(660, 0.12, 'square', 0.06); break;
    default: break;
  }
}
