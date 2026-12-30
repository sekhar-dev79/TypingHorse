import { ChevronDown, PanelRightClose, PanelRightOpen, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { speedIn, unitLabel, useSettings, type Settings } from '../../core/settingsStore';
import { playWarning } from '../../core/SoundEngine';
import type { EngineConfig, EngineState } from '../../core/TypingEngine';
import type { Twist } from '../../data/twists';
import { useAccount } from '../../hooks/useAccount';
import { useTheme } from '../../hooks/useTheme';
import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { useTypingRun, type TestMode } from '../../hooks/useTypingRun';
import type { DrillFocus } from '../../lib/focus';
import { gaitFor, gaits, type GaitStep } from '../../lib/gaits';
import { openWords } from '../../lib/mistakes';
import { runsFor, type RecordedRun } from '../../lib/records';
import { GaitTrack, Horse } from '../brand/Horse';
import { KeyGuide, Keyboard } from '../keyboard/Keyboard';
import { restartKeyLabel } from './keyInput';
import { ScreenTools } from './ScreenTools';
import { TypingDisplay } from './TypingDisplay';
import { paceSpeed, usePace } from './usePace';

const ResultScreen = lazy(() => import('../results/ResultScreen').then(module => ({ default: module.ResultScreen })));
const FailScreen = lazy(() => import('../results/FailScreen').then(module => ({ default: module.FailScreen })));

export interface RunPlan {
  testMode: TestMode; duration: number; wordCount: number;
  textType: string; vocabulary: string;
  /** How this run is described in results and history. */
  modeLabel: string;
  generate: (count: number) => string[];
  resetKey: string;
  /** Changes to how the text looks, reads or sounds. */
  twists?: readonly Twist[];
  language?: string;
  /** Where the text comes from, shown under it. */
  source?: string;
  /** Saved with the run, for example the page of a book. */
  extra?: Record<string, unknown>;
  /** What the button for a new run says when it brings something particular. */
  nextLabel?: string;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** The saved figure is a whole number. This one keeps its decimals for people who want them. */
export const exactSpeed = (state: Pick<EngineState, 'correctChars' | 'elapsedMs' | 'wpm'>) => state.elapsedMs > 0 ? state.correctChars / 5 / (state.elapsedMs / 60000) : state.wpm;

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
 * The typing screen shared by tests and practice. The text always comes first; where the choices
 * and the numbers go depends on the layout someone picked.
 */
export function TypingWorkspace({ kind, heading, plan, setup, summary, tip, keyGuide = false, onPractise, onNewText, onFinished }: { kind: 'test' | 'practice'; heading: ReactNode; plan: RunPlan; setup: ReactNode; summary: string; tip?: ReactNode; keyGuide?: boolean; onPractise: (focus: DrillFocus) => void; /** Brings a different text when a fresh run is asked for. */ onNewText?: () => void; /** Called once when a run is typed to its end. */ onFinished?: () => void }) {
  const { settings, updateSettings } = useSettings();
  const { progress } = useAccount();
  const [setupOpen, setSetupOpen] = useState(false);
  const [caps, setCaps] = useState(false);
  const config: Partial<EngineConfig> = useMemo(() => ({
    difficulty: settings.difficulty, stopOnError: settings.stopOnError, deleteOnError: settings.deleteOnError, confidenceMode: settings.confidenceMode, quickEnd: settings.quickEnd, strictSpace: settings.strictSpace,
    freedomMode: settings.freedomMode, blindMode: settings.blindMode, minSpeed: settings.minSpeed, minAccuracy: settings.minAccuracy, minBurst: settings.minBurst,
  }), [settings.difficulty, settings.stopOnError, settings.deleteOnError, settings.confidenceMode, settings.quickEnd, settings.strictSpace, settings.freedomMode, settings.blindMode, settings.minSpeed, settings.minAccuracy, settings.minBurst]);
  const { state, processKey, restart, repeat, ghost } = useTypingRun({ ...plan, config });
  const twists = plan.twists ?? [], twisted = twists.map(twist => twist.label.toLowerCase()).join(' + ');
  // A run with a twist is a different sport, so it keeps its own records.
  const textType = twisted ? `${plan.textType}, ${twisted}` : plan.textType, modeLabel = twisted ? `${plan.modeLabel} · ${twisted}` : plan.modeLabel;
  const configuration = useMemo(() => ({ ...config, vocabulary: plan.vocabulary, testMode: plan.testMode, duration: plan.testMode === 'time' ? plan.duration : null, wordCount: plan.testMode === 'words' ? plan.wordCount : null, textType, ...plan.extra, ...(settings.runLabel.trim() ? { label: settings.runLabel.trim() } : {}) }), [config, plan.vocabulary, plan.testMode, plan.duration, plan.wordCount, textType, plan.extra, settings.runLabel]);
  const watched = useMemo(() => openWords(progress.sessions), [progress.sessions]);
  const recordedId = useAttemptRecorder(state, kind, modeLabel, { configuration, settings }, watched);
  const moving = useMoving(state);
  const running = state.isStarted && !state.isFinished;
  const runs = useMemo(() => runsFor(progress.sessions, kind, modeLabel, configuration), [progress.sessions, kind, modeLabel, configuration]);
  const rival = settings.raceRepeat ? ghost : null;
  const paceWpm = rival ? null : paceSpeed(settings, runs);
  const { typed, total, position } = usePace(state, paceWpm, rival);

  useEffect(() => {
    document.documentElement.dataset.typing = String(running);
    if (running) setSetupOpen(false);
    return () => { delete document.documentElement.dataset.typing; };
  }, [running]);
  const finished = useRef(onFinished); finished.current = onFinished;
  useEffect(() => { if (state.isFinished && !state.isFailed) finished.current?.(); }, [state.isFinished, state.isFailed]);
  const { surprise } = useTheme();
  const fresh = useCallback(() => { restart(); onNewText?.(); if (settings.randomTheme !== 'off') surprise(settings.randomTheme); }, [restart, onNewText, settings.randomTheme, surprise]);
  const again = useCallback(() => { if (settings.keepText) repeat(); else fresh(); }, [settings.keepText, repeat, fresh]);
  const timed = plan.testMode === 'time', seconds = state.elapsedMs / 1000, left = Math.max(0, Math.ceil(plan.duration - seconds));
  const warned = useRef(false);
  useEffect(() => {
    if (!running) { warned.current = false; return; }
    if (timed && settings.timeWarning && left <= settings.timeWarning && !warned.current && plan.duration > settings.timeWarning) { warned.current = true; playWarning(settings.soundVolume); }
  }, [running, timed, left, settings.timeWarning, settings.soundVolume, plan.duration]);

  if (state.isFinished) return <Suspense fallback={null}>{state.isFailed
    ? <FailScreen state={state} modeLabel={modeLabel} onRestart={fresh} onRepeat={repeat}/>
    : <ResultScreen state={state} kind={kind} sessionId={recordedId} modeLabel={modeLabel} summary={summary} source={plan.source} nextLabel={plan.nextLabel} configuration={configuration} onRestart={fresh} onRepeat={repeat} onPractise={onPractise}/>}</Suspense>;

  // With a second horse, the track is as long as that horse can go. Without one it shows how much of the run is done.
  const done = timed ? seconds / plan.duration : typed / total;
  const reach = !timed ? total : rival ? rival.log.total ? Math.max(1, (position?.letters ?? 0) / Math.max(.02, seconds * 1000 / rival.log.total)) : 1 : (paceWpm ?? 0) * 5 * plan.duration / 60;
  const share = timed && position ? typed / Math.max(1, reach) : done;
  const pace = position ? { progress: timed ? seconds / plan.duration : position.letters / total, label: rival ? 'Last run' : speedIn(paceWpm!, settings.speedUnit) } : null;
  const settled = running && seconds > 2, gait = gaitFor(settled ? state.wpm : 0);
  const next = state.words[state.currentWordIndex]?.chars[state.currentCharIndex]?.char ?? ' ';
  const layout = settings.layout, panel = layout !== 'side' || settings.sidePanel, key = restartKeyLabel[settings.restartKey];
  const clockText = timed ? clock(left) : `${state.currentWordIndex} / ${state.words.length}`;

  return <section className="run" data-layout={layout}>
    <div className="run-heading"><div>{heading}</div><ScreenTools/></div>
    <div className="run-layout" data-running={running} data-panel={panel}>
      <aside className="run-side" aria-label={running ? 'Live results' : 'Choices for this run'}>
        {running && (settings.liveStatsStyle !== 'hidden' ? <LiveNumbers settings={settings} state={state} settled={settled} gait={gait} progress={clockText} progressLabel={timed ? 'Time left' : 'Words'}/> : <p className="live-hidden" style={{ opacity: settings.statsOpacity }}>{clockText}</p>)}
        <div className="run-choices">
          <button type="button" className="run-summary" aria-expanded={setupOpen} onClick={() => setSetupOpen(open => !open)}><span>{summary}</span><strong>{setupOpen ? 'Done' : 'Change'} <ChevronDown size={18}/></strong></button>
          <div className="run-setup" data-open={setupOpen}>{setup}</div>
          {layout === 'side' && <button type="button" className="panel-toggle text-button" aria-expanded={panel} onClick={() => updateSettings({ sidePanel: !panel })}>{panel ? <><PanelRightClose size={18}/> Close this panel</> : <><PanelRightOpen size={18}/> Open the panel</>}</button>}
        </div>
      </aside>
      <div className="run-sheet">
        {settings.showTrack && layout !== 'focus' && <GaitTrack progress={share} gait={gait.id} moving={moving} pace={pace} letter={next.trim() && !twists.some(twist => twist.kind === 'sight' || twist.id === 'dictate') ? next : undefined} label={`${Math.round(done * 100)}% of this run done`}/>}
        {(layout === 'focus' || !settings.showTrack) && settings.showProgress && <div className="run-line" role="img" aria-label={`${Math.round(done * 100)}% of this run done`}><i style={{ transform: `scaleX(${Math.min(1, done)})` }}/></div>}
        <TypingDisplay state={state} processKey={processKey} onQuickRestart={again} settings={settings} twists={twists} language={plan.language} pace={settings.paceInText ? position : null} onCapsLock={setCaps}/>
        <div className="run-foot">
          {settings.capsWarning && caps ? <p className="caps-warning" role="status">Caps Lock is on</p>
            : running ? <button type="button" className="text-button" onClick={again}><RotateCcw size={17}/> Start again {settings.keyTips && key && <kbd className="key">{key}</kbd>}</button>
            : <p>{tip ?? (settings.keyTips ? 'Start typing when you are ready. The clock waits for your first key.' : '')}</p>}
          {plan.source && <p className="run-source">{plan.source}</p>}
        </div>
        {keyGuide ? <div className="run-guide"><KeyGuide next={next} layout={settings.keyLayout}/></div>
          : settings.keyboardView !== 'off' && <div className="run-guide run-keyboard"><Keyboard label="Keyboard" layout={settings.keyLayout} next={settings.keyboardView === 'next' && !settings.blindMode ? next : undefined} echo={settings.keyboardView !== 'still'}/></div>}
      </div>
      {!keyGuide && settings.keyboardView === 'off' && settings.showRecord && !running && layout !== 'focus' && <SetupRecord runs={runs} settings={settings}/>}
    </div>
  </section>;
}

function LiveNumbers({ settings, state, settled, gait, progress, progressLabel }: { settings: Settings; state: EngineState; settled: boolean; gait: GaitStep; progress: string; progressLabel: string }) {
  const unit = unitLabel(settings.speedUnit), { decimals } = settings;
  return <dl className="live-stats" data-stats={settings.liveStatsStyle} style={{ opacity: settings.statsOpacity }}>
    {settings.showSpeed && <div className="live-main"><dt>Speed</dt><dd>{settled ? speedIn(decimals ? exactSpeed(state) : state.wpm, settings.speedUnit, decimals) : '–'}<small> {unit}</small></dd><span className="live-gait">{settled ? gait.label : 'Settling in'}</span></div>}
    {settings.showBurst && <div><dt>Last word</dt><dd>{state.burst ? speedIn(state.burst, settings.speedUnit) : '–'}<small> {unit}</small></dd></div>}
    {settings.showAccuracy && <div><dt>Accuracy</dt><dd>{decimals ? state.accuracy.toFixed(2) : Math.round(state.accuracy)}<small>%</small></dd></div>}
    {settings.showProgress && <div><dt>{progressLabel}</dt><dd>{progress}</dd></div>}
  </dl>;
}

/** What happened the last times with these exact choices, or what the gaits mean before there is a record. */
function SetupRecord({ runs, settings }: { runs: RecordedRun[]; settings: Settings }) {
  const speed = (wpm: number) => speedIn(wpm, settings.speedUnit), unit = unitLabel(settings.speedUnit);
  if (!runs.length) return <section className="run-record"><h2>How speed is measured here</h2><ol className="gait-key">{gaits.map((gait, index) => <li key={gait.id}><Horse gait={gait.id}/><strong>{gait.label}</strong><span>{index === gaits.length - 1 ? `${speed(gait.from)} ${unit} and up` : `${speed(gait.from)} to ${speed(gaits[index + 1]!.from - 1)} ${unit}`}</span></li>)}</ol></section>;
  const recent = runs.slice(-14), top = Math.max(...runs.map(run => run.wpm)), average = Math.round(recent.reduce((sum, run) => sum + run.wpm, 0) / recent.length);
  return <section className="run-record"><h2>Your runs with this setup</h2>
    <dl><div><dt>Best</dt><dd>{speed(top)}</dd></div><div><dt>{recent.length === 1 ? 'Last run' : `Last ${recent.length}`}</dt><dd>{speed(average)}</dd></div></dl>
    <ol className="run-bars" aria-label={`Recent speeds in ${unit}, oldest first`}>{recent.map(run => <li key={run.id} data-best={run.wpm === top}><i style={{ height: `${Math.max(6, run.wpm / Math.max(1, top) * 64)}px` }}/><span>{speed(run.wpm)}</span></li>)}</ol>
  </section>;
}
