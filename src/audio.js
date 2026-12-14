// Frost Ember Pinball — sound: every blip is synthesised with WebAudio
// oscillators. No audio files, no network, starts on first user gesture.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, duration, type = 'square', volume = 0.5, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sfx = {
  flipper() { tone(180, 0.06, 'square', 0.35, 90); },
  bumper(index) { tone([880, 660, 990][index % 3], 0.14, 'triangle', 0.6, [440, 330, 495][index % 3]); },
  slingshot() { tone(300, 0.09, 'sawtooth', 0.3, 140); },
  target() { tone(520, 0.1, 'square', 0.45, 260); tone(1040, 0.12, 'triangle', 0.35, null, 0.05); },
  lane() { tone(784, 0.12, 'sine', 0.5); tone(1175, 0.16, 'sine', 0.45, null, 0.07); },
  ramp() { tone(392, 0.35, 'triangle', 0.5, 1175); tone(784, 0.3, 'sine', 0.35, 1568, 0.08); },
  spinner() { tone(1500, 0.04, 'square', 0.16, 1200); },
  saucer() { tone(240, 0.22, 'sine', 0.55, 720); },
  launch(power) { tone(140 + power * 160, 0.28, 'sawtooth', 0.4, 700 + power * 700); },
  drain() { tone(420, 0.5, 'triangle', 0.5, 70); },
  gameOver() { [523, 392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.5, null, i * 0.17)); },
  multiplier() { [659, 784, 988].forEach((f, i) => tone(f, 0.14, 'square', 0.32, null, i * 0.06)); },
};

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.32;
}
