import type { Gait } from '../lib/gaits';
import { coreLessons, curriculum, type LearningLesson } from './curriculum';

export interface CoursePart { gait: Gait; name: string; goal: string; stages: number[]; check?: { words: string; accuracy: number; wpm: number } }
/** The path in four parts, named like the speeds they lead to. */
export const courseParts: CoursePart[] = [
  { gait: 'walk', name: 'Walk', goal: 'Every letter, without looking', stages: [0, 1, 2, 3], check: { accuracy: 94, wpm: 15, words: 'the quick grey horse jumped over a box while five lazy dogs watched from the warm kitchen and nobody made a sound until next morning' } },
  { gait: 'trot', name: 'Trot', goal: 'Words and sentences that flow', stages: [4, 5, 6], check: { accuracy: 95, wpm: 25, words: 'people who type well do not think about letters any more they see a word and their hands already know the way much like walking down a familiar street in the evening' } },
  { gait: 'canter', name: 'Canter', goal: 'The whole keyboard, at a useful speed', stages: [7, 8, 9], check: { accuracy: 96, wpm: 35, words: 'On 14 May, Anna wrote: "Can we meet at 10:30?" It was short, but it had everything. The cafe was closed, so they chose No. 27 (the one with the blue door) and paid $18.50.' } },
  { gait: 'gallop', name: 'Gallop', goal: 'Real speed, for as long as you like', stages: [10, 11, 12, 13, 14] },
];
export const CLASSIC_STAGE = 15;

/** The single key a lesson introduces, if it introduces one. */
export const newKey = (lesson: LearningLesson): string | null => lesson.title === 'Meet the Spacebar' ? ' ' : lesson.keys.length === 1 && lesson.title.startsWith('Meet ') ? lesson.keys : null;
const keyLessons = coreLessons.flatMap(index => { const key = newKey(curriculum[index]!); return key ? [{ index, key, stage: curriculum[index]!.stage }] : []; });
export const courseKeys = keyLessons.map(row => row.key).join('');
export const knownKeys = (mastered: readonly number[], placed = 0) => keyLessons.filter(row => row.stage < placed || mastered.includes(row.index)).map(row => row.key).join('');

/** The stage someone starts from after showing they already know what comes before it. */
export const placedStage = (sessions: readonly { data: Record<string, unknown> }[]) => sessions.reduce((stage, session) => typeof session.data.placementStage === 'number' && session.data.passed === true ? Math.max(stage, session.data.placementStage) : stage, 0);

/** Accuracy a lesson asks for. Early lessons are forgiving, later ones are not. */
export function accuracyFor(lesson: LearningLesson, goal: number) {
  return lesson.stage < 4 || lesson.stage === CLASSIC_STAGE ? 90 : lesson.stage < 7 ? 94 : lesson.stage < 9 ? 96 : Math.max(97, Math.min(99, goal));
}

export interface LessonStep { id: 'meet' | 'try' | 'remember' | 'run'; label: string; text: string; guided: boolean; duration: number }
/** What happens in a lesson: meet it, try it with help, then do it from memory. */
export function lessonSteps(lesson: LearningLesson): LessonStep[] {
  if (lesson.question) return [];
  const [guided = lesson.text, recall = lesson.text] = lesson.practice ?? [];
  if (lesson.stage >= 8) return [{ id: 'run', label: 'Type it', text: lesson.text, guided: false, duration: lesson.duration ?? 0 }];
  const words = lesson.text.split(' ');
  const taste = lesson.practice || words.length < 7 ? guided : words.slice(0, Math.min(12, Math.ceil(words.length / 2))).join(' ');
  return [
    ...(newKey(lesson) ? [{ id: 'meet' as const, label: 'Meet it', text: '', guided: true, duration: 0 }] : []),
    { id: 'try', label: 'Try it', text: taste, guided: true, duration: 0 },
    { id: 'remember', label: 'From memory', text: lesson.practice ? recall : lesson.text, guided: false, duration: 0 },
  ];
}
