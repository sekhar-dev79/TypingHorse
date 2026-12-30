import type { GameRoute } from '../app/routes';
import { placedStage } from '../data/course';
import { curriculum, nextLesson } from '../data/curriculum';
import type { SavedSession } from '../hooks/useAccount';
import { activityRow, localDay, mean, recordEligible, streaks } from './activity';
import { drillFocus, hasFocus, type DrillFocus } from './focus';
import { openMistakes } from './mistakes';
import { keyEvidence } from './skillInsights';
import { dueReviews } from './review';

export type PlanStepId = 'warmup' | 'lesson' | 'test' | 'game';
export interface PlanStep { id: PlanStepId; title: string; detail: string; minutes: number; done: boolean; lesson?: number; review?: boolean; game?: GameRoute; /** What the warm-up works on, when it is not simply the weak keys. */ focus?: DrillFocus }
export interface DayPlan {
  steps: PlanStep[]; focus: DrillFocus; secondsToday: number; streak: number; week: { day: string; letter: string; active: boolean; today: boolean }[];
  /** Average speed over the latest typing runs, or null before the first. */
  speed: number | null; accuracy: number | null; best: number | null;
}

const games: { id: GameRoute; title: string; why: string }[] = [
  { id: 'ride', title: 'Wild Ride', why: 'Whole words, one clean go at each' },
  { id: 'garden', title: 'Key Garden', why: 'Grows the letter pairs that slow you down' },
  { id: 'bullseye', title: 'Bullseye', why: 'Rewards clean typing over quick typing' },
  { id: 'jump', title: 'Clear Round', why: 'One word for every fence, against the clock' },
  { id: 'lanterns', title: 'Lantern Lake', why: 'Holds more words in your head' },
  { id: 'proofreader', title: 'Proofreader', why: 'Trains your eye for small mistakes' },
  { id: 'comet', title: 'Comet Watch', why: 'Gets each word right the first time, under pressure' },
  { id: 'rhythm', title: 'Rhythm Trail', why: 'Evens out your timing' },
  { id: 'tower', title: 'Sky Tower', why: 'Every slip leans the tower, so stay clean' },
  { id: 'flashback', title: 'Flashback', why: 'Holds longer phrases in your head' },
  { id: 'flight', title: 'Ring Flight', why: 'Keeps your hands moving at one steady pace' },
  { id: 'race', title: 'Typing Grand Prix', why: 'Keeps a steady speed under pressure' },
  { id: 'dictation', title: 'Dictation', why: 'Type what you hear, eyes free' },
];
const symbolGame = { id: 'vault' as GameRoute, title: 'Symbol Vault', why: 'Symbols are where you slip most' };
const numberGame = { id: 'checkout' as GameRoute, title: 'Checkout', why: 'Numbers are where you slip most' };

/** Three short things worth doing today, chosen from what has been typed so far. */
export function dayPlan(sessions: SavedSession[], lessons: number[], now = new Date()): DayPlan {
  const rows = sessions.map(activityRow).filter(row => Number.isFinite(row.timestamp));
  const today = localDay(now), todays = rows.filter(row => localDay(row.timestamp) === today);
  const typing = rows.filter(row => row.session.kind === 'test' || row.session.kind === 'practice').filter(recordEligible).sort((a, b) => a.timestamp - b.timestamp);
  const latest = typing.slice(-8), speed = mean(latest.map(row => row.wpm));
  const focus = drillFocus(sessions);
  const finished = (kind: string) => todays.some(row => row.session.kind === kind && !['Abandoned', 'Failed'].includes(row.outcome));
  const targets = [...focus.keys.map(key => key.toUpperCase()), ...focus.pairs];

  const review = dueReviews(sessions, now.getTime()).find(row => curriculum[row.index] && !curriculum[row.index]!.question);
  const next = nextLesson(lessons, placedStage(sessions));
  // People who already type well and never opened the course get a test instead of lesson one.
  const experienced = lessons.length === 0 && (speed ?? 0) >= 45;
  const second: PlanStep = experienced || next === undefined
    ? { id: 'test', title: 'Speed test', detail: 'One minute, to see where you are', minutes: 1, done: finished('test') }
    : review
      ? { id: 'lesson', title: `Look back: ${curriculum[review.index]!.title}`, detail: 'A quick check that it stuck', minutes: 2, done: false, lesson: review.index, review: true }
      : { id: 'lesson', title: curriculum[next]!.title, detail: lessons.length ? 'Your next lesson' : 'Your first lesson', minutes: 3, done: todays.some(row => row.outcome === 'Mastered'), lesson: next };

  // Words that went wrong come first: they are the quickest thing to put right.
  const trouble = openMistakes(sessions).slice(0, 12).map(entry => entry.word), words = trouble.length >= 4;
  const evidence = keyEvidence(sessions.slice(-40));
  const rate = (test: RegExp) => { const keys = evidence.filter(row => test.test(row.key)); const attempts = keys.reduce((sum, row) => sum + row.attempts, 0); return attempts < 25 ? 0 : keys.reduce((sum, row) => sum + row.errors, 0) / attempts; };
  const symbols = rate(/[^a-z0-9 ]/i), numbers = rate(/\d/);
  const game = Math.max(symbols, numbers) > .1 ? symbols >= numbers ? symbolGame : numberGame : games[Math.floor(now.getTime() / 86_400_000) % games.length]!;

  const week = Array.from({ length: 7 }, (_, index) => { const date = new Date(now); date.setDate(date.getDate() - 6 + index); const day = localDay(date); return { day, letter: 'SMTWTFS'[date.getDay()]!, active: rows.some(row => localDay(row.timestamp) === day), today: day === today }; });
  return {
    steps: [
      words ? { id: 'warmup', title: 'Put your mistakes right', detail: `${trouble.slice(0, 3).join(', ')} and ${trouble.length - 3} more`, minutes: 1, done: finished('practice'), focus: { keys: [], pairs: [], words: trouble } }
        : { id: 'warmup', title: 'Warm up', detail: hasFocus(focus) ? `A drill on ${targets.slice(0, 4).join(', ')}` : 'One easy minute of everyday words', minutes: 1, done: finished('practice') },
      second,
      { id: 'game', title: game.title, detail: game.why, minutes: 2, done: finished('game'), game: game.id },
    ],
    focus, week, speed: speed === null ? null : Math.round(speed), accuracy: mean(latest.map(row => row.accuracy)), best: typing.length ? Math.max(...typing.map(row => row.wpm ?? 0)) : null,
    secondsToday: todays.reduce((sum, row) => sum + (row.seconds ?? 0), 0), streak: streaks(rows, now).current,
  };
}
