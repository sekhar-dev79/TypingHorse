import type { SavedSession } from '../hooks/useAccount';
import { object, numeric } from './activity';
import { fingerIds, fingers } from '../utils/fingerGuide';
export interface KeyEvidence { key: string; attempts: number; errors: number; accuracy: number }
export function keyEvidence(sessions: SavedSession[]): KeyEvidence[] {
  const totals = new Map<string, { attempts: number; errors: number }>();
  for (const session of sessions) {
    const stats = Array.isArray(session.data.keyStats) ? session.data.keyStats : [];
    for (const value of stats) {
      const row = object(value), key = typeof row.key === 'string' ? row.key : '';
      const attempts = numeric(row.attempts), errors = numeric(row.errors);
      if (!key || attempts === null || errors === null || errors > attempts) continue;
      const prior = totals.get(key) ?? { attempts: 0, errors: 0 };
      totals.set(key, { attempts: prior.attempts + attempts, errors: prior.errors + errors });
    }
  }
  return [...totals].map(([key, value]) => ({ key, ...value, accuracy: value.attempts ? (value.attempts - value.errors) / value.attempts * 100 : 0 })).sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
}
export const keyName = (key: string) => key === ' ' ? 'Space' : key;

export interface FingerEvidence { id: string; name: string; attempts: number; errors: number; /** Mistakes in every hundred presses. */ rate: number }
/** Adds the keys up by the finger that should press them. Thumbs share the space bar, so they count as one. */
export function fingerEvidence(evidence: KeyEvidence[]): FingerEvidence[] {
  return fingers.filter(finger => finger.id !== 'right-thumb').map(finger => {
    const own = evidence.filter(row => fingerIds(row.key)[0] === finger.id);
    const attempts = own.reduce((sum, row) => sum + row.attempts, 0), errors = own.reduce((sum, row) => sum + row.errors, 0);
    return { id: finger.id, name: finger.id === 'left-thumb' ? 'Thumbs' : finger.name.replace(' finger', ''), attempts, errors, rate: attempts ? errors / attempts * 100 : 0 };
  });
}
/** Which wrong letter was typed for which, across runs, most common first. */
export function mixUps(sessions: SavedSession[]): { expected: string; typed: string; count: number }[] {
  const totals = new Map<string, { expected: string; typed: string; count: number }>();
  for (const session of sessions) for (const value of Array.isArray(session.data.confusions) ? session.data.confusions : []) {
    const row = object(value), count = numeric(row.count);
    if (typeof row.expected !== 'string' || typeof row.typed !== 'string' || !count) continue;
    const key = `${row.expected}\u0000${row.typed}`;
    totals.set(key, { expected: row.expected, typed: row.typed, count: (totals.get(key)?.count ?? 0) + count });
  }
  return [...totals.values()].sort((a, b) => b.count - a.count);
}
