import type { SavedSession, SessionKind } from '../hooks/useAccount';
import { activityRow, recordEligible } from './activity';

export interface RecordedRun { id: string; wpm: number; accuracy: number; at: number }

/** Finished runs with the same text, length and rules, oldest first. */
export function runsFor(sessions: SavedSession[], kind: SessionKind, mode: string, configuration: Record<string, unknown>): RecordedRun[] {
  const group = activityRow({ id: '', kind, mode, occurred_at: '', data: { configuration } }).group;
  return sessions.flatMap(session => {
    if (session.kind !== kind || typeof session.data.wpm !== 'number') return [];
    const row = activityRow(session);
    return row.group === group && recordEligible(row) ? [{ id: session.id, wpm: session.data.wpm, accuracy: row.accuracy ?? 0, at: row.timestamp }] : [];
  }).sort((a, b) => a.at - b.at);
}

/** The best earlier run with the same setup, or null when there is none. */
export function bestFor(sessions: SavedSession[], kind: SessionKind, mode: string, configuration: Record<string, unknown>, except?: string): number | null {
  const speeds = runsFor(sessions, kind, mode, configuration).filter(run => run.id !== except).map(run => run.wpm);
  return speeds.length ? Math.max(...speeds) : null;
}
