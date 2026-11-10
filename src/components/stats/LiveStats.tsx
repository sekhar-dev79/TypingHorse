import { useSettings } from '../../core/settingsStore';
import type { EngineState } from '../../core/TypingEngine';
import type { TestMode } from '../../hooks/useTypingEngine';

interface LiveStatsProps {
  state: EngineState;
  timeLeft: number;
  testMode: TestMode;
  totalWords: number;
}

export function LiveStats({ state, timeLeft, testMode, totalWords }: LiveStatsProps) {
  const { settings } = useSettings();
  if (settings.liveStatsStyle === "hidden") return null;
  if (state.isFinished || state.isFailed) return null;

  const isActive = state.isStarted;

  return (
    <div style={{opacity:settings.liveStatsOpacity}} data-stats={settings.liveStatsStyle} className={`live-stats flex items-center justify-center gap-4 sm:gap-12 w-full transition-all duration-700 ${isActive ? 'opacity-100 scale-100' : 'opacity-75 scale-100'}`}>
      <StatBlock value={state.wpm} label="WPM" active={isActive} accent />
      <StatSeparator />
      <StatBlock value={`${state.accuracy}%`} label="ACC" active={isActive} />
      <StatSeparator />
      {testMode === 'time' ? (
        <StatBlock value={timeLeft} label="SEC" active={isActive} accent />
      ) : (
        <StatBlock value={`${state.currentWordIndex}/${totalWords}`} label="WORD" active={isActive} accent />
      )}
    </div>
  );
}

// ─── Internal UI Components ───────────────────────────────────────────────

function StatSeparator() {
  return <div className="h-12 w-px bg-(--th-divider) opacity-20" />;
}

function StatBlock({
  value,
  label,
  active,
  accent = false,
}: {
  value: number | string;
  label: string;
  active: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col items-center text-center select-none min-w-16">
      <span
        className={`text-3xl sm:text-4xl font-black tabular-nums tracking-tighter leading-none transition-all duration-700 ${
          active 
            ? (accent ? 'text-(--th-accent) scale-110' : 'text-(--th-text-primary)') 
            : 'text-(--th-text-muted) scale-100'
        }`}
      >
        {value}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-(--th-text-muted) mt-4">
        {label}
      </span>
    </div>
  );
}