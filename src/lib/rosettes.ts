import type { SavedSession } from '../hooks/useAccount';
import { activityRow, localDay, numeric, object, recordEligible, streaks } from './activity';
import { mistakeBook } from './mistakes';

/** Things worth being proud of. Each one is worked out from saved runs, so nothing extra is stored. */
export interface Rosette { id: string; group: string; title: string; how: string; now: number; goal: number; won: boolean }
const steps: { id: string; group: string; measure: keyof Tally; goals: [number, string, string][] }[] = [
  { id: 'runs', group: 'Riding out', measure: 'runs', goals: [[1, 'First ride', 'Finish a run'], [25, 'Regular', 'Finish 25 runs'], [100, 'Stable hand', 'Finish 100 runs'], [500, 'Old hand', 'Finish 500 runs']] },
  { id: 'streak', group: 'Riding out', measure: 'streak', goals: [[3, 'Three in a row', 'Type on 3 days running'], [7, 'A full week', 'Type on 7 days running'], [30, 'A full month', 'Type on 30 days running'], [100, 'A hundred days', 'Type on 100 days running']] },
  { id: 'hours', group: 'Riding out', measure: 'minutes', goals: [[60, 'One hour', 'Type for an hour in all'], [600, 'Ten hours', 'Type for ten hours in all']] },
  { id: 'speed', group: 'Speed', measure: 'speed', goals: [[25, 'Trot', '25 WPM in a test of 30 seconds or more'], [45, 'Canter', '45 WPM in a test of 30 seconds or more'], [70, 'Gallop', '70 WPM in a test of 30 seconds or more'], [100, 'Hundred club', '100 WPM in a test of 30 seconds or more']] },
  { id: 'clean', group: 'Accuracy', measure: 'clean', goals: [[1, 'Clear round', 'A run of 25 words or more with no wrong key'], [10, 'Ten clear rounds', '10 runs with no wrong key'], [50, 'Clean hands', '50 runs with no wrong key']] },
  { id: 'fixed', group: 'Accuracy', measure: 'fixed', goals: [[5, 'Put right', 'Clear 5 words from your mistake book'], [50, 'Good as new', 'Clear 50 words from your mistake book']] },
  { id: 'long', group: 'Stamina', measure: 'longest', goals: [[300, 'Long hack', 'One run of 5 minutes'], [600, 'Cross-country', 'One run of 10 minutes']] },
  { id: 'daily', group: 'Stamina', measure: 'daily', goals: [[1, 'Daily rider', 'Finish a daily ride'], [10, 'Ten dailies', 'Finish 10 daily rides']] },
  { id: 'games', group: 'Curious', measure: 'games', goals: [[5, 'Good sport', 'Play 5 different games'], [15, 'All-rounder', 'Play 15 different games']] },
  { id: 'lessons', group: 'Curious', measure: 'lessons', goals: [[1, 'Saddled up', 'Pass a lesson'], [25, 'Schooled', 'Pass 25 lessons']] },
];
interface Tally { runs: number; streak: number; minutes: number; speed: number; clean: number; fixed: number; longest: number; daily: number; games: number; lessons: number }

export function rosettes(sessions: readonly SavedSession[], lessons: readonly number[]): Rosette[] {
  const rows = sessions.map(activityRow).filter(row => Number.isFinite(row.timestamp)), done = rows.filter(recordEligible);
  const typed = done.filter(row => row.session.kind === 'test' || row.session.kind === 'practice');
  const plainText = (type: string) => !type.includes(',') && type !== 'free writing';
  const dailies = new Set(typed.filter(row => object(row.session.data.configuration).textType === 'daily ride').map(row => localDay(row.timestamp)));
  const tally: Tally = {
    runs: done.length, streak: streaks(rows).longest, minutes: Math.floor(rows.reduce((sum, row) => sum + (row.seconds ?? 0), 0) / 60),
    speed: typed.reduce((top, row) => (row.seconds ?? 0) >= 29.5 && plainText(row.textType) && (row.accuracy ?? 0) >= 85 ? Math.max(top, Math.round(row.wpm ?? 0)) : top, 0),
    clean: typed.filter(row => row.accuracy === 100 && (numeric(row.session.data.correctChars) ?? 0) >= 100).length,
    fixed: mistakeBook(sessions).filter(entry => entry.fixed).length, longest: Math.floor(typed.reduce((top, row) => Math.max(top, row.seconds ?? 0), 0) + .5), daily: dailies.size,
    games: new Set(rows.filter(row => row.session.kind === 'game').map(row => row.session.mode.split(' · ')[0])).size, lessons: lessons.length,
  };
  return steps.flatMap(step => step.goals.map(([goal, title, how]) => ({ id: `${step.id}-${goal}`, group: step.group, title, how, goal, now: Math.min(goal, tally[step.measure]), won: tally[step.measure] >= goal })));
}
/** What one run brought that the runs before it had not. */
export function newRosettes(sessions: readonly SavedSession[], lessons: readonly number[], id: string | undefined): Rosette[] {
  if (!id || !sessions.some(session => session.id === id)) return [];
  const before = new Set(rosettes(sessions.filter(session => session.id !== id), lessons).filter(row => row.won).map(row => row.id));
  return rosettes(sessions, lessons).filter(row => row.won && !before.has(row.id));
}
