import { useCallback, useEffect, useRef, useState } from "react";
import type { EngineConfig, EngineState } from "../core/TypingEngine";
import { TypingEngine } from "../core/TypingEngine";
import type { TextType } from "../utils/wordGenerator";
import { generateByType } from "../utils/wordGenerator";

export type TestMode = "time" | "words";

interface UseTypingEngineReturn {
  state: EngineState;
  processKey: (event: KeyboardEvent) => void;
  restart: (options?: {
    duration?: number;
    wordCount?: number;
    textType?: TextType;
    testMode?: TestMode;
  }) => void;
  engine: TypingEngine;
}

export function useTypingEngine(
  initialDuration = 30,
  initialWordCount = 50,
  initialTextType: TextType = "words",
  initialTestMode: TestMode = "time",
  engineConfig?: Partial<EngineConfig>,
  wordPool?: readonly string[],
): UseTypingEngineReturn {
  const engineRef = useRef<TypingEngine | null>(null);
  const textTypeRef = useRef<TextType>(initialTextType);
  const poolRef = useRef(wordPool);
  poolRef.current = wordPool;

  if (engineRef.current === null) {
    const dur = initialTestMode === "time" ? initialDuration : 0;
    const wc = initialTestMode === "words" ? initialWordCount : 200;
    const engine = new TypingEngine(dur, wc, engineConfig);

    // 🛡️ THE FIX: Generate enough words based on duration for continuous practice
    const generateCount = initialTestMode === "time" ? 240 : wc;
    const words = generateByType(initialTextType, generateCount, wordPool);

    engine.loadText(words.join(" "));
    engine.setTextSource(() => generateByType(textTypeRef.current, 200, poolRef.current).join(' '));
    engineRef.current = engine;
  }
  const [state, setState] = useState<EngineState>(() => engineRef.current!.getState());

  // Sync engine config when settings change
  useEffect(() => {
    if (engineRef.current && engineConfig) {
      engineRef.current.setConfig(engineConfig);
    }
  }, [engineConfig]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const unsubscribe = engine.subscribe(setState);

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!state.isStarted || state.isFinished) return;
    const interval = window.setInterval(() => engineRef.current?.tick(), 200);
    return () => window.clearInterval(interval);
  }, [state.isStarted, state.isFinished]);

  const processKey = useCallback((event: KeyboardEvent) => {
    engineRef.current?.processKey(event);
  }, []);

  const restart = useCallback(
    (options?: {
      duration?: number;
      wordCount?: number;
      textType?: TextType;
      testMode?: TestMode;
    }) => {
      const engine = engineRef.current!;
      const mode = options?.testMode ?? "time";
      const tt = options?.textType ?? textTypeRef.current;
      textTypeRef.current = tt;

      if (mode === "time") {
        const dur = options?.duration ?? engine.getDuration();
        engine.setDuration(dur);
        engine.setWordCount(200);
        const words = generateByType(tt, 240, wordPool);
        engine.loadText(words.join(" "));
      } else {
        const wc = options?.wordCount ?? engine.getWordCount();
        engine.setDuration(0);
        engine.setWordCount(wc);
        const words = generateByType(tt, wc, wordPool); // Strict count for words mode
        engine.loadText(words.join(" "));
      }
    },
    [wordPool],
  );

  return {
    state,
    processKey,
    restart,
    engine: engineRef.current!,
  };
}
