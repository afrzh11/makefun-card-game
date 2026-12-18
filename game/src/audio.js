// Tiny synthesized sound effects — no audio files, all WebAudio.
// A soft warung "ting" for playing a card, a thump for damage,
// a warm arpeggio for combos and wins.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  play() { tone(880, 0.12, 'triangle', 0.1); tone(1320, 0.1, 'sine', 0.07, 0.05); },
  hit() { tone(180, 0.18, 'square', 0.08, 0, 70); },
  hurt() { tone(240, 0.2, 'sawtooth', 0.06, 0, 110); },
  heal() { tone(523, 0.14, 'sine', 0.09); tone(784, 0.18, 'sine', 0.09, 0.09); },
  combo() { [659, 880, 1175].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, i * 0.07)); },
  burn() { tone(320, 0.25, 'sawtooth', 0.05, 0, 90); },
  draw() { tone(990, 0.06, 'sine', 0.05); },
  turn() { tone(440, 0.1, 'triangle', 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, i * 0.16)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
