// ─── Sound Engine ──────────────────────────────────────────────────────────
// Generates click/error/warning sounds using Web Audio API.
// No external audio files required.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Silently fail if audio context is not available
  }
}

export function playClickSound(volume: number) {
  playTone(800, 0.04, volume, 'square');
}

export function playErrorSound(volume: number) {
  playTone(200, 0.12, volume, 'sawtooth');
}

export function playWarningSound(volume: number) {
  playTone(440, 0.2, volume, 'triangle');
  setTimeout(() => playTone(440, 0.2, volume, 'triangle'), 250);
}
