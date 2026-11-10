import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../../core/settingsStore";
import { useTimer } from "../../hooks/useTimer";
import { useTypingEngine } from "../../hooks/useTypingEngine";
import type { TextType } from "../../utils/wordGenerator";
import { ResultScreen } from "../results/ResultScreen";
import { FailScreen } from "../results/FailScreen";
import { LiveStats } from "../stats/LiveStats";
import { TypingDisplay } from "../typing/TypingDisplay";

import { PracticeControls, SessionContext } from '../settings/SessionControls';

export function TypingPractice({ pool, vocabulary }: { pool: readonly string[]; vocabulary: string }) {
  const { settings } = useSettings();

  const [textType, setTextType] = useState<TextType>(() => {
    return (localStorage.getItem("th-practice-textType") as TextType) || "words";
  });
  const [duration, setDuration] = useState<number>(() => {
    const stored = localStorage.getItem("th-practice-duration");
    return stored ? parseInt(stored, 10) : 60;
  });

  useEffect(() => {
    localStorage.setItem("th-practice-textType", textType);
    localStorage.setItem("th-practice-duration", duration.toString());
  }, [textType, duration]);

  const durationRef = useRef(duration);
  const textTypeRef = useRef(textType);
  durationRef.current = duration;
  textTypeRef.current = textType;

  // Always use time mode for Practice
  const { state, processKey, restart } = useTypingEngine(
    duration,
    0, // not used
    textType,
    "time",
    {
      difficulty: settings.difficulty,
      stopOnError: settings.stopOnError,
      confidenceMode: settings.confidenceMode,
      freedomMode: settings.freedomMode,
      blindMode: settings.blindMode,
      quickEnd: settings.quickEnd,
      minSpeed: settings.minSpeed,
      minAccuracy: settings.minAccuracy,
    },
    pool,
  );

  const handleTimerFinish = useCallback(() => {}, []);

  const { timeLeft, startTimer, resetTimer } = useTimer(
    duration,
    handleTimerFinish
  );

  useEffect(() => {
    if (state.isStarted && !state.isFinished && !state.isFailed) {
      startTimer();
    }
  }, [state.isStarted, state.isFinished, state.isFailed, startTimer]);

  const doRestart = useCallback(
    (overrides?: { textType?: TextType; duration?: number }) => {
      const targetType = overrides?.textType ?? textTypeRef.current;
      const targetDur = overrides?.duration ?? durationRef.current;
      
      restart({
        duration: targetDur,
        wordCount: 0,
        textType: targetType,
        testMode: "time",
      });
      resetTimer(targetDur);
    },
    [restart, resetTimer]
  );

  const handleTextTypeChange = (type: TextType) => {
    setTextType(type);
    doRestart({ textType: type });
  };

  const handleDurationChange = (dur: number) => {
    setDuration(dur);
    doRestart({ duration: dur });
  };
  const configuration = { ...settings, vocabulary, testMode: 'time', duration, textType, wordCount: null };
  const recordedId = useAttemptRecorder(state, 'practice', `${vocabulary} · ${duration / 60}m Practice · ${textType}`, { configuration, settings });

  return (
    <div className="practice-session w-full mt-0 flex flex-col gap-8">
        
      {/* ─── HUD AREA ──────────────── */}
      {!state.isFinished && !state.isFailed && (
        <div className="typing-hud w-full min-h-40 relative" data-started={state.isStarted}>
          
          {/* Settings for Practice */}
            <div className="typing-controls py-4" aria-hidden={state.isStarted}>
              <PracticeControls duration={duration} textType={textType} disabled={state.isStarted} onDurationChange={handleDurationChange} onTextTypeChange={handleTextTypeChange}/>
            </div>

          {/* Live Stats */}
          <LiveStats
            state={state}
            timeLeft={timeLeft}
            testMode="time"
            totalWords={0}
          />
        </div>
      )}


      {!state.isFinished && !state.isFailed && <SessionContext vocabulary={vocabulary} format={duration/60+' min practice'} textType={textType} practice/>}
      <div className="w-full mt-0 flex flex-col gap-8">
          {state.isFailed ? (
            <FailScreen managed state={state} configuration={configuration} kind="practice" modeLabel={`${vocabulary} · ${duration / 60}m Practice · ${textType}`} onRestart={() => doRestart()} />
          ) : state.isFinished ? (
            <ResultScreen managed sessionId={recordedId}
              state={state}
              kind="practice"
              configuration={configuration}
              modeLabel={`${vocabulary} · ${duration >= 60 ? duration/60 + 'm' : duration + 's'} Practice · ${textType}`}
              onRestart={() => doRestart()}
            />
          ) : (
            <div className="w-full flex flex-col gap-8">
              <TypingDisplay
                state={state}
                processKey={processKey}
                onQuickRestart={() => doRestart()}
                settings={settings}
              />

              <div className="flex justify-center h-6">
                {state.isStarted ? (
                  <button
                    onClick={() => doRestart()}
                    className="flex items-center gap-2 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted) hover:text-(--th-text-primary) hover:bg-(--th-surface) transition-all"
                  >
                    <RotateCcw size={12} /> Restart (Esc / Tab)
                  </button>
                ) : (
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-(--th-text-muted) animate-pulse-soft">
                    Press any key to begin practice
                  </p>
                )}
              </div>
            </div>
          )}
      </div>
    </div>
  );
}

