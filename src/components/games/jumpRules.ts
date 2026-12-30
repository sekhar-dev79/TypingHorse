import type { Gait } from '../../lib/gaits';
import { WORD_LIST } from '../../data/words';

export const JUMPS = 12;
export const FAULTS_PER_KNOCK = 4;
export const jumpLevels: { id: Gait; label: string; wpm: number; note: string }[] = [
  { id: 'walk', label: 'Walk', wpm: 12, note: 'Short words, plenty of time' },
  { id: 'trot', label: 'Trot', wpm: 24, note: 'Everyday words' },
  { id: 'canter', label: 'Canter', wpm: 42, note: 'Longer words, less time' },
  { id: 'gallop', label: 'Gallop', wpm: 68, note: 'For quick hands' },
];
/** Seconds from one fence to the next: reading time, plus the word at the pace of the level. */
export const approachSeconds = (word: string, wpm: number) => 1.1 + (word.length + 1) * 12 / wpm;

/** Twelve different words that get longer round the course. */
export function jumpCourse(level: Gait, random = Math.random): string[] {
  const [low, high] = { walk: [3, 5], trot: [3, 6], canter: [4, 8], gallop: [5, 10] }[level] as [number, number];
  const pool = [...new Set(WORD_LIST)].filter(word => /^[a-z]+$/.test(word) && word.length >= low && word.length <= high);
  for (let index = pool.length - 1; index > 0; index--) { const other = Math.floor(random() * (index + 1)); [pool[index], pool[other]] = [pool[other]!, pool[index]!]; }
  return pool.slice(0, JUMPS).sort((a, b) => a.length - b.length);
}
export interface JumpResult { word: string; cleared: boolean; errors: number; spare: number }
export const jumpFaults = (results: JumpResult[]) => results.filter(row => !row.cleared).length * FAULTS_PER_KNOCK;
/** A clear, clean round is worth the most. Spare time adds a little. */
export const jumpScore = (results: JumpResult[], wpm: number) => Math.max(0, Math.round(results.reduce((sum, row) => sum + (row.cleared ? 100 + Math.min(50, row.spare * 15) : 0) - row.errors * 10, 0) * (.6 + wpm / 60)));
