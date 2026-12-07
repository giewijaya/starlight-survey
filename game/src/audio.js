// Starlight Survey — sound: small WebAudio syntheses, no audio files. A scan hum, a
// discovery chime that climbs with the find's tier, a dock clunk and a warning beep.
// The context opens on the first user gesture, as browsers require; M mutes.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.12),
  scanStart: () => tone(220, 0.5, 'sine', 0.1, 0, 440),
  discovery: (tier) => {
    const base = tier === 'legendary' ? 523 : tier === 'rare' ? 440 : 349;
    tone(base, 0.16, 'triangle', 0.16);
    tone(base * 1.25, 0.18, 'triangle', 0.16, 0.09);
    tone(base * 1.5, 0.3, 'triangle', 0.18, 0.18);
    if (tier === 'legendary') tone(base * 2, 0.5, 'sine', 0.14, 0.27);
  },
  dock: () => {
    tone(140, 0.12, 'square', 0.1);
    tone(210, 0.14, 'triangle', 0.12, 0.08);
  },
  warn: () => tone(196, 0.16, 'square', 0.1),
  fanfare: () => {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.24, 'triangle', 0.15, i * 0.11));
  },
};
