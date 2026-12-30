import { WORD_LIST } from '../../data/words';

const plain = [...new Set(WORD_LIST)].filter(word => /^[a-z]+$/.test(word) && word.length > 1);
export interface BagOptions { low: number; high: number; /** Letters the word must not start with, because another word on screen does. */ avoid?: readonly string[] }
/** Hands out words that do not come back soon. About one in four is a word that went wrong before. */
export function wordBag(trouble: readonly string[] = [], random: () => number = Math.random) {
  const hard = trouble.filter(word => /^[a-z]{2,14}$/.test(word)), recent: string[] = []; let count = 0;
  const remember = (word: string) => { recent.push(word); if (recent.length > 40) recent.shift(); return word; };
  return ({ low, high, avoid = [] }: BagOptions): string => {
    const free = (word: string) => !recent.includes(word) && !avoid.includes(word[0]!);
    if (++count % 4 === 0) { const again = hard.filter(word => word.length <= high + 3 && word.length >= Math.min(low, 3) && free(word)); if (again.length) return remember(again[Math.floor(random() * again.length)]!); }
    let pool = plain.filter(word => word.length >= low && word.length <= high && free(word));
    if (!pool.length) pool = plain.filter(word => word.length >= low && word.length <= high && !avoid.includes(word[0]!));
    if (!pool.length) pool = plain;
    return remember(pool[Math.floor(random() * pool.length)]!);
  };
}

export interface WordGo { word: string; errors: number; done: boolean }
/** What a game adds to the mistake book: words that went wrong, and words from the book that went well. */
export function wordRecord(goes: readonly WordGo[], book: ReadonlySet<string>) {
  const missed = new Map<string, number>(), cleared = new Map<string, number>();
  for (const go of goes) { const word = go.word.toLowerCase(); if (go.errors || !go.done) missed.set(word, (missed.get(word) ?? 0) + 1); else if (book.has(word)) cleared.set(word, (cleared.get(word) ?? 0) + 1); }
  const rows = (map: Map<string, number>) => [...map].map(([word, count]) => ({ word, count }));
  return { missedWords: rows(missed), clearedWords: rows(cleared) };
}

/** The words of a typed line. `slips` holds the places in it where a wrong key was pressed. */
export function lineGoes(line: string, slips: ReadonlySet<number>): WordGo[] {
  return [...line.matchAll(/[A-Za-z']+/g)].map(match => ({ word: match[0], errors: [...slips].filter(at => at >= match.index && at < match.index + match[0].length).length, done: true }));
}
