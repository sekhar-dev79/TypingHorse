import { object } from './activity';
export interface LearningGoals { wpm: number; accuracy: number; minutes: number }
export const defaultGoals: LearningGoals = { wpm: 40, accuracy: 97, minutes: 10 };
export function readGoals(value: unknown): LearningGoals {
  const data = object(value);
  const bound = (key: keyof LearningGoals, min: number, max: number) => typeof data[key] === 'number' && Number.isFinite(data[key]) ? Math.max(min, Math.min(max, Math.round(data[key] as number))) : defaultGoals[key];
  return { wpm: bound('wpm', 10, 200), accuracy: bound('accuracy', 95, 100), minutes: bound('minutes', 3, 60) };
}
