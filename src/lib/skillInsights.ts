import type { SavedSession } from '../hooks/useAccount';
import { object, numeric } from './activity';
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
