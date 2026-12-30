import {
  calculateAccuracy,
  calculateRawWPM,
  calculateWPM,
} from "../utils/calculations";
import { calculateConsistency } from "../utils/consistency";
import type { ConfidenceMode, DeleteOnError, Difficulty, StopOnError } from "./settings";
import { BACK, BACK_WORD, type ReplayLog } from "./replayLog";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface CharState {
  readonly char: string;
  readonly typed?: string;
  readonly status: "pending" | "correct" | "incorrect" | "extra";
}

export interface WordState {
  readonly chars: CharState[];
  readonly completed: boolean;
}

export interface EngineState {
  readonly revision: number;
  /** `ms` is the usual time it took to reach the key. It is known once the run is over. */
  readonly keyStats: { key: string; attempts: number; errors: number; ms?: number }[];
  readonly timeline: TypingSample[];
  readonly keyErrors: { key: string; count: number }[];
  readonly words: WordState[];
  readonly currentWordIndex: number;
  readonly currentCharIndex: number;
  readonly isStarted: boolean;
  readonly isFinished: boolean;
  readonly isFailed: boolean;
  readonly failReason: string;
  readonly startTime: number | null;
  readonly endTime: number | null;
  readonly correctChars: number;
  readonly incorrectChars: number;
  readonly extraChars: number;
  readonly missedChars: number;
  readonly backspaceCount: number;
  readonly totalTyped: number;
  readonly wpm: number;
  readonly rawWpm: number;
  readonly accuracy: number;
  readonly consistency: number;
  readonly elapsedMs: number;
  readonly lastKeyCorrect: boolean;
  readonly wpmSamples: number[];
  /** Two-key movements that took longest, measured when a run ends. */
  readonly slowPairs: SlowPair[];
  /** Which key was pressed when another one was expected, measured when a run ends. */
  readonly confusions: Confusion[];
  /** The typical gap between two correct keys, in milliseconds. */
  readonly typicalGapMs: number;
  /** Speed of the last finished word. */
  readonly burst: number;
  /** Words with at least one wrong key, corrected or not, measured when a run ends. */
  readonly missedWords: MissedWord[];
  /** Words typed cleanly but well under the pace of the rest. */
  readonly slowWords: SlowWord[];
  /** Every key with its timing, ready to be played back once the run has ended. */
  readonly replay: ReplayLog | null;
}

export interface MissedWord { word: string; count: number }
export interface SlowWord { word: string; wpm: number }

export interface SlowPair { pair: string; ms: number; count: number }
export interface Confusion { expected: string; typed: string; count: number }

export interface TypingSample {
  seconds: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errors: number;
}

export interface KeystrokeRecord {
  readonly key: string;
  readonly timestamp: number;
  readonly correct: boolean;
  /** The character the text asked for. */
  readonly expected: string;
  /** False when Backspace was used just before, so the gap is not a typing rhythm. */
  readonly flowing: boolean;
  readonly wordIndex: number;
  readonly charIndex: number;
}

export interface EngineConfig {
  difficulty: Difficulty;
  stopOnError: StopOnError;
  confidenceMode: ConfidenceMode;
  quickEnd: boolean;
  freedomMode: boolean;
  blindMode: boolean;
  minSpeed: number;
  minAccuracy: number;
  minBurst: number;
  /** What a wrong key takes away with it. */
  deleteOnError: DeleteOnError;
  /** A Space in the wrong place counts as a wrong letter. */
  strictSpace: boolean;
}

type Listener = (state: EngineState) => void;

// Phone keyboards and some layouts type curly quotes and long dashes on their own.
const typographic: Record<string, string> = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u00a0': ' ' };
const LONGEST_GAP_MS = 1500;

/** Reads rhythm and mix-ups out of a finished run. */
export function analyseKeystrokes(log: readonly KeystrokeRecord[]) {
  const gaps: number[] = [];
  const pairs = new Map<string, { total: number; count: number }>();
  const mixups = new Map<string, Confusion>();
  const reach = new Map<string, { total: number; count: number }>();
  log.forEach((stroke, index) => {
    if (!stroke.correct && stroke.expected && stroke.key !== stroke.expected) {
      const id = stroke.expected + stroke.key, prior = mixups.get(id);
      mixups.set(id, { expected: stroke.expected, typed: stroke.key, count: (prior?.count ?? 0) + 1 });
    }
    const previous = log[index - 1];
    if (!previous?.correct || !stroke.correct || !stroke.flowing) return;
    const gap = stroke.timestamp - previous.timestamp;
    if (gap <= 0 || gap > LONGEST_GAP_MS) return;
    gaps.push(gap);
    const key = stroke.expected ?? stroke.key, own = reach.get(key) ?? { total: 0, count: 0 }; reach.set(key, { total: own.total + gap, count: own.count + 1 });
    if (previous.key === ' ' || stroke.key === ' ' || previous.key === stroke.key) return;
    const pair = (previous.key + stroke.key).toLowerCase(), prior = pairs.get(pair) ?? { total: 0, count: 0 };
    pairs.set(pair, { total: prior.total + gap, count: prior.count + 1 });
  });
  gaps.sort((a, b) => a - b);
  const typicalGapMs = gaps.length ? Math.round(gaps[Math.floor(gaps.length / 2)]!) : 0;
  const slowPairs = [...pairs]
    .map(([pair, { total, count }]) => ({ pair, ms: Math.round(total / count), count }))
    .filter(row => row.count >= 2 && row.ms > typicalGapMs * 1.2)
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 12);
  return { slowPairs, typicalGapMs, reach: new Map([...reach].map(([key, { total, count }]) => [key, Math.round(total / count)] as const)), confusions: [...mixups.values()].sort((a, b) => b.count - a.count).slice(0, 20) };
}

/** Finds the words that went wrong and the ones that dragged. */
export function analyseWords(log: readonly KeystrokeRecord[], words: readonly string[]) {
  const spans = new Map<number, { from: number; to: number; wrong: boolean; fixed: boolean }>();
  let before = log[0]?.timestamp ?? 0;
  for (const stroke of log) {
    const span = spans.get(stroke.wordIndex) ?? { from: before, to: before, wrong: false, fixed: false };
    span.to = before = stroke.timestamp; span.wrong ||= !stroke.correct; span.fixed ||= !stroke.flowing;
    spans.set(stroke.wordIndex, span);
  }
  const missed = new Map<string, number>(), clean: SlowWord[] = [];
  for (const [index, span] of spans) {
    const word = words[index];
    if (!word) continue;
    if (span.wrong) missed.set(word, (missed.get(word) ?? 0) + 1);
    // The first word has no run-up, so its speed says little.
    else if (!span.fixed && index > 0 && word.length > 2 && span.to > span.from) clean.push({ word, wpm: calculateWPM(word.length + 1, span.to - span.from) });
  }
  const speeds = clean.map(row => row.wpm).sort((a, b) => a - b), limit = (speeds[Math.floor(speeds.length / 2)] ?? 0) * .65;
  const slowest = clean.filter(row => row.wpm < limit).sort((a, b) => a.wpm - b.wpm);
  return {
    missedWords: [...missed].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count).slice(0, 40),
    slowWords: slowest.filter((row, index) => slowest.findIndex(other => other.word === row.word) === index).slice(0, 8),
  };
}

const defaultConfig: EngineConfig = {
  difficulty: "normal",
  stopOnError: "off",
  confidenceMode: "off",
  quickEnd: false,
  freedomMode: false,
  blindMode: false,
  minSpeed: 0,
  minAccuracy: 0,
  minBurst: 0,
  deleteOnError: "off",
  strictSpace: false,
};

/** Ctrl on Windows and Linux, Option or Command on a Mac, clear the whole word. */
const deletesWord = (event: KeyboardEvent) => event.ctrlKey || event.altKey || event.metaKey;

/** Shortcuts are left to the browser. AltGr and Option still type symbols on many layouts. */
export function isShortcut(event: KeyboardEvent): boolean {
  if (event.getModifierState?.("AltGraph")) return false;
  return event.ctrlKey || event.metaKey || (event.altKey && /^[a-z0-9 ]$/i.test(event.key));
}

// ─── Engine ─────────────────────────────────────────────────────────────────

export class TypingEngine {
  private words: WordState[] = [];
  private currentWordIndex = 0;
  private currentCharIndex = 0;
  private isStarted = false;
  private isFinished = false;
  private isFailed = false;
  private failReason = "";
  private startTime: number | null = null;
  private endTime: number | null = null;

  // correctChars is what stands correct in the text, so retyping a letter cannot raise the speed.
  // correctKeystrokes is every correct press, which accuracy is based on.
  private correctChars = 0;
  private correctKeystrokes = 0;
  private incorrectChars = 0;
  private extraChars = 0;
  private missedChars = 0;
  private backspaceCount = 0;
  private totalTyped = 0;
  private lastKeyCorrect = true;

  private keystrokeLog: KeystrokeRecord[] = [];
  private wpmSamples: number[] = [];
  private timeline: TypingSample[] = [];
  private lastSampleTime = 0;
  private cachedConsistency = 100;
  private correctedLast = false;
  private analysis: ReturnType<typeof analyseKeystrokes> & ReturnType<typeof analyseWords> | null = null;
  private pressed: { key: string; at: number }[] = [];
  private replay: ReplayLog | null = null;
  private wordStart = 0;
  private burst = 0;
  private keyStats = new Map<string, { attempts: number; errors: number }>();
  private textSource: (() => string) | null = null;

  private listeners: Set<Listener> = new Set();
  private originalText: string[] = [];

  private duration: number;
  private wordCount: number;
  private config: EngineConfig;

  /** A replay runs on its own clock; everything else uses real time. */
  constructor(duration = 30, wordCount = 50, config?: Partial<EngineConfig>, private readonly now: () => number = () => performance.now()) {
    this.duration = duration;
    this.wordCount = wordCount;
    this.config = { ...defaultConfig, ...config };
  }

  // ─── Public API ─────────────────────────────────────────────────────────

  private revision = 0;
  loadText(text: string): void {
    this.originalText = text.split(/\s+/).filter(Boolean);
    this.reset();
  }

  setTextSource(source: () => string): void { this.textSource = source; }

  start(): void {
    if (this.isStarted || this.isFinished) return;
    this.isStarted = true;
    this.startTime = this.now();
    this.lastSampleTime = this.startTime;
    this.notify();
  }

  tick(): void {
    if (!this.isStarted || this.isFinished || this.isFailed) return;
    this.checkCompletion();
    if (!this.isFinished) this.sampleWPM();
    this.notify();
  }

  processKey(event: KeyboardEvent): void {
    if (this.isStarted && this.duration > 0 && this.getElapsedMs() >= this.duration * 1000) { this.tick(); return; }
    if (this.isFinished || this.isFailed) return;

    const { key } = event;
    if (event.isComposing || (key.length !== 1 && key !== "Backspace")) return;
    if (key !== "Backspace" && isShortcut(event)) return;
    this.input(key === "Backspace" ? (deletesWord(event) ? BACK_WORD : BACK) : key);
  }

  /** Types one character, or one of the two delete signs. */
  input(key: string): void {
    if (this.isFinished || this.isFailed) return;
    const deleting = key === BACK || key === BACK_WORD;
    // Space and Backspace have nothing to act on yet, so they do not start the clock.
    if (!this.isStarted && (deleting || key === " " || !this.words.length)) return;

    if (!this.isStarted) {
      this.start();
    }

    this.pressed.push({ key, at: this.now() - this.startTime! });

    if (deleting) {
      this.handleBackspace(key === BACK_WORD);
    } else if (key === " ") {
      this.handleSpace();
    } else {
      this.handleCharacter(key);
    }

    this.sampleWPM();
    this.checkThresholds();
    // Timed sessions grow in small batches instead of allocating 7,200 words up front.
    if (this.duration > 0 && !this.isFinished && this.textSource && this.words.length - this.currentWordIndex < 80) {
      const more = this.textSource().split(' ').filter(Boolean);
      this.originalText.push(...more);
      this.words = this.words.concat(more.map(word => ({ chars: [...word].map(char => ({ char, status: 'pending' as const })), completed: false })));
    }
    this.checkCompletion();
    this.notify();
  }

  reset(): void {
    this.revision++;
    this.currentWordIndex = 0;
    this.currentCharIndex = 0;
    this.isStarted = false;
    this.isFinished = false;
    this.isFailed = false;
    this.failReason = "";
    this.startTime = null;
    this.endTime = null;
    this.correctChars = 0;
    this.correctKeystrokes = 0;
    this.correctedLast = false;
    this.analysis = null;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.missedChars = 0;
    this.backspaceCount = 0;
    this.totalTyped = 0;
    this.lastKeyCorrect = true;
    this.keystrokeLog = [];
    this.pressed = [];
    this.replay = null;
    this.wordStart = 0;
    this.burst = 0;
    this.wpmSamples = [];
    this.timeline = [];
    this.lastSampleTime = 0;
    this.cachedConsistency = 100;
    this.keyStats.clear();

    this.words = this.originalText.map((word) => ({
      chars: word.split("").map((char) => ({
        char,
        status: "pending" as const,
      })),
      completed: false,
    }));

    this.notify();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): EngineState {
    const elapsed = this.getElapsedMs();
    const mistakes = new Map<string, number>();
    if (this.isFinished) for (const stroke of this.keystrokeLog) {
      if (!stroke.correct) mistakes.set(stroke.key, (mistakes.get(stroke.key) ?? 0) + 1);
    }
    return {
      revision: this.revision,
      keyStats: [...this.keyStats].map(([key, value]) => { const ms = this.analysis?.reach.get(key); return { key, ...value, ...(ms ? { ms } : {}) }; }),
      timeline: [...this.timeline],
      keyErrors: [...mistakes].map(([key,count]) => ({key,count})).sort((a,b) => b.count-a.count),
      words: this.words,
      currentWordIndex: this.currentWordIndex,
      currentCharIndex: this.currentCharIndex,
      isStarted: this.isStarted,
      isFinished: this.isFinished,
      isFailed: this.isFailed,
      failReason: this.failReason,
      startTime: this.startTime,
      endTime: this.endTime,
      correctChars: this.correctChars,
      incorrectChars: this.incorrectChars,
      extraChars: this.extraChars,
      missedChars: this.missedChars,
      backspaceCount: this.backspaceCount,
      totalTyped: this.totalTyped,
      wpm: calculateWPM(this.correctChars, elapsed),
      rawWpm: calculateRawWPM(this.totalTyped, elapsed),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalTyped),
      consistency: this.cachedConsistency,
      elapsedMs: elapsed,
      lastKeyCorrect: this.lastKeyCorrect,
      wpmSamples: [...this.wpmSamples],
      slowPairs: this.analysis?.slowPairs ?? [],
      confusions: this.analysis?.confusions ?? [],
      typicalGapMs: this.analysis?.typicalGapMs ?? 0,
      burst: this.burst,
      missedWords: this.analysis?.missedWords ?? [],
      slowWords: this.analysis?.slowWords ?? [],
      replay: this.replay,
    };
  }

  getKeystrokeLog(): readonly KeystrokeRecord[] {
    return this.keystrokeLog;
  }

  get wordIndex(): number {
    return this.currentWordIndex;
  }

  getWpmSamples(): readonly number[] {
    return this.wpmSamples;
  }

  getDuration(): number {
    return this.duration;
  }

  getWordCount(): number {
    return this.wordCount;
  }

  setDuration(duration: number): void {
    this.duration = duration;
  }

  setWordCount(wordCount: number): void {
    this.wordCount = wordCount;
  }

  setConfig(patch: Partial<EngineConfig>): void {
    this.config = { ...this.config, ...patch };
  }

  getConfig(): EngineConfig {
    return { ...this.config };
  }

  // ─── Private Methods ───────────────────────────────────────────────────

  private countKey(expected: string, correct: boolean): void {
    const prior = this.keyStats.get(expected) ?? { attempts: 0, errors: 0 };
    this.keyStats.set(expected, { attempts: prior.attempts + 1, errors: prior.errors + (correct ? 0 : 1) });
  }

  /** Counts a wrong press without moving forward. */
  private countMistake(key: string, expected: string): void {
    this.lastKeyCorrect = false;
    this.totalTyped++;
    this.incorrectChars++;
    this.recordKeystroke(key, false, expected);
  }

  private handleCharacter(rawKey: string): void {
    const word = this.words[this.currentWordIndex];
    if (!word) return;

    const charIndex = this.currentCharIndex;
    const expected = word.chars[charIndex]?.char;
    const key = expected !== undefined && rawKey !== expected ? typographic[rawKey] ?? rawKey : rawKey;

    if (expected !== undefined) {
      const isCorrect = key === expected;
      this.countKey(expected, isCorrect);

      if (!isCorrect && this.config.difficulty === "master") {
        this.countMistake(key, expected);
        this.fail("You chose to stop at the first wrong key.");
        return;
      }
      if (!isCorrect && this.config.stopOnError === "letter") {
        this.countMistake(key, expected);
        return;
      }
      if (!isCorrect && this.config.deleteOnError !== "off") {
        this.countMistake(key, expected);
        this.clearFrom(this.config.deleteOnError === "word" ? 0 : Math.max(0, charIndex - 1));
        this.correctedLast = true;
        return;
      }

      const newChars = [...word.chars];
      newChars[charIndex] = { char: expected, typed: key, status: isCorrect ? "correct" : "incorrect" };
      this.replaceWord(this.currentWordIndex, { ...word, chars: newChars });

      if (isCorrect) {
        this.lastKeyCorrect = true;
        this.totalTyped++;
        this.correctChars++;
        this.correctKeystrokes++;
        this.recordKeystroke(key, true, expected);
      } else {
        this.countMistake(key, expected);
      }
    } else {
      // The word is complete, so Space was expected here.
      const extraCount = word.chars.length - (this.originalText[this.currentWordIndex]?.length ?? 0);
      if (extraCount >= 5) return;
      this.countKey(" ", false);

      if (this.config.difficulty === "master") {
        this.countMistake(key, " ");
        this.fail("You chose to stop at the first wrong key.");
        return;
      }
      if (this.config.stopOnError === "letter") {
        this.countMistake(key, " ");
        return;
      }

      this.replaceWord(this.currentWordIndex, { ...word, chars: [...word.chars, { char: key, typed: key, status: "extra" }] });
      this.lastKeyCorrect = false;
      this.extraChars++;
      this.totalTyped++;
      this.recordKeystroke(key, false, " ");
    }

    this.currentCharIndex++;
  }

  private replaceWord(index: number, word: WordState): void {
    this.words = [...this.words];
    this.words[index] = word;
  }

  private handleSpace(): void {
    const word = this.words[this.currentWordIndex];
    if (!word) return;
    if (this.currentCharIndex === 0) {
      if (!this.config.strictSpace) return;
      const wanted = word.chars[0]!.char;
      this.countKey(wanted, false);
      this.countMistake(" ", wanted);
      if (this.config.difficulty === "master") this.fail("You chose to stop at the first wrong key.");
      return;
    }
    if (this.config.strictSpace && this.currentCharIndex < word.chars.length) {
      this.handleCharacter(" ");
      return;
    }

    const missed = word.chars.slice(this.currentCharIndex).length;
    const hasErrors = word.chars.some((c) => c.status === "incorrect" || c.status === "extra");
    if (this.config.stopOnError === "word" && hasErrors && !missed) {
      this.lastKeyCorrect = false;
      return;
    }
    const expected = missed ? word.chars[this.currentCharIndex]!.char : " ";
    this.countKey(expected, !missed);

    if (missed && this.config.difficulty === "master") {
      this.countMistake(" ", expected);
      this.fail("You chose to stop at the first wrong key.");
      return;
    }
    if (missed && this.config.stopOnError === "letter") {
      this.countMistake(" ", expected);
      return;
    }
    if (missed && this.config.stopOnError === "word") {
      this.countMistake(" ", expected);
      return;
    }
    if (this.config.difficulty === "expert" && (hasErrors || missed)) {
      if (missed) this.countMistake(" ", expected);
      this.fail("You chose to stop at the first word left with a mistake.");
      return;
    }

    this.replaceWord(this.currentWordIndex, { ...word, completed: true });
    if (missed) {
      // Leaving a word early is a mistake, not a free pass to the next one.
      this.missedChars += missed;
      this.countMistake(" ", expected);
    } else {
      this.lastKeyCorrect = true;
      this.totalTyped++;
      this.correctChars++;
      this.correctKeystrokes++;
      this.recordKeystroke(" ", true, " ");
    }
    const now = this.now(), typed = this.originalText[this.currentWordIndex]?.length ?? 0;
    this.burst = calculateWPM(typed + 1, now - (this.wordStart || this.startTime!));
    this.wordStart = now;
    this.currentWordIndex++;
    this.currentCharIndex = 0;
    if (this.config.minBurst > 0 && this.currentWordIndex > 1 && typed > 2 && this.burst < this.config.minBurst) {
      this.fail(`That word went under the ${this.config.minBurst} WPM you set for every word.`);
    }
  }

  /** Empties the current word from this letter on. */
  private clearFrom(target: number): void {
    const word = this.words[this.currentWordIndex];
    if (!word) return;
    const length = this.originalText[this.currentWordIndex]?.length ?? 0;
    this.correctChars -= word.chars.slice(target).filter((c) => c.status === "correct").length;
    this.replaceWord(this.currentWordIndex, {
      ...word,
      chars: word.chars.slice(0, Math.max(length, target)).map((c, index) => index < target ? c : { char: c.char, status: "pending" }),
    });
    this.currentCharIndex = target;
  }

  private handleBackspace(wholeWord: boolean): void {
    if (this.config.confidenceMode === "max") return;

    if (this.currentCharIndex === 0) {
      if (this.currentWordIndex === 0 || this.config.confidenceMode === "on" || !this.config.freedomMode) return;
      const previous = this.words[this.currentWordIndex - 1];
      if (!previous) return;
      this.currentWordIndex--;
      const missed = previous.chars.filter((c) => c.status === "pending").length;
      if (missed) this.missedChars -= missed;
      else this.correctChars--;
      this.replaceWord(this.currentWordIndex, { ...previous, completed: false });
      this.currentCharIndex = previous.chars.length - missed;
      this.backspaceCount++;
      this.correctedLast = true;
      if (!wholeWord) return;
    }

    if (!this.words[this.currentWordIndex] || this.currentCharIndex === 0) return;
    this.clearFrom(wholeWord ? 0 : this.currentCharIndex - 1);
    this.backspaceCount++;
    this.correctedLast = true;
  }

  private fail(reason: string): void {
    if (this.isFailed) return;
    this.isFailed = true;
    this.isFinished = true;
    this.failReason = reason;
    this.endTime = this.now();
    this.review();
  }

  private checkThresholds(): void {
    if (!this.isStarted || this.isFinished) return;
    const elapsed = this.getElapsedMs();

    if (elapsed < 3000) return;

    if (this.config.minSpeed > 0) {
      const wpm = calculateWPM(this.correctChars, elapsed);
      if (wpm < this.config.minSpeed && this.totalTyped > 10) {
        this.fail(`Your speed went under the ${this.config.minSpeed} WPM you set.`);
        return;
      }
    }

    if (this.config.minAccuracy > 0) {
      const acc = calculateAccuracy(this.correctKeystrokes, this.totalTyped);
      if (acc < this.config.minAccuracy && this.totalTyped > 10) {
        this.fail(`Your accuracy went under the ${this.config.minAccuracy}% you set.`);
      }
    }
  }

  private recordKeystroke(key: string, correct: boolean, expected: string): void {
    this.keystrokeLog.push({
      key,
      timestamp: this.now(),
      correct,
      expected,
      flowing: !this.correctedLast,
      wordIndex: this.currentWordIndex,
      charIndex: this.currentCharIndex,
    });
    this.correctedLast = false;
  }

  private sampleWPM(): void {
    if (this.startTime === null) return;
    const now = this.now();
    if (now - this.lastSampleTime >= 1000) {
      const elapsed = now - this.startTime;
      const wpm = calculateWPM(this.correctChars, elapsed);
      this.wpmSamples.push(wpm);
      this.cachedConsistency = calculateConsistency(this.wpmSamples);
      this.captureSample();
      this.lastSampleTime = now;
    }
  }

  private captureSample(): void {
    const elapsed = this.getElapsedMs();
    const sample: TypingSample = {
      seconds: elapsed / 1000,
      wpm: calculateWPM(this.correctChars, elapsed),
      rawWpm: calculateRawWPM(this.totalTyped, elapsed),
      accuracy: calculateAccuracy(this.correctKeystrokes, this.totalTyped),
      errors: this.incorrectChars + this.extraChars,
    };
    const last = this.timeline[this.timeline.length - 1];
    if (last && Math.abs(last.seconds-sample.seconds) < .05) this.timeline[this.timeline.length-1] = sample;
    else this.timeline.push(sample);
  }

  private checkCompletion(): void {
    // Check time-based completion
    if (this.duration > 0 && this.startTime !== null) {
      const elapsed = this.now() - this.startTime;
      if (elapsed >= this.duration * 1000) {
        this.finish();
        return;
      }
    }

    // Fallback if index somehow exceeds limit
    if (this.currentWordIndex >= this.words.length) {
      this.finish();
      return;
    }

    // A clean last word finishes the run without needing a final Space.
    const isLastWord = this.currentWordIndex === this.words.length - 1;
    const originalWord = this.originalText[this.currentWordIndex];
    const isLastChar =
      originalWord && this.currentCharIndex >= originalWord.length;

    if (isLastWord && isLastChar) {
      const word = this.words[this.currentWordIndex];
      const hasErrors = word?.chars.some(
        (c) => c.status === "incorrect" || c.status === "extra",
      );

      if (this.config.quickEnd || !hasErrors) {
        if (word) {
          this.words = [...this.words];
          this.words[this.currentWordIndex] = { ...word, completed: true };
        }
        this.finish();
      }
    }
  }

  private finish(): void {
    if (this.isFinished) return;
    this.isFinished = true;
    this.endTime = this.duration > 0 && this.startTime !== null ? Math.min(this.now(), this.startTime + this.duration * 1000) : this.now();

    const elapsed = this.getElapsedMs();
    const finalWpm = calculateWPM(this.correctChars, elapsed);
    this.wpmSamples.push(finalWpm);
    this.cachedConsistency = calculateConsistency(this.wpmSamples);
    this.captureSample();
    this.review();
  }

  private review(): void {
    this.analysis = { ...analyseKeystrokes(this.keystrokeLog), ...analyseWords(this.keystrokeLog, this.originalText) };
    let before = 0;
    const { difficulty, stopOnError, deleteOnError, confidenceMode, freedomMode, strictSpace, quickEnd } = this.config;
    this.replay = {
      // A few words past the end, so a timed run looks as it did.
      text: this.originalText.slice(0, this.currentWordIndex + 14).join(" "),
      keys: this.pressed.map((press) => press.key).join(""),
      gaps: this.pressed.map((press) => { const at = Math.round(press.at), gap = at - before; before = at; return gap; }),
      total: Math.round(this.getElapsedMs()),
      rules: { difficulty, stopOnError, deleteOnError, confidenceMode, freedomMode, strictSpace, quickEnd },
    };
  }

  private getElapsedMs(): number {
    if (this.startTime === null) return 0;
    const end = this.endTime ?? this.now();
    return end - this.startTime;
  }

  private notify(): void {
    if (!this.listeners.size) return;
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
