import type { SavedSession } from '../hooks/useAccount';

/** Days to wait before a passed lesson is worth checking again. Each clean check waits longer. */
export const reviewSteps = [1, 3, 7, 14, 30, 60];
const DAY = 86_400_000;

export interface LessonMemory { index: number; passes: number; lastPassed: number; due: number }

/** Works out when each passed lesson should come back, from the sessions alone. */
export function lessonMemory(sessions: SavedSession[]): LessonMemory[] {
  const memory = new Map<number, LessonMemory>();
  const lessons = sessions
    .filter(session => session.kind === 'lesson' && typeof session.data.lessonIndex === 'number')
    .map(session => ({ index: session.data.lessonIndex as number, passed: session.data.passed === true, review: session.data.review === true, finished: session.data.outcome !== 'abandoned', at: Date.parse(session.occurred_at) }))
    .filter(session => Number.isFinite(session.at))
    .sort((a, b) => a.at - b.at);
  for (const { index, passed, review, finished, at } of lessons) {
    const prior = memory.get(index);
    if (passed) {
      // Repeating a lesson the same day is practice, not proof that it stuck.
      const spaced = !prior || at >= prior.lastPassed + DAY * .75;
      const passes = (prior?.passes ?? 0) + (spaced ? 1 : 0);
      memory.set(index, { index, passes, lastPassed: at, due: at + reviewSteps[Math.min(passes, reviewSteps.length) - 1]! * DAY });
    } else if (review && finished && prior) {
      memory.set(index, { ...prior, passes: 1, due: at });
    }
  }
  return [...memory.values()];
}

/** Lessons to look at again now, longest overdue first. */
export const dueReviews = (sessions: SavedSession[], now = Date.now()) => lessonMemory(sessions).filter(row => row.due <= now).sort((a, b) => a.due - b.due);
