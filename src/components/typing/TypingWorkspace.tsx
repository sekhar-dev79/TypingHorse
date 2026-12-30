import { ChevronDown, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSettings } from '../../core/settingsStore';
import type { EngineConfig, EngineState } from '../../core/TypingEngine';
import { useAccount } from '../../hooks/useAccount';
import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { useTypingRun, type TestMode } from '../../hooks/useTypingRun';
import { gaitFor, gaits } from '../../lib/gaits';
import { runsFor, type RecordedRun } from '../../lib/records';
import type { DrillFocus } from '../../lib/focus';
import { GaitTrack, Horse } from '../brand/Horse';
import { KeyGuide } from '../keyboard/Keyboard';
import { TypingDisplay } from './TypingDisplay';

const ResultScreen = lazy(() => import('../results/ResultScreen').then(module => ({ default: module.ResultScreen })));
const FailScreen = lazy(() => import('../results/FailScreen').then(module => ({ default: module.FailScreen })));

export interface RunPlan {
  testMode: TestMode; duration: number; wordCount: number;
  textType: string; vocabulary: string;
  /** How this run is described in results and history. */
  modeLabel: string;
  generate: (count: number) => string[];
  resetKey: string;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** True while keys are arriving, so the horse stands still when the typist does. */
function useMoving(state: EngineState) {
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!state.isStarted || state.isFinished) { setMoving(false); return; }
    setMoving(true);
    const timer = setTimeout(() => setMoving(false), 1100);
    return () => clearTimeout(timer);
  }, [state.totalTyped, state.isStarted, state.isFinished]);
  return moving;
}

/**
 * The typing screen shared by tests and practice: a sheet with the text, and a side panel
 * that holds the choices before a run and the numbers during one.
 */
export function TypingWorkspace({ kind, heading, plan, setup, summary, tip, keyGuide = false, onPractise }: { kind: 'test' | 'practice'; heading: ReactNode; plan: RunPlan; setup: ReactNode; summary: string; tip?: ReactNode; keyGuide?: boolean; onPractise: (focus: DrillFocus) => void }) {
  const { settings } = useSettings();
  const { progress } = useAccount();
  const [setupOpen, setSetupOpen] = useState(false);
  const config: Partial<EngineConfig> = useMemo(() => ({
    difficulty: settings.difficulty, stopOnError: settings.stopOnError, confidenceMode: settings.confidenceMode, quickEnd: settings.quickEnd,
    freedomMode: settings.freedomMode, blindMode: settings.blindMode, minSpeed: settings.minSpeed, minAccuracy: settings.minAccuracy,
  }), [settings.difficulty, settings.stopOnError, settings.confidenceMode, settings.quickEnd, settings.freedomMode, settings.blindMode, settings.minSpeed, settings.minAccuracy]);
  const { state, processKey, restart, repeat } = useTypingRun({ ...plan, config });
  const configuration = useMemo(() => ({ ...config, vocabulary: plan.vocabulary, testMode: plan.testMode, duration: plan.testMode === 'time' ? plan.duration : null, wordCount: plan.testMode === 'words' ? plan.wordCount : null, textType: plan.textType }), [config, plan.vocabulary, plan.testMode, plan.duration, plan.wordCount, plan.textType]);
  const recordedId = useAttemptRecorder(state, kind, plan.modeLabel, { configuration, settings });
  const moving = useMoving(state);
  const running = state.isStarted && !state.isFinished;
  const runs = useMemo(() => runsFor(progress.sessions, kind, plan.modeLabel, configuration), [progress.sessions, kind, plan.modeLabel, configuration]);
  const best = settings.pace === 'best' && runs.length ? Math.max(...runs.map(run => run.wpm)) : null;

  useEffect(() => {
    document.documentElement.dataset.typing = String(running);
    if (running) setSetupOpen(false);
    return () => { delete document.documentElement.dataset.typing; };
  }, [running]);
  const again = useCallback(() => restart(), [restart]);
  const timed = plan.testMode === 'time', letters = useLetterCount(state, timed);

  if (state.isFinished) return <Suspense fallback={null}>{state.isFailed
    ? <FailScreen state={state} modeLabel={plan.modeLabel} onRestart={again}/>
    : <ResultScreen state={state} kind={kind} sessionId={recordedId} modeLabel={plan.modeLabel} summary={summary} configuration={configuration} onRestart={again} onRepeat={repeat} onPractise={onPractise}/>}</Suspense>;

  const seconds = state.elapsedMs / 1000;
  const total = timed ? 0 : state.words.length;
  const paceWpm = settings.pace === 'target' ? settings.paceTarget : best;
  // With a pacer, the track is as long as the pacer can type. Without one it shows how much of the run is done.
  const distance = timed ? (paceWpm ?? 0) * 5 * plan.duration / 60 : letters.total;
  const done = timed ? seconds / plan.duration : letters.typed / Math.max(1, letters.total);
  const progressShare = timed && paceWpm ? state.correctChars / Math.max(1, distance) : done;
  const pace = paceWpm && running ? { progress: timed ? seconds / plan.duration : seconds * paceWpm * 5 / 60 / Math.max(1, distance), label: `${paceWpm}` } : null;
  const settled = running && seconds > 2, gait = gaitFor(settled ? state.wpm : 0);
  const next = state.words[state.currentWordIndex]?.chars[state.currentCharIndex]?.char ?? ' ';

  return <section className="run">
    <div className="run-heading">{heading}</div>
    <div className="run-layout" data-running={running}>
      <div className="run-sheet">
        {settings.showTrack && <GaitTrack progress={progressShare} gait={gait.id} moving={moving} pace={pace} letter={next.trim() ? next : undefined} label={`${Math.round(done * 100)}% of this run done`}/>}
        <TypingDisplay state={state} processKey={processKey} onQuickRestart={again} settings={settings}/>
        <div className="run-foot">
          {running ? <button type="button" className="text-button" onClick={again}><RotateCcw size={17}/> Start again <kbd className="key">Esc</kbd></button> : <p>{tip ?? 'Start typing when you are ready. The clock waits for your first key.'}</p>}
        </div>
        {keyGuide && <div className="run-guide"><KeyGuide next={next}/></div>}
      </div>
      {!keyGuide && !running && <SetupRecord runs={runs}/>}
      <aside className="run-side" aria-label={running ? 'Live results' : 'Choices for this run'}>
        {running && settings.liveStatsStyle !== 'hidden' ? <dl className="live-stats" data-stats={settings.liveStatsStyle}>
          <div className="live-main"><dt>Speed</dt><dd>{settled ? state.wpm : '–'}<small> WPM</small></dd><span className="live-gait">{settled ? gait.label : 'Settling in'}</span></div>
          <div><dt>Accuracy</dt><dd>{Math.round(state.accuracy)}<small>%</small></dd></div>
          <div><dt>{timed ? 'Time left' : 'Words'}</dt><dd>{timed ? clock(Math.max(0, Math.ceil(plan.duration - seconds))) : <>{state.currentWordIndex}<small> / {total}</small></>}</dd></div>
        </dl> : running ? <p className="live-hidden">{timed ? clock(Math.max(0, Math.ceil(plan.duration - seconds))) : `${state.currentWordIndex} / ${total}`}</p> : <>
          <button type="button" className="run-summary" aria-expanded={setupOpen} onClick={() => setSetupOpen(open => !open)}><span>{summary}</span><strong>{setupOpen ? 'Done' : 'Change'} <ChevronDown size={18}/></strong></button>
          <div className="run-setup" data-open={setupOpen}>{setup}</div>
        </>}
      </aside>
    </div>
  </section>;
}

/** What happened the last times with these exact choices, or what the gaits mean before there is a record. */
function SetupRecord({ runs }: { runs: RecordedRun[] }) {
  if (!runs.length) return <section className="run-record"><h2>How speed is measured here</h2><ol className="gait-key">{gaits.map((gait, index) => <li key={gait.id}><Horse gait={gait.id}/><strong>{gait.label}</strong><span>{index === gaits.length - 1 ? `${gait.from} WPM and up` : `${gait.from} to ${gaits[index + 1]!.from - 1} WPM`}</span></li>)}</ol></section>;
  const recent = runs.slice(-10), top = Math.max(...runs.map(run => run.wpm)), average = Math.round(recent.reduce((sum, run) => sum + run.wpm, 0) / recent.length);
  return <section className="run-record"><h2>Your runs with this setup</h2>
    <dl><div><dt>Best</dt><dd>{top}</dd></div><div><dt>{recent.length === 1 ? 'Last run' : `Last ${recent.length}`}</dt><dd>{average}</dd></div></dl>
    <ol className="run-bars" aria-label="Recent speeds in WPM, oldest first">{recent.map(run => <li key={run.id} data-best={run.wpm === top}><i style={{ height: `${Math.max(6, run.wpm / Math.max(1, top) * 72)}px` }}/><span>{run.wpm}</span></li>)}</ol>
  </section>;
}

/** Letters typed and in total, counting one Space after each word. */
function useLetterCount(state: EngineState, timed: boolean) {
  const { words, revision, currentWordIndex, currentCharIndex } = state;
  const starts = useMemo(() => {
    if (timed) return [];
    let sum = 0;
    return words.map(word => { const start = sum; sum += word.chars.length + 1; return start; });
    // Word lengths only change with extra letters, which do not move the finish line.
  }, [revision, timed]);
  const last = words.length - 1;
  return timed ? { typed: 0, total: 1 } : { typed: (starts[currentWordIndex] ?? starts[last] ?? 0) + currentCharIndex, total: Math.max(1, (starts[last] ?? 0) + (words[last]?.chars.length ?? 0)) };
}
