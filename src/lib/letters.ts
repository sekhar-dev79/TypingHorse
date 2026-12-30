import type { SavedSession } from '../hooks/useAccount';
import { numeric, object } from './activity';

/** The most useful letters first, so that real words are possible from the start. */
export const letterOrder = [...'enitrlsaoudychgmpbkvwfzxqj'];
export const FIRST_LETTERS = 6;
/** Correct at least this often before a letter counts as learned. */
export const LETTER_ACCURACY = 95;
/** Presses before a letter can be judged. */
const ENOUGH = 20, MEMORY = 60;

export interface LetterStep { letter: string; open: boolean; /** Learned at some point, at this goal. */ learned: boolean; /** How near it is to the goal now, from 0 to 1. */ ready: number; wpm: number | null; accuracy: number | null }
export interface LetterPath { steps: LetterStep[]; open: string[]; /** The open letter that needs the most work. */ focus: string; next: string | null }

/**
 * Letters open one at a time. A new one comes when every open letter has once been typed at the goal
 * speed and cleanly. Only recent presses count, so an old bad day does not hold anyone back.
 */
export function letterPath(sessions: readonly SavedSession[], goal: number): LetterPath {
  const now = new Map<string, { presses: number; errors: number; ms: number }>(), learned = new Set<string>();
  const score = (letter: string) => {
    const row = now.get(letter); if (!row) return { ready: 0, wpm: null, accuracy: null };
    const accuracy = (1 - row.errors / row.presses) * 100, wpm = row.ms ? 12000 / row.ms : 0;
    return { ready: Math.min(1, row.presses / ENOUGH) * Math.min(1, wpm / goal) * Math.max(0, Math.min(1, (accuracy - 70) / (LETTER_ACCURACY - 70))), wpm, accuracy };
  };
  for (const session of [...sessions].filter(row => row.kind !== 'game').sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at))) {
    const overall = numeric(session.data.wpm);
    for (const value of Array.isArray(session.data.keyStats) ? session.data.keyStats : []) {
      const row = object(value), key = typeof row.key === 'string' ? row.key.toLowerCase() : '', presses = numeric(row.attempts), errors = numeric(row.errors);
      if (!/^[a-z]$/.test(key) || !presses || errors === null || errors > presses) continue;
      // Runs from before keys were timed one by one lend their overall speed.
      const ms = numeric(row.ms) || (overall ? 12000 / overall : 0), old = now.get(key) ?? { presses: 0, errors: 0, ms: 0 }, keep = Math.min(1, MEMORY / Math.max(1, old.presses + presses)) * (old.presses ? 1 : 0), kept = old.presses * keep;
      now.set(key, { presses: kept + presses, errors: old.errors * keep + errors, ms: ms && old.ms ? (old.ms * kept + ms * presses) / (kept + presses) : ms || old.ms });
      if (score(key).ready > .995) learned.add(key);
    }
  }
  let count = FIRST_LETTERS; while (count < letterOrder.length && letterOrder.slice(0, count).every(letter => learned.has(letter))) count++;
  const steps = letterOrder.map((letter, index) => ({ letter, open: index < count, learned: learned.has(letter), ...score(letter) })), open = steps.filter(step => step.open);
  const focus = [...open].sort((a, b) => Number(a.learned) - Number(b.learned) || a.ready - b.ready)[0]!;
  return { steps, open: open.map(step => step.letter), focus: focus.letter, next: letterOrder[count] ?? null };
}
