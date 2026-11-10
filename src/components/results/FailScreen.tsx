import { Activity, Ban, RotateCcw, Target } from "lucide-react";
import type { EngineState } from "../../core/TypingEngine";
import { useEffect, useRef } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { typingSessionData } from '../../lib/sessionData';
import { useSettings } from '../../core/settingsStore';

interface FailScreenProps {
  state: EngineState;
  onRestart: () => void;
  modeLabel: string;
  kind?: 'test' | 'practice';
  managed?: boolean;
  configuration?: Record<string, unknown>;
}

export function FailScreen({ state, onRestart, modeLabel, kind = 'test', configuration, managed = false }: FailScreenProps) {
  const { settings } = useSettings();
  const { user, saveSession, syncAttempt } = useAccount();
  const id = useRef(crypto.randomUUID());
  const saved = useRef(false);
  useEffect(() => {
    if (!managed && user && !saved.current) {
      saved.current = saveSession({ id: id.current, kind, mode: modeLabel, occurred_at: new Date().toISOString(), data: { ...typingSessionData(state), settings, configuration } });
    }
  }, [user, saveSession, state, modeLabel, kind, settings, configuration, syncAttempt, managed]);
  return (
    <div className="animate-fade-in-up w-full max-w-2xl mx-auto flex flex-col items-center">
      {/* ─── TERMINATION CARD ─────────────────────────────────────────── */}
      <div className="relative bg-(--th-surface) border border-(--th-divider) p-8 md:p-10 rounded-3xl shadow-(--th-shadow-elevated) flex flex-col items-center w-full overflow-hidden">
        {/* Subtle Top Red Bar indicating failure */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-(--th-incorrect) opacity-80" />

        {/* Icon Container */}
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 bg-(--th-incorrect)/10 border border-(--th-incorrect)/20 shadow-[0_0_15px_rgba(var(--th-incorrect-rgb),0.15)] text-(--th-incorrect)">
          <Ban size={32} strokeWidth={2.5} />
        </div>

        {/* Header & Reason */}
        <h2 className="text-2xl font-black tracking-[0.15em] text-(--th-text-primary) uppercase text-center leading-none">
          Test Terminated
        </h2>

        <div className="mt-4 mb-8">
          <span className="inline-flex items-center px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest bg-(--th-incorrect)/10 text-(--th-incorrect) border border-(--th-incorrect)/20">
            {state.failReason || "Minimum constraints not met"}
          </span>
        </div>

        {/* Mini Stats snapshot at time of failure */}
        <div className="w-full grid grid-cols-2 gap-4 mb-8">
          <div className="bg-(--th-background) border border-(--th-divider) rounded-2xl p-5 flex flex-col items-center justify-center shadow-inner">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--th-text-muted) mb-2 flex items-center">
              <Activity size={12} className="mr-1.5" /> WPM at failure
            </div>
            <span className="text-4xl font-black tabular-nums tracking-tighter text-(--th-text-primary) leading-none">
              {state.wpm}
            </span>
          </div>

          <div className="bg-(--th-background) border border-(--th-divider) rounded-2xl p-5 flex flex-col items-center justify-center shadow-inner">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-(--th-text-muted) mb-2 flex items-center">
              <Target size={12} className="mr-1.5" /> ACC at failure
            </div>
            <span className="text-4xl font-black tabular-nums tracking-tighter text-(--th-text-primary) leading-none">
              {state.accuracy}%
            </span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onRestart}
          className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-200 hover:scale-105 active:scale-95 bg-(--th-text-primary) text-(--th-background) shadow-lg"
          autoFocus
        >
          <RotateCcw size={16} />
          Try Again
        </button>

        {/* Helper text */}
        <p className="text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted) mt-6 opacity-60">
          Press{" "}
          <kbd className="px-1.5 py-0.5 rounded border border-(--th-divider) bg-(--th-background)">
            Tab
          </kbd>{" "}
          to restart instantly
        </p>
      </div>
    </div>
  );
}
