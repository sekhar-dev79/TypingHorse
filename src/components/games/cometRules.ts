import type { Gait } from '../../lib/gaits';
import type { WordGo } from './gameWords';

export const SHIELDS = 4;
export const WAVES = 6;
/** Right letters in a row, without a slip, that mend one shield. */
export const MEND = 60;
export const cometLevels: { id: Gait; label: string; wpm: number; note: string }[] = [
  { id: 'walk', label: 'Cadet', wpm: 14, note: 'Short words, a few at a time' }, { id: 'trot', label: 'Pilot', wpm: 26, note: 'Everyday words' },
  { id: 'canter', label: 'Captain', wpm: 42, note: 'More rocks, longer words' }, { id: 'gallop', label: 'Admiral', wpm: 66, note: 'For quick hands' },
];
export interface Rock { id: number; words: string[]; part: number; typed: number; errors: number; left: number; total: number; x: number; y: number; big: boolean; shape: number }
export interface Watch {
  level: typeof cometLevels[number]; wave: number; toCome: number; wait: number; rest: number; rocks: Rock[]; target: number | null; shields: number; score: number; clean: number; bestClean: number; downed: number; keys: number; errors: number;
  goes: WordGo[]; nextId: number; over: boolean; won: boolean; word: (options: { low: number; high: number; avoid?: string[] }) => string; random: () => number;
}
export type WatchEvent = { type: 'wave'; wave: number } | { type: 'hit'; rock: Rock } | { type: 'lost' } | { type: 'won' };
const lengths: Record<Gait, readonly [number, number]> = { walk: [2, 4], trot: [3, 6], canter: [4, 8], gallop: [4, 9] };
export const waveCount = (wave: number) => 5 + wave * 2;
/** Each wave asks for about six percent more speed than the one before. */
export const wavePace = (watch: Pick<Watch, 'level' | 'wave'>) => watch.level.wpm * (.86 + watch.wave * .065);
const typing = (letters: number, wpm: number) => (letters + 1) * 12 / wpm;

export const newWatch = (level: typeof cometLevels[number], word: Watch['word'], random: () => number = Math.random): Watch => ({ level, wave: 1, toCome: waveCount(1), wait: .6, rest: 0, rocks: [], target: null, shields: SHIELDS, score: 0, clean: 0, bestClean: 0, downed: 0, keys: 0, errors: 0, goes: [], nextId: 0, over: false, won: false, word, random });
export const rockWord = (rock: Rock) => rock.words[rock.part]!;

function launch(watch: Watch) {
  const [low, high] = lengths[watch.level.id], pace = wavePace(watch), big = watch.toCome === 1, avoid = watch.rocks.map(rock => rockWord(rock)[0]!), first = watch.word({ low: big ? high : low, high: big ? high + 3 : high, avoid }), words = big ? [first, watch.word({ low, high }), watch.word({ low, high })] : [first];
  const letters = words.reduce((sum, word) => sum + word.length + 1, 0), seconds = typing(letters, pace), total = big ? seconds * 1.5 + 6 : seconds * 2.1 + 4.6;
  // Places take turns across the sky, so two words seldom start on top of each other.
  const lane = watch.nextId * .618034 % 1; watch.rocks.push({ id: watch.nextId++, words, part: 0, typed: 0, errors: 0, left: total, total, x: big ? 0 : (lane - .5) * 1.8, y: big ? .35 : watch.random(), big, shape: Math.floor(watch.random() * 4) });
  watch.toCome--; watch.wait = big ? 0 : seconds * (.92 + watch.random() * .3) + .25;
}
export function advanceWatch(watch: Watch, seconds: number): WatchEvent[] {
  if (watch.over) return [];
  const events: WatchEvent[] = [];
  if (watch.rest > 0) { watch.rest -= seconds; if (watch.rest > 0) return events; events.push({ type: 'wave', wave: watch.wave }); }
  for (const rock of [...watch.rocks]) {
    rock.left -= seconds; if (rock.left > 0) continue;
    watch.rocks.splice(watch.rocks.indexOf(rock), 1); if (watch.target === rock.id) watch.target = null; watch.goes.push({ word: rockWord(rock), errors: rock.errors, done: false });
    watch.shields--; watch.clean = 0; events.push({ type: 'hit', rock }); if (watch.shields <= 0) { watch.over = true; events.push({ type: 'lost' }); return events; }
  }
  watch.wait -= seconds; if (watch.toCome > 0 && (watch.wait <= 0 || !watch.rocks.length)) launch(watch);
  if (!watch.toCome && !watch.rocks.length) {
    if (watch.wave === WAVES) { watch.over = watch.won = true; watch.score += watch.shields * 250; events.push({ type: 'won' }); }
    else { watch.wave++; watch.toCome = waveCount(watch.wave); watch.wait = .4; watch.rest = 2.2; }
  }
  return events;
}
export type Shot = { result: 'right' | 'word' | 'down'; rock: Rock; mended?: boolean } | { result: 'wrong' | 'let go' } | null;
export function pressWatch(watch: Watch, key: string): Shot {
  if (watch.over) return null;
  if (key === 'Backspace') { if (watch.target === null) return null; const held = watch.rocks.find(rock => rock.id === watch.target); if (held) held.typed = 0; watch.target = null; return { result: 'let go' }; }
  const letter = key.toLowerCase(); if (letter.length !== 1 || letter === ' ') return null;
  watch.keys++;
  let rock = watch.rocks.find(item => item.id === watch.target);
  if (!rock) { rock = watch.rocks.filter(item => rockWord(item)[0] === letter).sort((a, b) => a.left - b.left)[0]; if (rock) watch.target = rock.id; }
  if (!rock || rockWord(rock)[rock.typed] !== letter) { watch.errors++; watch.clean = 0; if (rock) rock.errors++; return { result: 'wrong' }; }
  rock.typed++; watch.clean++; watch.bestClean = Math.max(watch.bestClean, watch.clean); watch.score += 5;
  const mended = watch.clean % MEND === 0 && watch.shields < SHIELDS; if (mended) watch.shields++;
  if (rock.typed < rockWord(rock).length) return { result: 'right', rock, mended };
  watch.goes.push({ word: rockWord(rock), errors: rock.errors, done: true }); watch.score += (rock.errors ? 40 : 80) + Math.round(rock.left / rock.total * 60); rock.errors = 0;
  if (rock.part < rock.words.length - 1) { rock.part++; rock.typed = 0; rock.left = Math.min(rock.total, rock.left + 1); return { result: 'word', rock, mended }; }
  watch.rocks.splice(watch.rocks.indexOf(rock), 1); watch.target = null; watch.downed++; return { result: 'down', rock, mended };
}
