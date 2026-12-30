import { passages } from '../data/passages';
import { localDay } from './activity';

/** Everyone gets the same text on the same day, and nobody gets to see tomorrow's. */
const FIRST_DAY = Date.UTC(2026, 11, 30);
const dayNumber = (day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - FIRST_DAY) / 86400000) + 1;
/** A small seeded generator (mulberry32), so the choice is the same on every device. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => { state = (state + 0x6d2b79f5) >>> 0; let value = state; value = Math.imul(value ^ (value >>> 15), value | 1); value ^= value + Math.imul(value ^ (value >>> 7), value | 61); return ((value ^ (value >>> 14)) >>> 0) / 4294967296; };
}
export interface DailyRide { day: string; number: number; title: string; words: string[] }
export function dailyRide(now: Date | number = Date.now()): DailyRide {
  const day = localDay(now), number = Math.max(1, dayNumber(day)), random = seeded(number * 7919);
  const first = Math.floor(random() * passages.length), second = (first + 1 + Math.floor(random() * (passages.length - 1))) % passages.length;
  const sentences = (index: number, count: number) => (passages[index]!.text.match(/.+?[.!?]"?(?=\s|$)/g) ?? [passages[index]!.text]).slice(0, count).map(sentence => sentence.trim());
  return { day, number, title: `${passages[first]!.title} and ${passages[second]!.title.toLowerCase()}`, words: [...sentences(first, 3), ...sentences(second, 3)].join(' ').split(' ') };
}
