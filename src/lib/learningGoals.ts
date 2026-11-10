import { object } from './activity';
export interface LearningGoals { focus: 'accuracy' | 'balanced' | 'speed'; wpm: number; accuracy: number; minutes: number; keyboard: boolean }
export const defaultGoals: LearningGoals = { focus: 'balanced', wpm: 40, accuracy: 97, minutes: 10, keyboard: true };
export function readGoals(value: unknown): LearningGoals {
  const data = object(value);
  const bound = (key: string, fallback: number, min: number, max: number) => typeof data[key] === 'number' && Number.isFinite(data[key]) ? Math.max(min, Math.min(max, Math.round(data[key] as number))) : fallback;
  return { focus: ['accuracy', 'balanced', 'speed'].includes(String(data.focus)) ? data.focus as LearningGoals['focus'] : 'balanced', wpm: bound('wpm', 40, 10, 200), accuracy: bound('accuracy', 97, 95, 100), minutes: bound('minutes', 10, 3, 60), keyboard: typeof data.keyboard === 'boolean' ? data.keyboard : true };
}
