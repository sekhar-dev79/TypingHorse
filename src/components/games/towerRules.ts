import type { Gait } from '../../lib/gaits';
import type { WordGo } from './gameWords';

/** Metres for one floor, so heights can be compared with real buildings. */
export const FLOOR = 3.2;
export const towerLevels: { id: Gait; label: string; wpm: number; note: string }[] = [
  { id: 'walk', label: 'Calm', wpm: 11, note: 'Short words and a patient crane' }, { id: 'trot', label: 'Breeze', wpm: 22, note: 'Everyday words' }, { id: 'canter', label: 'Wind', wpm: 38, note: 'Longer words, a busier crane' }, { id: 'gallop', label: 'Storm', wpm: 60, note: 'For quick and careful hands' },
];
export const landmarks: readonly [number, string][] = [[57, 'the Leaning Tower of Pisa'], [96, 'Big Ben'], [139, 'the Great Pyramid'], [169, 'the Washington Monument'], [330, 'the Eiffel Tower'], [443, 'the Empire State Building'], [828, 'the Burj Khalifa']];
export interface Tower { level: typeof towerLevels[number]; floors: number[]; /** How far the top hangs over, from −1 to 1. At either end it falls. */ lean: number; word: string; next: string; typed: number; errors: number; left: number; total: number; clean: number; bestClean: number; score: number; keys: number; wrong: number; goes: WordGo[]; over: boolean; passed: number; bag: (options: { low: number; high: number }) => string; random: () => number }
const lengths: Record<Gait, readonly [number, number]> = { walk: [2, 4], trot: [3, 6], canter: [4, 8], gallop: [5, 10] };
const pick = (level: Tower['level'], floors: number, bag: Tower['bag']) => { const [low, high] = lengths[level.id], grown = Math.min(3, Math.floor(floors / 14)); return bag({ low, high: high + grown }); };
/** Seconds until the crane lets go by itself. It gets a little less patient on every floor. */
export const craneSeconds = (word: string, wpm: number, floors: number) => 1.3 + (word.length + 1) * 12 / wpm * Math.max(.72, 1.5 - floors * .013);
export function newTower(level: Tower['level'], bag: Tower['bag'], random: () => number = Math.random): Tower { const word = pick(level, 0, bag), next = pick(level, 0, bag), total = craneSeconds(word, level.wpm, 0) + 1; return { level, floors: [], lean: 0, word, next, typed: 0, errors: 0, left: total, total, clean: 0, bestClean: 0, score: 0, keys: 0, wrong: 0, goes: [], over: false, passed: 0, bag, random }; }
export type TowerEvent = { type: 'floor'; shift: number; clean: boolean; late: boolean } | { type: 'fall' } | { type: 'landmark'; name: string };
/** Sets the floor down. A clean one pulls the tower back towards the middle. */
function land(tower: Tower, late: boolean): TowerEvent[] {
  const clean = !tower.errors && !late, way = tower.lean && tower.random() < .7 ? Math.sign(tower.lean) : tower.random() < .5 ? -1 : 1, shift = clean ? 0 : way * Math.min(.62, tower.errors * .15 + (late ? .34 : 0)), events: TowerEvent[] = [{ type: 'floor', shift, clean, late }];
  tower.goes.push({ word: tower.word, errors: tower.errors, done: !late }); tower.lean = clean ? tower.lean * .62 : tower.lean + shift; tower.floors.push(tower.lean); tower.clean = clean ? tower.clean + 1 : 0; tower.bestClean = Math.max(tower.bestClean, tower.clean); tower.score += 50 + (clean ? 50 + Math.min(10, tower.clean) * 10 : 0);
  if (Math.abs(tower.lean) >= 1) { tower.over = true; events.push({ type: 'fall' }); return events; }
  const height = tower.floors.length * FLOOR; while (landmarks[tower.passed] && height >= landmarks[tower.passed]![0]) { events.push({ type: 'landmark', name: landmarks[tower.passed]![1] }); tower.passed++; tower.score += 500; }
  tower.word = tower.next; tower.next = pick(tower.level, tower.floors.length, tower.bag); tower.typed = 0; tower.errors = 0; tower.left = tower.total = craneSeconds(tower.word, tower.level.wpm, tower.floors.length); return events;
}
export function advanceTower(tower: Tower, seconds: number): TowerEvent[] { if (tower.over) return []; tower.left -= seconds; return tower.left > 0 ? [] : land(tower, true); }
export function pressTower(tower: Tower, key: string): { result: 'right' | 'wrong' | 'floor'; events: TowerEvent[] } | null {
  if (tower.over || key.length !== 1 || (key === ' ' && !tower.typed)) return null;
  tower.keys++; if (key.toLowerCase() !== tower.word[tower.typed]) { tower.errors++; tower.wrong++; return { result: 'wrong', events: [] }; }
  tower.typed++; return tower.typed < tower.word.length ? { result: 'right', events: [] } : { result: 'floor', events: land(tower, false) };
}
