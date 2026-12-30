import type { Gait } from '../../lib/gaits';

export const NIGHTS = 6;
export const MISSES = 3;
export const lanternLevels: { id: Gait; label: string; from: number; seconds: number; letters: readonly [number, number]; note: string }[] = [
  { id: 'walk', label: 'Three', from: 3, seconds: 1.5, letters: [3, 5], note: 'Starts with three short words' }, { id: 'trot', label: 'Four', from: 4, seconds: 1.25, letters: [3, 6], note: 'Starts with four words' },
  { id: 'canter', label: 'Five', from: 5, seconds: 1.05, letters: [4, 7], note: 'Starts with five words' }, { id: 'gallop', label: 'Six', from: 6, seconds: .9, letters: [4, 9], note: 'Starts with six words, shown quickly' },
];
export interface Lantern { word: string; free: boolean; shown: boolean }
export interface Lake { level: typeof lanternLevels[number]; night: number; count: number; lanterns: Lantern[]; stage: 'show' | 'recall' | 'rest'; clock: number; typed: string; misses: number; nights: { words: string[]; found: string[]; misses: number }[]; streak: number; score: number; keys: number; wrong: string[]; over: boolean; bag: (options: { low: number; high: number; avoid?: string[] }) => string }
export type LakeEvent = { type: 'light'; index: number } | { type: 'dark' } | { type: 'free'; index: number } | { type: 'miss' } | { type: 'night'; all: boolean } | { type: 'over' };

function words(level: Lake['level'], count: number, bag: Lake['bag']): Lantern[] {
  const [low, high] = level.letters, list: string[] = [];
  // Different first letters help the memory, and no word is the start of another.
  for (let tries = 0; list.length < count && tries < 80; tries++) { const word = bag({ low, high, avoid: list.map(item => item[0]!) }); if (!list.some(item => item.startsWith(word) || word.startsWith(item))) list.push(word); }
  return list.map(word => ({ word, free: false, shown: false }));
}
export const newLake = (level: Lake['level'], bag: Lake['bag']): Lake => ({ level, night: 1, count: level.from, lanterns: words(level, level.from, bag), stage: 'show', clock: -.9, typed: '', misses: 0, nights: [], streak: 0, score: 0, keys: 0, wrong: [], over: false, bag });
/** Seconds the whole picture stays lit after the last lantern. */
export const LINGER = 1.3;
export function advanceLake(lake: Lake, seconds: number): LakeEvent[] {
  if (lake.over) return []; const events: LakeEvent[] = []; lake.clock += seconds;
  if (lake.stage === 'show') {
    lake.lanterns.forEach((lantern, index) => { if (!lantern.shown && lake.clock >= index * lake.level.seconds) { lantern.shown = true; events.push({ type: 'light', index }); } });
    if (lake.clock >= lake.lanterns.length * lake.level.seconds + LINGER) { lake.stage = 'recall'; lake.clock = 0; events.push({ type: 'dark' }); }
  } else if (lake.stage === 'rest' && lake.clock > 2.6) {
    if (lake.night === NIGHTS) { lake.over = true; events.push({ type: 'over' }); return events; }
    const last = lake.nights[lake.nights.length - 1]!; lake.count = Math.max(2, Math.min(10, lake.count + (last.found.length === last.words.length ? 1 : last.found.length < last.words.length - 1 ? -1 : 0)));
    lake.night++; lake.lanterns = words(lake.level, lake.count, lake.bag); lake.stage = 'show'; lake.clock = -.4; lake.misses = 0; lake.typed = '';
  }
  return events;
}
function close(lake: Lake): LakeEvent[] { const found = lake.lanterns.filter(lantern => lantern.free).map(lantern => lantern.word), all = found.length === lake.lanterns.length; lake.nights.push({ words: lake.lanterns.map(lantern => lantern.word), found, misses: lake.misses }); if (all) lake.score += 100 + (lake.misses ? 0 : 50); lake.stage = 'rest'; lake.clock = 0; lake.typed = ''; return [{ type: 'night', all }]; }
/** Words can come back in any order. A word is taken as soon as it is complete; Space hands in a guess. */
export function pressLake(lake: Lake, key: string): LakeEvent[] {
  if (lake.over || lake.stage !== 'recall') return [];
  if (key === 'Backspace') { lake.typed = lake.typed.slice(0, -1); return []; }
  if (key.length !== 1) return []; lake.keys++;
  if (key === ' ') { if (!lake.typed) return []; lake.wrong.push(lake.typed); lake.typed = ''; lake.misses++; return lake.misses >= MISSES ? [{ type: 'miss' }, ...close(lake)] : [{ type: 'miss' }]; }
  lake.typed = (lake.typed + key.toLowerCase()).slice(0, 20); const index = lake.lanterns.findIndex(lantern => !lantern.free && lantern.word === lake.typed); if (index < 0) return [];
  lake.lanterns[index]!.free = true; lake.typed = ''; lake.score += 60 + lake.lanterns.length * 5; const events: LakeEvent[] = [{ type: 'free', index }]; return lake.lanterns.every(lantern => lantern.free) ? [...events, ...close(lake)] : events;
}
export const giveUp = (lake: Lake): LakeEvent[] => lake.stage === 'recall' && !lake.over ? close(lake) : [];
