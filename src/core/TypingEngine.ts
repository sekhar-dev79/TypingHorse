import {
  calculateAccuracy,
  calculateRawWPM,
  calculateWPM,
} from "../utils/calculations";
import { calculateConsistency } from "../utils/consistency";
import type { ConfidenceMode, Difficulty, StopOnError } from "./settingsStore";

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
  readonly keyStats: { key: string; attempts: number; errors: number }[];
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
}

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
}

type Listener = (state: EngineState) => void;

const defaultConfig: EngineConfig = {
  difficulty: "normal",
  stopOnError: "off",
  confidenceMode: "off",
  quickEnd: false,
  freedomMode: false,
  blindMode: false,
  minSpeed: 0,
  minAccuracy: 0,
};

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

  private correctChars = 0;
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
  private keyStats = new Map<string, { attempts: number; errors: number }>();
  private textSource: (() => string) | null = null;

  private listeners: Set<Listener> = new Set();
  private originalText: string[] = [];

  private duration: number;
  private wordCount: number;
  private config: EngineConfig;

  constructor(duration = 30, wordCount = 50, config?: Partial<EngineConfig>) {
    this.duration = duration;
    this.wordCount = wordCount;
    this.config = { ...defaultConfig, ...config };
  }

  // ─── Public API ─────────────────────────────────────────────────────────

  private revision = 0;
  loadText(text: string): void {
    this.originalText = text.split(" ");
    this.reset();
  }

  setTextSource(source: () => string): void { this.textSource = source; }

  start(): void {
    if (this.isStarted || this.isFinished) return;
    this.isStarted = true;
    this.startTime = performance.now();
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
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || (key.length !== 1 && key !== "Backspace")) return;
    if (!this.isStarted && key === "Backspace") return;

    if (!this.isStarted) {
      this.start();
    }

    if (key === "Backspace") {
      this.handleBackspace(event);
    } else if (key === " ") {
      this.handleSpace();
    } else if (
      key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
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
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.missedChars = 0;
    this.backspaceCount = 0;
    this.totalTyped = 0;
    this.lastKeyCorrect = true;
    this.keystrokeLog = [];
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
      keyStats: [...this.keyStats].map(([key, value]) => ({ key, ...value })),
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
      accuracy: calculateAccuracy(this.correctChars, this.totalTyped),
      consistency: this.cachedConsistency,
      elapsedMs: elapsed,
      lastKeyCorrect: this.lastKeyCorrect,
      wpmSamples: [...this.wpmSamples],
    };
  }

  getKeystrokeLog(): readonly KeystrokeRecord[] {
    return this.keystrokeLog;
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

  private handleCharacter(key: string): void {
    const word = this.words[this.currentWordIndex];
    if (!word) return;

    const charIndex = this.currentCharIndex;
    const expectedChar = word.chars[charIndex];
    if (expectedChar) {
      const prior = this.keyStats.get(expectedChar.char) ?? { attempts: 0, errors: 0 };
      this.keyStats.set(expectedChar.char, { attempts: prior.attempts + 1, errors: prior.errors + (key === expectedChar.char ? 0 : 1) });
    }

    if (expectedChar) {
      const isCorrect = key === expectedChar.char;
      this.lastKeyCorrect = isCorrect;

      if (this.config.difficulty === "master" && !isCorrect) {
        this.fail("Incorrect key pressed (Master difficulty)");
        return;
      }

      if (this.config.stopOnError === "letter" && !isCorrect) {
        this.recordKeystroke(key, false);
        this.totalTyped++;
        this.incorrectChars++;
        return;
      }

      const newChars = [...word.chars];
      newChars[charIndex] = {
        char: expectedChar.char,
        typed: key,
        status: isCorrect ? "correct" : "incorrect",
      };

      this.words = [...this.words];
      this.words[this.currentWordIndex] = { ...word, chars: newChars };

      if (isCorrect) {
        this.correctChars++;
      } else {
        this.incorrectChars++;
      }

      this.recordKeystroke(key, isCorrect);
    } else {
      const extraCount =
        word.chars.length -
        (this.originalText[this.currentWordIndex]?.length ?? 0);
      if (extraCount >= 5) return;

      this.lastKeyCorrect = false;

      if (this.config.difficulty === "master") {
        this.fail("Extra key pressed (Master difficulty)");
        return;
      }

      const newChars = [
        ...word.chars,
        { char: key, typed: key, status: "extra" as const },
      ];
      this.words = [...this.words];
      this.words[this.currentWordIndex] = { ...word, chars: newChars };
      this.extraChars++;
      this.recordKeystroke(key, false);
    }

    this.totalTyped++;
    this.currentCharIndex++;
  }

  private handleSpace(): void {
    const word = this.words[this.currentWordIndex];
    if (!word) return;

    if (this.currentCharIndex === 0) return;

    if (this.config.stopOnError === "word") {
      const hasErrors = word.chars.some(
        (c) => c.status === "incorrect" || c.status === "extra",
      );
      const hasMissed =
        this.currentCharIndex <
        (this.originalText[this.currentWordIndex]?.length ?? 0);
      if (hasErrors || hasMissed) {
        return;
      }
    }

    if (this.config.difficulty === "expert") {
      const hasErrors = word.chars.some(
        (c) => c.status === "incorrect" || c.status === "extra",
      );
      const originalWord = this.originalText[this.currentWordIndex];
      const hasMissed =
        originalWord && this.currentCharIndex < originalWord.length;
      if (hasErrors || hasMissed) {
        this.fail("Incorrect word submitted (Expert difficulty)");
        return;
      }
    }

    const originalWord = this.originalText[this.currentWordIndex];
    if (originalWord) {
      for (let i = this.currentCharIndex; i < originalWord.length; i++) {
        this.missedChars++;
      }
    }

    this.words = [...this.words];
    this.words[this.currentWordIndex] = { ...word, completed: true };

    this.totalTyped++;
    this.correctChars++;
    this.lastKeyCorrect = true;

    this.currentWordIndex++;
    this.currentCharIndex = 0;

    this.recordKeystroke(" ", true);
  }

  private handleBackspace(event: KeyboardEvent): void {
    if (this.config.confidenceMode === "max") {
      return;
    }

    this.backspaceCount++;

    const word = this.words[this.currentWordIndex];

    if (this.currentCharIndex === 0 && this.currentWordIndex > 0) {
      if (this.config.confidenceMode === "on") {
        return;
      }
      if (!this.config.freedomMode) {
        return;
      }

      this.currentWordIndex--;
      const prevWord = this.words[this.currentWordIndex];
      if (prevWord) {
        this.words = [...this.words];
        this.words[this.currentWordIndex] = { ...prevWord, completed: false };
        this.currentCharIndex = prevWord.chars.length;
      }
      return;
    }

    if (!word) return;

    if (event.ctrlKey) {
      const originalWord = this.originalText[this.currentWordIndex];
      if (originalWord) {
        const newChars = originalWord.split("").map((char) => ({
          char,
          status: "pending" as const,
        }));
        this.words = [...this.words];
        this.words[this.currentWordIndex] = { ...word, chars: newChars };
        this.currentCharIndex = 0;
      }
    } else if (this.currentCharIndex > 0) {
      this.currentCharIndex--;
      const char = word.chars[this.currentCharIndex];

      if (char?.status === "extra") {
        const newChars = word.chars.slice(0, -1);
        this.words = [...this.words];
        this.words[this.currentWordIndex] = { ...word, chars: newChars };
      } else if (char) {
        const newChars = [...word.chars];
        newChars[this.currentCharIndex] = {
          char: char.char,
          status: "pending",
        };
        this.words = [...this.words];
        this.words[this.currentWordIndex] = { ...word, chars: newChars };
      }
    }
  }

  private fail(reason: string): void {
    if (this.isFailed) return;
    this.isFailed = true;
    this.isFinished = true;
    this.failReason = reason;
    this.endTime = performance.now();
  }

  private checkThresholds(): void {
    if (!this.isStarted || this.isFinished) return;
    const elapsed = this.getElapsedMs();

    if (elapsed < 3000) return;

    if (this.config.minSpeed > 0) {
      const wpm = calculateWPM(this.correctChars, elapsed);
      if (wpm < this.config.minSpeed && this.totalTyped > 10) {
        this.fail(`Speed below ${this.config.minSpeed} WPM`);
        return;
      }
    }

    if (this.config.minAccuracy > 0) {
      const acc = calculateAccuracy(this.correctChars, this.totalTyped);
      if (acc < this.config.minAccuracy && this.totalTyped > 10) {
        this.fail(`Accuracy below ${this.config.minAccuracy}%`);
      }
    }
  }

  private recordKeystroke(key: string, correct: boolean): void {
    this.keystrokeLog.push({
      key,
      timestamp: performance.now(),
      correct,
      wordIndex: this.currentWordIndex,
      charIndex: this.currentCharIndex,
    });
  }

  private sampleWPM(): void {
    if (!this.startTime) return;
    const now = performance.now();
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
      accuracy: calculateAccuracy(this.correctChars, this.totalTyped),
      errors: this.incorrectChars + this.extraChars,
    };
    const last = this.timeline[this.timeline.length - 1];
    if (last && Math.abs(last.seconds-sample.seconds) < .05) this.timeline[this.timeline.length-1] = sample;
    else this.timeline.push(sample);
  }

  private checkCompletion(): void {
    // Check time-based completion
    if (this.duration > 0 && this.startTime) {
      const elapsed = performance.now() - this.startTime;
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

    // 🚀 THE FIX: Intelligent Auto-Finish
    const isLastWord = this.currentWordIndex === this.words.length - 1;
    const originalWord = this.originalText[this.currentWordIndex];
    const isLastChar =
      originalWord && this.currentCharIndex >= originalWord.length;

    if (isLastWord && isLastChar) {
      const word = this.words[this.currentWordIndex];
      const hasErrors = word?.chars.some(
        (c) => c.status === "incorrect" || c.status === "extra",
      );

      // Finish instantly if user enabled 'Quick End' OR if the word is typed perfectly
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
    this.endTime = this.duration > 0 && this.startTime !== null ? Math.min(performance.now(), this.startTime + this.duration * 1000) : performance.now();

    const elapsed = this.getElapsedMs();
    const finalWpm = calculateWPM(this.correctChars, elapsed);
    this.wpmSamples.push(finalWpm);
    this.cachedConsistency = calculateConsistency(this.wpmSamples);
    this.captureSample();
  }

  private getElapsedMs(): number {
    if (!this.startTime) return 0;
    const end = this.endTime ?? performance.now();
    return end - this.startTime;
  }

  private notify(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
