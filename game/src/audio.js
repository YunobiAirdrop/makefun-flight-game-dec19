// Synthesised sound: radial engine, wind rush, ring chimes, satchel
// bells, stall horn and the landing thump. No audio files, M mutes.

let ctx = null;
let engineOsc = null, engineGain = null, windGain = null, master = null;
export let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  master.connect(ctx.destination);

  // Engine: two detuned saws through a lowpass, pitch follows throttle.
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 62;
  const engineOsc2 = ctx.createOscillator();
  engineOsc2.type = 'square';
  engineOsc2.frequency.value = 31;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(master);
  engineOsc.start();
  engineOsc2.start();
  engineOsc._sub = engineOsc2;

  // Wind: filtered noise, gain follows airspeed.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 780;
  windGain = ctx.createGain();
  windGain.gain.value = 0;
  noise.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(master);
  noise.start();
}

export function updateAudio(throttle, speed, flying) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  const rpm = flying ? 48 + throttle * 86 : 0;
  engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
  engineOsc._sub.frequency.setTargetAtTime(rpm / 2, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0, t, 0.12);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.11, speed / 900) : 0, t, 0.15);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.85;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.16, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  ring() { tone(880, 0.35, 'sine', 0.18); tone(1318, 0.45, 'sine', 0.14, 0.07); },
  satchel() { tone(1174, 0.3, 'triangle', 0.2); tone(1568, 0.4, 'triangle', 0.16, 0.08); tone(2093, 0.5, 'sine', 0.1, 0.16); },
  missed() { tone(220, 0.4, 'sawtooth', 0.08); tone(185, 0.5, 'sawtooth', 0.08, 0.12); },
  stall() { tone(392, 0.22, 'square', 0.07); },
  gear() { tone(196, 0.18, 'triangle', 0.16); tone(147, 0.24, 'triangle', 0.14, 0.1); },
  thump() { tone(68, 0.5, 'sine', 0.34); tone(49, 0.7, 'sine', 0.26, 0.05); },
  crash() { tone(90, 0.9, 'sawtooth', 0.22); tone(55, 1.2, 'sine', 0.3, 0.08); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.17, i * 0.13)); },
  click() { tone(660, 0.08, 'triangle', 0.1); },
};
