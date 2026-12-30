import type { SavedSession } from '../hooks/useAccount';
import { numeric, object } from './activity';
import type { DrillFocus } from './focus';

/** A word leaves the book after this many clean goes since it last went wrong. */
export const CLEAN_TO_FIX = 3;
export interface TroubleWord { word: string; misses: number; clean: number; lastAt: number; fixed: boolean }

/** The word itself, without the quotes, commas and capitals around it. */
export const plainWord = (word: string) => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const worthKeeping = (word: string) => word.length > 1 && word.length < 24 && /\p{L}/u.test(word) && !/\d/.test(word);

/** Everything that went wrong, worst first. Recent mistakes weigh more than old ones. */
export function mistakeBook(sessions: readonly SavedSession[], now = Date.now()): TroubleWord[] {
  const book = new Map<string, TroubleWord & { weight: number }>();
  for (const session of [...sessions].sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at))) {
    const at = Date.parse(session.occurred_at);
    for (const value of Array.isArray(session.data.clearedWords) ? session.data.clearedWords : []) {
      const row = object(value), entry = typeof row.word === 'string' ? book.get(row.word) : undefined;
      if (entry) { entry.clean += numeric(row.count) ?? 0; entry.fixed = entry.clean >= CLEAN_TO_FIX; }
    }
    for (const value of Array.isArray(session.data.missedWords) ? session.data.missedWords : []) {
      const row = object(value), word = typeof row.word === 'string' ? plainWord(row.word) : '', count = numeric(row.count) ?? 0;
      if (!worthKeeping(word) || !count) continue;
      const entry = book.get(word) ?? { word, misses: 0, clean: 0, lastAt: at, fixed: false, weight: 0 };
      entry.misses += count; entry.clean = 0; entry.fixed = false; entry.lastAt = at;
      entry.weight += count * .5 ** ((now - at) / (14 * 86400000));
      book.set(word, entry);
    }
  }
  return [...book.values()].sort((a, b) => Number(a.fixed) - Number(b.fixed) || b.weight - a.weight).map(({ weight: _weight, ...entry }) => entry);
}
export const openMistakes = (sessions: readonly SavedSession[]) => mistakeBook(sessions).filter(entry => !entry.fixed);
export const openWords = (sessions: readonly SavedSession[]) => new Set(openMistakes(sessions).map(entry => entry.word));
/** What the mistakes drill works on: the worst words first, enough to fill a round and few enough to learn. */
export const mistakeFocus = (sessions: readonly SavedSession[], limit = 16): DrillFocus => ({ keys: [], pairs: [], words: openMistakes(sessions).slice(0, limit).map(entry => entry.word) });

/** Which words from the book were typed without a slip in this run. */
export function clearedIn(words: readonly { chars: readonly { char: string; status: string }[]; completed: boolean }[], missed: readonly { word: string }[], book: ReadonlySet<string>) {
  if (!book.size) return [];
  const wrong = new Set(missed.map(row => plainWord(row.word))), counts = new Map<string, number>();
  for (const word of words) {
    if (!word.completed) continue;
    const text = plainWord(word.chars.filter(char => char.status !== 'extra').map(char => char.char).join(''));
    if (book.has(text) && !wrong.has(text)) counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  return [...counts].map(([word, count]) => ({ word, count }));
}
