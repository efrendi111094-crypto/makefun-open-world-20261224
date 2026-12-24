// Tiny synthesized sound: footsteps, chimes, sword whooshes and a soft
// wandering melody — no audio files, everything from oscillators.
let ctx = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function tone(freq, dur = 0.15, type = 'sine', gain = 0.06, slide = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  step() { tone(120 + Math.random() * 40, 0.05, 'triangle', 0.015); },
  gallop() { tone(90, 0.07, 'triangle', 0.03); setTimeout(() => tone(80, 0.07, 'triangle', 0.025), 110); },
  pickup() { tone(880, 0.12, 'sine', 0.05); setTimeout(() => tone(1320, 0.16, 'sine', 0.045), 70); },
  shard() { [1046, 1318, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.05), i * 80)); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.055), i * 95)); },
  swing() { tone(620, 0.13, 'sawtooth', 0.02, -420); },
  hit() { tone(220, 0.1, 'square', 0.035, -90); },
  hurt() { tone(180, 0.2, 'square', 0.05, -70); },
  coin() { tone(1568, 0.09, 'square', 0.025); setTimeout(() => tone(2093, 0.14, 'square', 0.02), 60); },
  discover() { tone(784, 0.3, 'sine', 0.05); setTimeout(() => tone(1175, 0.4, 'sine', 0.04), 130); },
};
const MELODY = [392, 440, 523, 587, 523, 440, 392, 330, 392, 440, 494, 440, 392, 0, 330, 0];
export function startMusic(state) {
  let step = 0;
  setInterval(() => {
    if (muted || !ctx || state.paused) return;
    const f = MELODY[step % MELODY.length]; step++;
    if (f) tone(f, 0.55, 'triangle', 0.016);
    if (step % 4 === 0) tone(196, 1.4, 'sine', 0.012);
  }, 460);
}
export function unlockAudio() { ensure(); }
