// sound.js — WORD TRAPDOOR sounds: tiny WebAudio blips made in code (no audio files).
// Tile picks tick, drops thud, trapdoor chains chime higher with every link.

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function pickSound() {
  tone(620, 0.07, 'triangle', 0.08);
}

export function dropSound() {
  tone(180, 0.16, 'sine', 0.16);
  tone(90, 0.2, 'sine', 0.12, 0.02);
}

export function chainSound(depth) {
  const base = 520 * Math.pow(1.18, depth);
  tone(base, 0.14, 'triangle', 0.14);
  tone(base * 1.5, 0.18, 'triangle', 0.1, 0.05);
}

export function invalidSound() {
  tone(140, 0.12, 'square', 0.05);
}

export function winSound() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.09));
}

export function loseSound() {
  [392, 330, 262].forEach((f, i) => tone(f, 0.24, 'sine', 0.1, i * 0.11));
}
