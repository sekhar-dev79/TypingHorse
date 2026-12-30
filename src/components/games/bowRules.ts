import type { Gait } from '../../lib/gaits';
import { recallSentences } from './recallRules';

export const ARROWS = 10;
export const bowLevels: { id: Gait; label: string; metres: number; wpm: number; letters: readonly [number, number]; note: string }[] = [
  { id: 'walk', label: '18 metres', metres: 18, wpm: 14, letters: [8, 16], note: 'A few short words for each arrow' }, { id: 'trot', label: '30 metres', metres: 30, wpm: 26, letters: [14, 24], note: 'Four or five words for each arrow' },
  { id: 'canter', label: '50 metres', metres: 50, wpm: 42, letters: [22, 34], note: 'Half a sentence for each arrow' }, { id: 'gallop', label: '70 metres', metres: 70, wpm: 66, letters: [30, 46], note: 'Whole sentences, at a quick pace' },
];
/** Pieces of real sentences, cut between words, so capitals and commas come along. */
export function bowLines([low, high]: readonly [number, number], random: () => number = Math.random, count = ARROWS): string[] {
  const lines: string[] = [], pool = [...new Set(recallSentences)].sort(() => random() - .5);
  // Whole short sentences first, then the beginnings of longer ones.
  for (const sentence of pool) { if (sentence.length >= low && sentence.length <= high) lines.push(sentence); if (lines.length === count) return lines; }
  for (const sentence of pool) {
    const words = sentence.split(' '); let line = '';
    for (const word of words) { if (line && line.length + 1 + word.length > high) break; line += (line ? ' ' : '') + word; }
    if (line.length >= low && line.length <= high && !lines.includes(line)) lines.push(line); if (lines.length === count) return lines;
  }
  while (lines.length < count) lines.push(lines[lines.length % Math.max(1, pool.length)] ?? 'The horse ran home.');
  return lines;
}
/** Seconds before the arm begins to tire: time to read, and the line at the pace of the distance. */
export const steadySeconds = (line: string, wpm: number) => 1.4 + line.length * 12 / wpm;
export interface Arrow { line: string; errors: number; seconds: number; rings: number; inner: boolean; /** Where it struck, with 1 at the edge of the target. */ x: number; y: number }
/** Ten rings for a clean line. A slip costs one ring and a half, a tired arm up to three. */
export function scoreArrow(line: string, errors: number, seconds: number, wpm: number, random: () => number = Math.random): Arrow {
  const steady = steadySeconds(line, wpm), late = Math.max(0, seconds - steady) / steady, off = Math.min(1.12, errors * .15 + Math.min(.3, late * .3)), inner = !errors && seconds < steady * .8;
  const away = off ? Math.max(.012, off - random() * .035) : inner ? random() * .035 : .045 + random() * .04, turn = random() * Math.PI * 2;
  return { line, errors, seconds, rings: away > 1 ? 0 : Math.max(1, 10 - Math.floor(away * 10)), inner, x: Math.cos(turn) * away, y: Math.sin(turn) * away };
}
export const bowTotal = (arrows: readonly Arrow[]) => arrows.reduce((sum, arrow) => sum + arrow.rings, 0);
