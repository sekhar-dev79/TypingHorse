import type { Gait } from '../../lib/gaits';
import type { WordGo } from './gameWords';

export const SHOES = 3;
/** Metres before and after a fence that a jump takes. */
export const TAKE_OFF = 2.9;
export const rideLevels: { id: Gait; label: string; wpm: number; speed: number; note: string }[] = [
  { id: 'walk', label: 'Trail', wpm: 14, speed: 5.2, note: 'Short words and long gaps' }, { id: 'trot', label: 'Meadow', wpm: 26, speed: 7, note: 'Everyday words' },
  { id: 'canter', label: 'Forest', wpm: 44, speed: 9.5, note: 'Longer words, closer together' }, { id: 'gallop', label: 'Wild', wpm: 70, speed: 12.5, note: 'For quick hands' },
];
export interface Choice { word: string; bonus: boolean; /** Metres to the left (−) or right (+) of the middle of the trail. */ side: number }
export interface Hurdle { id: number; at: number; choices: Choice[]; picked: number | null; typed: number; errors: number; state: 'ahead' | 'ready' | 'cleared' | 'down' }
export interface Ride {
  level: typeof rideLevels[number]; at: number; speed: number; shoes: number; score: number; streak: number; bestStreak: number; cleared: number; golden: number; keys: number; errors: number;
  hurdles: Hurdle[]; goes: WordGo[]; stumble: number; over: boolean; next: number; nextId: number; bell: number; word: (options: { low: number; high: number; avoid?: string[] }) => string;
}
export type RideEvent = { type: 'jump' | 'crash' | 'over'; hurdle: Hurdle } | { type: 'bell'; metres: number };

const lengths: Record<Gait, readonly [number, number]> = { walk: [2, 4], trot: [3, 6], canter: [4, 8], gallop: [4, 10] };
/** The trail gets quicker by about one percent for every fence behind you. */
export const ridePace = (ride: Pick<Ride, 'level' | 'cleared'>) => 1 + Math.min(1.2, ride.cleared * .011);
/** Seconds to read a word and type it at the pace of the level. */
export const rideSeconds = (word: string, wpm: number) => .9 + (word.length + 1) * 12 / wpm;

function addHurdle(ride: Ride) {
  const [low, high] = lengths[ride.level.id], id = ride.nextId++, fork = id % 4 === 3, first = ride.word({ low, high }), choices: Choice[] = [{ word: first, bonus: false, side: 0 }];
  if (fork) { const long = ride.word({ low: high, high: high + 4, avoid: [first[0]!] }), turn = id % 8 === 3 ? 1 : -1; choices[0]!.side = -1.95 * turn; choices.push({ word: long, bonus: true, side: 1.95 * turn }); }
  const pace = ridePace(ride); ride.next += Math.max(13, ride.level.speed * rideSeconds(first, ride.level.wpm));
  ride.hurdles.push({ id, at: ride.next, choices, picked: fork ? null : 0, typed: 0, errors: 0, state: 'ahead' }); ride.speed = ride.level.speed * pace;
}
export function newRide(level: typeof rideLevels[number], word: Ride['word']): Ride {
  const ride: Ride = { level, at: 0, speed: level.speed, shoes: SHOES, score: 0, streak: 0, bestStreak: 0, cleared: 0, golden: 0, keys: 0, errors: 0, hurdles: [], goes: [], stumble: 0, over: false, next: level.speed * 2.2, nextId: 0, bell: 0, word };
  for (let index = 0; index < 5; index++) addHurdle(ride);
  return ride;
}
/** The fence whose word is being typed now. */
export const currentHurdle = (ride: Ride) => ride.hurdles.find(hurdle => hurdle.state === 'ahead');

export function pressRide(ride: Ride, key: string): 'right' | 'wrong' | 'word' | null {
  const hurdle = currentHurdle(ride); if (!hurdle || ride.over || key.length !== 1) return null;
  const letter = key.toLowerCase(); if (letter === ' ' && !hurdle.typed) return null;
  ride.keys++;
  // At a fork the first letter chooses the way.
  if (hurdle.picked === null) { const way = hurdle.choices.findIndex(choice => choice.word[0] === letter); if (way < 0) { ride.errors++; hurdle.errors++; ride.streak = 0; return 'wrong'; } hurdle.picked = way; hurdle.typed = 1; }
  else if (hurdle.choices[hurdle.picked]!.word[hurdle.typed] === letter) hurdle.typed++;
  else { ride.errors++; hurdle.errors++; ride.streak = 0; return 'wrong'; }
  const choice = hurdle.choices[hurdle.picked]!; if (hurdle.typed < choice.word.length) return 'right';
  hurdle.state = 'ready'; ride.goes.push({ word: choice.word, errors: hurdle.errors, done: true });
  if (!hurdle.errors) { ride.streak++; ride.bestStreak = Math.max(ride.bestStreak, ride.streak); }
  return 'word';
}
/** Time passes. Words typed ahead let the horse stretch out. */
export function advanceRide(ride: Ride, seconds: number): RideEvent[] {
  if (ride.over) return [];
  const events: RideEvent[] = [], ahead = ride.hurdles.filter(hurdle => hurdle.state === 'ready').length;
  ride.stumble = Math.max(0, ride.stumble - seconds);
  const from = ride.at; ride.at += seconds * ride.level.speed * ridePace(ride) * (1 + Math.min(.45, ahead * .16)) * (ride.stumble > 0 ? .6 : 1);
  for (const hurdle of ride.hurdles) {
    if (from >= hurdle.at - TAKE_OFF || ride.at < hurdle.at - TAKE_OFF) continue;
    if (hurdle.state === 'ready') {
      const choice = hurdle.choices[hurdle.picked!]!; hurdle.state = 'cleared'; ride.cleared++; ride.score += 100 + Math.min(10, ride.streak) * 10 + (choice.bonus ? 150 : 0);
      if (choice.bonus) { ride.golden++; ride.shoes = Math.min(SHOES, ride.shoes + 1); }
      events.push({ type: 'jump', hurdle });
    } else if (hurdle.state === 'ahead') {
      hurdle.state = 'down'; const way = hurdle.picked ?? 0; hurdle.picked = way; ride.goes.push({ word: hurdle.choices[way]!.word, errors: hurdle.errors, done: false });
      ride.shoes--; ride.streak = 0; ride.stumble = 1.1; ride.over = ride.shoes <= 0; events.push({ type: 'crash', hurdle }); if (ride.over) { events.push({ type: 'over', hurdle }); break; }
    }
  }
  while (ride.hurdles[0] && ride.hurdles[0].at < ride.at - 16) ride.hurdles.shift();
  while (ride.hurdles.length < 6) addHurdle(ride);
  const bell = Math.floor(ride.at / 250); if (bell > ride.bell) { ride.bell = bell; events.push({ type: 'bell', metres: bell * 250 }); }
  return events;
}
/** Where across the trail the horse should be: in the middle, or drifting to the side it is about to jump on. */
export function rideSide(ride: Ride): number {
  const hurdle = ride.hurdles.find(row => row.at > ride.at - 5); if (!hurdle || hurdle.picked === null) return 0;
  return hurdle.choices[hurdle.picked]!.side;
}
