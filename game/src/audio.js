// Procedural WebAudio sounds for Ember Tide: every card snap, shield ring
// and victory flourish is synthesised live, so the game ships no audio
// files and makes no network requests.
let context = null;
let masterBus = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (!context) {
    const Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return null;
    context = new Constructor();
    // One gentle compressor on the master bus keeps stacked card snaps and
    // fanfare notes from clipping when several sounds land together.
    masterBus = context.createDynamicsCompressor();
    masterBus.threshold.value = -18;
    masterBus.ratio.value = 6;
    masterBus.connect(context.destination);
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone({ frequency, endFrequency, type = "sine", seconds = 0.18, gain = 0.16, delay = 0 }) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + seconds);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(envelope).connect(masterBus || ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.12, gain = 0.1, delay = 0, filterFrequency = 1800 }) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFrequency;
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(envelope).connect(masterBus || ctx.destination);
  source.start(start);
}

const SUIT_PITCH = { ember: 523, tide: 392, gale: 659, stone: 262 };

export function playCardSound(card) {
  noiseBurst({ seconds: 0.09, gain: 0.14, filterFrequency: 2600 }); // the snap of cardstock
  const base = SUIT_PITCH[card.suit] || 440;
  if (card.kind === "strike" || card.kind === "gambit") {
    tone({ frequency: base * 1.5, endFrequency: base * 0.6, type: "sawtooth", seconds: 0.22, gain: 0.1 });
  } else if (card.kind === "shield") {
    tone({ frequency: base, type: "triangle", seconds: 0.35, gain: 0.16 });
    tone({ frequency: base * 2, type: "sine", seconds: 0.3, gain: 0.08, delay: 0.04 });
  } else if (card.kind === "mend") {
    tone({ frequency: base, endFrequency: base * 1.5, type: "sine", seconds: 0.4, gain: 0.14 });
  } else {
    tone({ frequency: base, endFrequency: base * 2, type: "triangle", seconds: 0.25, gain: 0.12 });
  }
}

export function playHurtSound() {
  tone({ frequency: 160, endFrequency: 70, type: "square", seconds: 0.28, gain: 0.12 });
  noiseBurst({ seconds: 0.16, gain: 0.1, filterFrequency: 500 });
}

export function playTurnSound() {
  tone({ frequency: 880, type: "sine", seconds: 0.12, gain: 0.08 });
  tone({ frequency: 1175, type: "sine", seconds: 0.16, gain: 0.08, delay: 0.09 });
}

export function playVictoryFanfare() {
  [523, 659, 784, 1047, 784, 1047].forEach((frequency, i) => {
    tone({ frequency, type: "triangle", seconds: 0.42, gain: 0.16, delay: i * 0.16 });
  });
  noiseBurst({ seconds: 0.5, gain: 0.05, delay: 0.5, filterFrequency: 4200 });
}

export function playDefeatDirge() {
  [392, 370, 349, 262].forEach((frequency, i) => {
    tone({ frequency, endFrequency: frequency * 0.94, type: "sine", seconds: 0.55, gain: 0.15, delay: i * 0.3 });
  });
}
