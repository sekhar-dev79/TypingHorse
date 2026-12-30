import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ReplayPlayer } from '../core/replay';
import { TypingEngine, type EngineConfig, type EngineState } from '../core/TypingEngine';

export type TestMode = 'time' | 'words';
export interface RunOptions {
  testMode: TestMode;
  duration: number;
  wordCount: number;
  generate: (count: number) => string[];
  config: Partial<EngineConfig>;
  /** A new value means the text no longer fits the choices, so a fresh run is loaded. */
  resetKey: string;
}

/** Owns one typing engine: loads text, keeps time, and starts again when the choices change. */
export function useTypingRun(options: RunOptions) {
  const latest = useRef(options); latest.current = options;
  const load = useRef((engine: TypingEngine) => {
    const { testMode, duration, wordCount, generate } = latest.current;
    const count = testMode === 'time' ? 240 : wordCount;
    engine.setDuration(testMode === 'time' ? duration : 0);
    engine.setWordCount(count);
    engine.setTextSource(() => latest.current.generate(200).join(' '));
    engine.loadText(generate(count).join(' '));
  });
  const [engine] = useState(() => { const created = new TypingEngine(0, 0, options.config); load.current(created); return created; });
  const [state, setState] = useState<EngineState>(() => engine.getState());
  /** The run before, when the same text is typed again. */
  const [ghost, setGhost] = useState<ReplayPlayer | null>(null);
  useEffect(() => { setState(engine.getState()); return engine.subscribe(setState); }, [engine]);
  useEffect(() => engine.setConfig(options.config), [engine, options.config]);
  const loaded = useRef(options.resetKey);
  useLayoutEffect(() => {
    if (loaded.current === options.resetKey) return;
    loaded.current = options.resetKey;
    setGhost(null); load.current(engine); setState(engine.getState());
  }, [engine, options.resetKey]);
  useEffect(() => {
    if (!state.isStarted || state.isFinished) return;
    const timer = window.setInterval(() => engine.tick(), 200);
    return () => window.clearInterval(timer);
  }, [engine, state.isStarted, state.isFinished]);
  const processKey = useCallback((event: KeyboardEvent) => engine.processKey(event), [engine]);
  const restart = useCallback(() => { setGhost(null); load.current(engine); }, [engine]);
  const repeat = useCallback(() => {
    const before = engine.getState();
    if (before.isFinished) setGhost(!before.isFailed && before.replay ? new ReplayPlayer(before.replay) : null);
    engine.reset();
  }, [engine]);
  return { state, processKey, restart, repeat, ghost };
}
