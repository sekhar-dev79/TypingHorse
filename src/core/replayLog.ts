import type { ConfidenceMode, DeleteOnError, Difficulty, StopOnError } from './settings';

/** Signs that stand for Backspace in a replay. Nothing on a keyboard types them. */
export const BACK = '\u232b';
export const BACK_WORD = '\u21e4';

/** One run, key by key. Small enough to keep with the result. */
export interface ReplayLog {
  text: string;
  /** One character for each press. */
  keys: string;
  /** Milliseconds since the press before. */
  gaps: number[];
  total: number;
  rules: { difficulty: Difficulty; stopOnError: StopOnError; deleteOnError: DeleteOnError; confidenceMode: ConfidenceMode; freedomMode: boolean; strictSpace: boolean; quickEnd: boolean };
}

/** Accepts only a replay that can be played, since it may come from storage. */
export function readReplay(value: unknown): ReplayLog | null {
  if (!value || typeof value !== 'object') return null;
  const log = value as Partial<ReplayLog>;
  if (typeof log.text !== 'string' || !log.text || typeof log.keys !== 'string' || !Array.isArray(log.gaps) || typeof log.total !== 'number' || !log.rules || typeof log.rules !== 'object') return null;
  return log.gaps.length === [...log.keys].length && log.gaps.every(gap => typeof gap === 'number' && gap >= 0) ? log as ReplayLog : null;
}
