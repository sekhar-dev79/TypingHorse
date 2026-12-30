import type { SavedSession } from '../hooks/useAccount';
import { numeric, object } from './activity';
import { keyEvidence } from './skillInsights';

/** What a personalised drill should lean on. */
export interface DrillFocus { keys: string[]; pairs: string[]; /** Whole words to go over again. */ words?: string[] }
export const emptyFocus: DrillFocus = { keys: [], pairs: [] };
export const hasFocus = (focus: DrillFocus) => focus.keys.length > 0 || focus.pairs.length > 0 || !!focus.words?.length;

export interface PairEvidence { pair: string; ms: number; count: number }

/** Averages the slow key pairs across runs, weighted by how often each was typed. */
export function pairEvidence(sessions: SavedSession[]): PairEvidence[] {
  const totals = new Map<string, { total: number; count: number }>();
  for (const session of sessions) {
    for (const value of Array.isArray(session.data.slowPairs) ? session.data.slowPairs : []) {
      const row = object(value), ms = numeric(row.ms), count = numeric(row.count);
      if (typeof row.pair !== 'string' || row.pair.length !== 2 || !ms || !count) continue;
      const prior = totals.get(row.pair) ?? { total: 0, count: 0 };
      totals.set(row.pair, { total: prior.total + ms * count, count: prior.count + count });
    }
  }
  return [...totals].map(([pair, { total, count }]) => ({ pair, ms: Math.round(total / count), count })).sort((a, b) => b.ms - a.ms);
}

/** Finds the keys and pairs that need the most work, looking only at recent typing. */
export function drillFocus(sessions: SavedSession[], recent = 40): DrillFocus {
  const typing = sessions.filter(session => session.kind !== 'game').sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at)).slice(0, recent);
  const letters = keyEvidence(typing).filter(row => /^[a-z]$/.test(row.key) && row.attempts >= 8);
  return {
    keys: letters.filter(row => row.accuracy < 96).slice(0, 4).map(row => row.key),
    pairs: pairEvidence(typing).filter(row => /^[a-z]{2}$/.test(row.pair) && row.count >= 3).slice(0, 4).map(row => row.pair),
  };
}
