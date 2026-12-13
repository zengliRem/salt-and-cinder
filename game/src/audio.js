// Salt & Cinder — synthesised sound effects (WebAudio, no audio files).
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  card: () => tone(520, 0.09, 'triangle', 0.08, 760),
  hit: () => { tone(180, 0.14, 'square', 0.07, 70); tone(90, 0.18, 'sine', 0.14, 45); },
  hurt: () => tone(140, 0.22, 'sawtooth', 0.09, 65),
  block: () => tone(300, 0.12, 'triangle', 0.1, 210),
  heal: () => { tone(523, 0.16, 'sine', 0.09); tone(784, 0.22, 'sine', 0.09, null, 0.1); },
  gold: () => { tone(988, 0.09, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  power: () => { tone(392, 0.2, 'triangle', 0.1); tone(587, 0.26, 'triangle', 0.1, null, 0.12); },
  death: () => tone(320, 0.4, 'sawtooth', 0.07, 60),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.17)),
  click: () => tone(660, 0.06, 'triangle', 0.06),
  turn: () => tone(440, 0.1, 'sine', 0.07, 349),
};
