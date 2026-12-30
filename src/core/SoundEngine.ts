import type { ClickSound, ErrorSound } from './settings';

// Every sound is made here with the Web Audio API, so there is nothing to download.
let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let step = 0;

function audio(): AudioContext {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}
function hiss(ctx: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate * .25, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
  return noise;
}
interface Tone { from: number; to?: number; length: number; level: number; shape?: OscillatorType; delay?: number }
function tone(ctx: AudioContext, volume: number, { from, to, length, level, shape = 'sine', delay = 0 }: Tone) {
  const at = ctx.currentTime + delay, source = ctx.createOscillator(), gain = ctx.createGain();
  source.type = shape; source.frequency.setValueAtTime(from, at);
  if (to) source.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume * level), at + .003); gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  source.connect(gain).connect(ctx.destination); source.start(at); source.stop(at + length + .02);
}
interface Burst { filter: BiquadFilterType; at: number; q?: number; length: number; level: number; delay?: number }
function burst(ctx: AudioContext, volume: number, { filter, at: frequency, q = 1, length, level, delay = 0 }: Burst) {
  const at = ctx.currentTime + delay, source = ctx.createBufferSource(), shape = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = hiss(ctx); shape.type = filter; shape.frequency.value = frequency; shape.Q.value = q;
  gain.gain.setValueAtTime(volume * level, at); gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  source.connect(shape).connect(gain).connect(ctx.destination); source.start(at, Math.random() * .1); source.stop(at + length + .02);
}
const vary = (value: number, share = .06) => value * (1 + (Math.random() - .5) * 2 * share);
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
/** Climbs and falls through a five-note scale, so any run of keys makes a tune. */
const note = (base: number) => { step = (step + [1, 2, -1, 3, -2, 1][Math.floor(Math.random() * 6)]! + scale.length) % scale.length; return base * 2 ** (scale[step]! / 12); };

const clicks: Record<Exclude<ClickSound, 'off'>, (ctx: AudioContext, volume: number, key: string) => void> = {
  soft: (ctx, v) => { burst(ctx, v, { filter: 'lowpass', at: vary(1500), length: .035, level: .35 }); tone(ctx, v, { from: vary(210), to: 120, length: .04, level: .12 }); },
  thock: (ctx, v) => { tone(ctx, v, { from: vary(180), to: 85, length: .075, level: .42 }); burst(ctx, v, { filter: 'lowpass', at: vary(900), length: .045, level: .45 }); },
  clicky: (ctx, v) => { burst(ctx, v, { filter: 'bandpass', at: vary(4200), q: 3, length: .018, level: .75 }); burst(ctx, v, { filter: 'bandpass', at: vary(3100), q: 4, length: .02, level: .5, delay: .045 }); tone(ctx, v, { from: 240, to: 140, length: .03, level: .12 }); },
  typewriter: (ctx, v, key) => { burst(ctx, v, { filter: 'highpass', at: vary(1900), length: .028, level: .55 }); tone(ctx, v, { from: vary(330), to: 110, length: .05, level: .28, shape: 'triangle' }); if (/[.!?]/.test(key)) tone(ctx, v, { from: 2093, length: .9, level: .16, delay: .06 }); },
  hoof: (ctx, v, key) => { const low = key === ' ' ? 330 : vary(520, .12); tone(ctx, v, { from: low, to: low * .55, length: .07, level: .4, shape: 'triangle' }); burst(ctx, v, { filter: 'bandpass', at: low * 2.1, q: 5, length: .05, level: .8 }); },
  pop: (ctx, v) => tone(ctx, v, { from: vary(420), to: 980, length: .055, level: .28 }),
  bubble: (ctx, v) => tone(ctx, v, { from: vary(260, .2), to: vary(820, .2), length: .11, level: .24 }),
  wood: (ctx, v) => { tone(ctx, v, { from: vary(880, .1), to: 760, length: .06, level: .3 }); burst(ctx, v, { filter: 'bandpass', at: 1300, q: 6, length: .03, level: .5 }); },
  marimba: (ctx, v) => { const f = note(262); tone(ctx, v, { from: f, length: .32, level: .3 }); tone(ctx, v, { from: f * 4, length: .07, level: .08 }); },
  piano: (ctx, v) => { const f = note(262); for (const [part, level] of [[1, .22], [2, .09], [3, .045], [4, .02]] as const) tone(ctx, v, { from: f * part, length: .7 / part + .15, level, shape: 'triangle' }); },
  harp: (ctx, v) => { const f = note(392); tone(ctx, v, { from: f, length: .75, level: .18, shape: 'triangle' }); tone(ctx, v, { from: f * 2.003, length: .4, level: .06 }); },
  chip: (ctx, v) => tone(ctx, v, { from: note(330), length: .07, level: .09, shape: 'square' }),
  drum: (ctx, v, key) => key === ' ' ? tone(ctx, v, { from: 150, to: 45, length: .2, level: .6 }) : burst(ctx, v, { filter: 'highpass', at: vary(7000), length: .04, level: .35 }),
  beep: (ctx, v) => tone(ctx, v, { from: 800, length: .04, level: .12, shape: 'square' }),
};
const errors: Record<Exclude<ErrorSound, 'off'>, (ctx: AudioContext, volume: number) => void> = {
  low: (ctx, v) => tone(ctx, v, { from: 200, to: 150, length: .14, level: .22, shape: 'sawtooth' }),
  thud: (ctx, v) => { tone(ctx, v, { from: 120, to: 48, length: .16, level: .6 }); burst(ctx, v, { filter: 'lowpass', at: 400, length: .07, level: .6 }); },
  buzz: (ctx, v) => { tone(ctx, v, { from: 118, length: .16, level: .16, shape: 'square' }); tone(ctx, v, { from: 124, length: .16, level: .16, shape: 'square' }); },
  knock: (ctx, v) => { for (const delay of [0, .08]) tone(ctx, v, { from: 300, to: 180, length: .05, level: .4, shape: 'triangle', delay }); },
  glass: (ctx, v) => { for (const [from, delay] of [[2637, 0], [3520, .02], [4186, .045]] as const) tone(ctx, v, { from, length: .22, level: .08, delay }); burst(ctx, v, { filter: 'highpass', at: 5000, length: .09, level: .25 }); },
};
/** Sound is a nicety: a browser without it, or one that blocks it, must never stop the typing. */
const safely = (play: (ctx: AudioContext) => void) => { try { play(audio()); } catch { /* Silent is fine. */ } };

export const playClick = (sound: ClickSound, volume: number, key = 'a') => { if (sound !== 'off' && volume > 0) safely(ctx => clicks[sound](ctx, volume, key)); };
export const playError = (sound: ErrorSound, volume: number) => { if (sound !== 'off' && volume > 0) safely(ctx => errors[sound](ctx, volume)); };
export const playWarning = (volume: number) => safely(ctx => { for (const delay of [0, .22]) tone(ctx, volume, { from: 660, length: .16, level: .2, shape: 'triangle', delay }); });

export type GameSound = 'hoof' | 'leap' | 'land' | 'crash' | 'laser' | 'boom' | 'shield' | 'draw' | 'loose' | 'strike' | 'chime' | 'drop' | 'ring' | 'splash' | 'gust' | 'lantern' | 'win' | 'slip' | 'bell';
const effects: Record<GameSound, (ctx: AudioContext, volume: number, pitch: number) => void> = {
  hoof: (ctx, v, p) => { tone(ctx, v, { from: vary(96 * p, .1), to: 46, length: .09, level: .5 }); burst(ctx, v, { filter: 'lowpass', at: vary(620 * p, .15), length: .06, level: .34 }); },
  leap: (ctx, v) => burst(ctx, v, { filter: 'bandpass', at: 700, q: .7, length: .24, level: .22 }),
  land: (ctx, v) => { for (const delay of [0, .07]) { tone(ctx, v, { from: 90, to: 38, length: .16, level: .7, delay }); burst(ctx, v, { filter: 'lowpass', at: 480, length: .1, level: .5, delay }); } },
  crash: (ctx, v) => { for (const [from, delay] of [[420, 0], [310, .05], [520, .13], [260, .21]] as const) { tone(ctx, v, { from: vary(from), to: from * .7, length: .09, level: .34, shape: 'triangle', delay }); burst(ctx, v, { filter: 'bandpass', at: from * 3, q: 2, length: .06, level: .5, delay }); } },
  laser: (ctx, v, p) => { tone(ctx, v, { from: 1500 * p, to: 260, length: .11, level: .1, shape: 'sawtooth' }); tone(ctx, v, { from: 900 * p, to: 180, length: .09, level: .12 }); },
  boom: (ctx, v) => { tone(ctx, v, { from: 130, to: 30, length: .5, level: .8 }); burst(ctx, v, { filter: 'lowpass', at: 900, length: .24, level: .8 }); burst(ctx, v, { filter: 'lowpass', at: 300, length: .24, level: .7, delay: .1 }); },
  shield: (ctx, v) => { tone(ctx, v, { from: 82, to: 41, length: .6, level: .7, shape: 'sawtooth' }); burst(ctx, v, { filter: 'lowpass', at: 500, length: .24, level: 1 }); },
  draw: (ctx, v, p) => burst(ctx, v, { filter: 'bandpass', at: 360 + 240 * p, q: 7, length: .07, level: .3 }),
  loose: (ctx, v) => { tone(ctx, v, { from: 190, to: 120, length: .2, level: .4, shape: 'triangle' }); burst(ctx, v, { filter: 'highpass', at: 2600, length: .16, level: .16 }); },
  strike: (ctx, v) => { tone(ctx, v, { from: 170, to: 70, length: .13, level: .8 }); burst(ctx, v, { filter: 'lowpass', at: 1500, length: .06, level: .7 }); },
  chime: (ctx, v, p) => { for (const [part, level, delay] of [[1, .16, 0], [1.5, .1, .07], [2, .08, .14]] as const) tone(ctx, v, { from: 660 * p * part, length: .5, level, delay }); },
  drop: (ctx, v, p) => { tone(ctx, v, { from: 140 * p, to: 58, length: .2, level: .85 }); burst(ctx, v, { filter: 'lowpass', at: 700, length: .09, level: .6 }); },
  ring: (ctx, v, p) => { tone(ctx, v, { from: 880 * p, length: .6, level: .13 }); tone(ctx, v, { from: 1320 * p, length: .4, level: .07, delay: .05 }); },
  splash: (ctx, v) => { burst(ctx, v, { filter: 'bandpass', at: 1100, q: .6, length: .24, level: .7 }); burst(ctx, v, { filter: 'highpass', at: 3000, length: .22, level: .3, delay: .06 }); },
  gust: (ctx, v) => burst(ctx, v, { filter: 'bandpass', at: 420, q: .8, length: .24, level: .18 }),
  lantern: (ctx, v, p) => { tone(ctx, v, { from: 392 * p, length: .9, level: .14 }); tone(ctx, v, { from: 784 * p, length: .5, level: .05 }); },
  win: (ctx, v) => { for (const [index, from] of [523, 659, 784, 1047].entries()) tone(ctx, v, { from, length: .45, level: .16, shape: 'triangle', delay: index * .1 }); },
  slip: (ctx, v) => tone(ctx, v, { from: 210, to: 140, length: .12, level: .24, shape: 'triangle' }),
  bell: (ctx, v) => { for (const [part, level] of [[1, .2], [2.4, .1], [3.9, .05]] as const) tone(ctx, v, { from: 620 * part, length: 1.1 / part, level }); },
};
/** `pitch` is 1 for the usual sound. A run of good ones can climb. */
export const playGame = (sound: GameSound, volume: number, pitch = 1) => { if (volume > 0) safely(ctx => effects[sound](ctx, volume, pitch)); };

export const clickSounds: { value: ClickSound; label: string }[] = [
  { value: 'off', label: 'Silent' }, { value: 'soft', label: 'Soft key' }, { value: 'thock', label: 'Deep thock' }, { value: 'clicky', label: 'Clicky switch' }, { value: 'typewriter', label: 'Typewriter' }, { value: 'hoof', label: 'Hoofbeats' },
  { value: 'pop', label: 'Pop' }, { value: 'bubble', label: 'Bubbles' }, { value: 'wood', label: 'Wood block' }, { value: 'marimba', label: 'Marimba' }, { value: 'piano', label: 'Piano' }, { value: 'harp', label: 'Harp' }, { value: 'chip', label: 'Arcade' }, { value: 'drum', label: 'Drum kit' }, { value: 'beep', label: 'Beep' },
];
export const errorSounds: { value: ErrorSound; label: string }[] = [
  { value: 'off', label: 'Silent' }, { value: 'low', label: 'Low note' }, { value: 'thud', label: 'Thud' }, { value: 'buzz', label: 'Buzz' }, { value: 'knock', label: 'Two knocks' }, { value: 'glass', label: 'Glass' },
];
