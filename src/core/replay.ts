import { BACK, BACK_WORD, type ReplayLog } from './replayLog';
import { TypingEngine, type EngineState } from './TypingEngine';

export interface ReplayMark {
  kind: 'mistake' | 'pause';
  /** When it began, in milliseconds from the first key. */
  at: number;
  wordIndex: number;
  word: string;
  /** For a mistake: what was asked for and what was pressed. */
  expected: string; typed: string;
  /** For a pause: how long nothing happened. */
  ms: number;
}
export interface ReplayStory {
  marks: ReplayMark[];
  /** Speed in equal slices of the run, for the strip under the player. */
  speeds: number[];
  /** Presses of Backspace. */
  fixes: number;
}
export interface ReplayFrame { state: EngineState; time: number; key: string; keyAt: number; correct: boolean }

/** Plays a run again on its own clock, through the same engine that measured it. */
export class ReplayPlayer {
  private clock = 0;
  private engine: TypingEngine;
  private next = 0;
  private last = { key: '', at: -1e6, correct: true };
  private readonly keys: string[];
  private readonly times: number[];
  constructor(readonly log: ReplayLog) {
    this.keys = [...log.keys];
    let at = 0;
    this.times = log.gaps.map(gap => (at += gap));
    this.engine = this.fresh();
  }
  private fresh() {
    const engine = new TypingEngine(0, 0, { ...this.log.rules, minSpeed: 0, minAccuracy: 0, minBurst: 0 }, () => this.clock);
    engine.loadText(this.log.text);
    return engine;
  }
  get total() { return Math.max(this.log.total, this.times[this.times.length - 1] ?? 0); }
  /** Moves to a moment, or to before the first key when the time is negative. Going back starts over, which takes no time worth noticing. */
  seek(time: number): ReplayFrame {
    const target = Math.max(-1, Math.min(this.total, time));
    if (target < this.clock) { this.engine = this.fresh(); this.next = 0; this.last = { key: '', at: -1e6, correct: true }; this.clock = 0; }
    while (this.next < this.keys.length && this.times[this.next]! <= target) this.press();
    this.clock = target;
    return this.frame();
  }
  private press() {
    const key = this.keys[this.next]!, at = this.times[this.next]!;
    this.clock = at; this.engine.input(key); this.next++;
    this.last = { key, at, correct: key === BACK || key === BACK_WORD || this.engine.getState().lastKeyCorrect };
  }
  frame(): ReplayFrame { return { state: this.engine.getState(), time: Math.max(0, this.clock), key: this.last.key, keyAt: this.last.at, correct: this.last.correct }; }
}

/** What happened in a run: every mistake, every stop, and how the speed moved. */
export function readStory(log: ReplayLog, slices = 60): ReplayStory {
  const keys = [...log.keys], engine = new TypingEngine(0, 0, { ...log.rules, minSpeed: 0, minAccuracy: 0, minBurst: 0 }, () => at);
  let at = 0, fixes = 0;
  engine.loadText(log.text);
  const words = log.text.split(' '), marks: ReplayMark[] = [], sorted = log.gaps.slice(1).sort((a, b) => a - b), typical = sorted[Math.floor(sorted.length / 2)] ?? 200;
  const pause = Math.max(900, typical * 4), total = Math.max(log.total, 1), good = new Array<number>(slices).fill(0);
  keys.forEach((key, index) => {
    const gap = log.gaps[index]!, before = engine.getKeystrokeLog().length, word = Math.min(engine.wordIndex, words.length - 1);
    if (index && gap >= pause) marks.push({ kind: 'pause', at, wordIndex: word, word: words[word] ?? '', expected: '', typed: '', ms: gap });
    at += gap; engine.input(key);
    if (key === BACK || key === BACK_WORD) { fixes++; return; }
    const stroke = engine.getKeystrokeLog()[before];
    if (!stroke) return;
    if (stroke.correct) good[Math.min(slices - 1, Math.floor(at / total * slices))]! += 1;
    else marks.push({ kind: 'mistake', at, wordIndex: stroke.wordIndex, word: words[stroke.wordIndex] ?? '', expected: stroke.expected, typed: stroke.key, ms: 0 });
  });
  const minutes = total / slices / 60000;
  // Each slice leans on its neighbours, so the strip shows a shape and not a comb.
  const speeds = good.map((_, index) => { const near = good.slice(Math.max(0, index - 1), index + 2); return Math.round(near.reduce((sum, value) => sum + value, 0) / near.length / 5 / minutes); });
  return { marks, speeds, fixes };
}

/** "0:07" for a moment in a run. */
export const momentLabel = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
