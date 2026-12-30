import { useMemo } from 'react';
import type { ReplayPlayer } from '../../core/replay';
import type { Settings } from '../../core/settings';
import type { EngineState } from '../../core/TypingEngine';
import { localDay } from '../../lib/activity';
import type { RecordedRun } from '../../lib/records';

/** The speed of the second horse, or null when someone rides alone. */
export function paceSpeed(settings: Pick<Settings, 'pace' | 'paceTarget'>, runs: readonly RecordedRun[]): number | null {
  if (settings.pace === 'off') return null;
  if (settings.pace === 'target') return settings.paceTarget;
  const today = localDay(Date.now()), pool = settings.pace === 'today' ? runs.filter(run => localDay(run.at) === today) : runs;
  if (!pool.length) return null;
  if (settings.pace === 'last') return pool[pool.length - 1]!.wpm;
  const speeds = pool.map(run => run.wpm);
  return settings.pace === 'average' ? Math.round(speeds.slice(-10).reduce((sum, wpm) => sum + wpm, 0) / Math.min(10, speeds.length)) : Math.max(...speeds);
}

export interface PacePosition { word: number; char: number; letters: number }
/** Works out how many letters are done, and where the pace horse has got to. */
export function usePace(state: EngineState, wpm: number | null, ghost: ReplayPlayer | null) {
  const { words, revision } = state;
  // The first letter of every word, counting one Space after each. Extra letters do not move the finish line.
  const starts = useMemo(() => { let sum = 0; return words.map(word => { const start = sum; sum += word.chars.filter(char => char.status !== 'extra').length + 1; return start; }); }, [revision, words.length]);
  const last = words.length - 1, total = Math.max(1, (starts[last] ?? 0) + (words[last]?.chars.length ?? 0));
  const typed = (starts[state.currentWordIndex] ?? total) + state.currentCharIndex;
  let position: PacePosition | null = null;
  if (state.isStarted && !state.isFinished) {
    if (ghost) {
      const { state: then } = ghost.seek(state.elapsedMs);
      position = { word: then.currentWordIndex, char: then.currentCharIndex, letters: (starts[then.currentWordIndex] ?? total) + then.currentCharIndex };
    } else if (wpm) {
      const letters = Math.floor(wpm * 5 * state.elapsedMs / 60000);
      let low = 0, high = Math.max(0, last);
      while (low < high) { const middle = Math.ceil((low + high) / 2); if (starts[middle]! <= letters) low = middle; else high = middle - 1; }
      position = { word: low, char: letters - (starts[low] ?? 0), letters };
    }
  }
  return { typed, total, position };
}
