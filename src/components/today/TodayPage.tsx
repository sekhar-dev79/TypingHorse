import { ArrowRight, Check, Flame } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { AppMode } from '../../app/routes';
import { useNavigation } from '../../app/navigation';
import { useSettings } from '../../core/settingsStore';
import { useAccount } from '../../hooks/useAccount';
import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { useGoals } from '../../hooks/useGoals';
import { useTypingRun } from '../../hooks/useTypingRun';
import type { DrillFocus } from '../../lib/focus';
import { hasFocus } from '../../lib/focus';
import { gaitFor, nextGait } from '../../lib/gaits';
import { localDay, object } from '../../lib/activity';
import { dailyRide } from '../../lib/daily';
import { openMistakes } from '../../lib/mistakes';
import { dayPlan, type PlanStep } from '../../lib/plan';
import { keyEvidence } from '../../lib/skillInsights';
import { GaitTrack, Horse } from '../brand/Horse';
import { Keyboard, heatFrom } from '../keyboard/Keyboard';
import { GaitScale, HeatLegend } from '../results/ResultScreen';
import { TypingDisplay } from '../typing/TypingDisplay';

interface Props { onNavigate: (mode: AppMode) => void; onGame: (game: string) => void; onPractise: (focus: DrillFocus | null) => void }

export default function TodayPage(props: Props) {
  const { progress, loading, user } = useAccount();
  // Stay on the welcome line after it is typed, so its answer is not swept away by the dashboard.
  const [newcomer, setNewcomer] = useState<boolean | null>(null);
  const empty = progress.sessions.length === 0 && progress.lessons.length === 0;
  if (loading && !user && empty && newcomer === null) return null;
  if (user && loading && empty) return <p className="quiet" role="status">Loading your progress…</p>;
  if (newcomer ?? empty) return <Welcome {...props} onStart={() => setNewcomer(true)}/>;
  return <Dashboard {...props}/>;
}

const LINE = 'Every good rider starts at a walk, finds a rhythm, and only then asks for more speed.';
const noConfig = {};
function Welcome({ onNavigate, onPractise, onStart }: Props & { onStart: () => void }) {
  const { settings } = useSettings();
  const generate = useCallback(() => LINE.split(' '), []);
  const { state, processKey, restart } = useTypingRun({ testMode: 'words', duration: 0, wordCount: LINE.split(' ').length, generate, config: noConfig, resetKey: 'welcome' });
  useAttemptRecorder(state, 'test', 'Simple English · 17 words · welcome', { configuration: { vocabulary: 'Simple English', testMode: 'words', wordCount: 17, duration: null, textType: 'welcome line' } });
  if (state.isStarted) queueMicrotask(onStart);
  const progress = state.isFinished ? 1 : state.currentWordIndex / state.words.length;
  const gait = gaitFor(state.elapsedMs > 2000 ? state.wpm : 0);
  const next = state.words[state.currentWordIndex]?.chars[state.currentCharIndex]?.char;
  const look = useMemo(() => ({ ...settings, visibleLines: 3, blindMode: false, confidenceMode: 'off' as const, stopOnError: 'off' as const }), [settings]);
  const beginner = state.wpm < 25 || state.accuracy < 88;

  return <section className="welcome">
    <header><h1>Learn to type without looking down.</h1><p>{state.isFinished ? 'That tells us enough to suggest a start.' : 'Type the line below, at whatever speed is comfortable. It takes about half a minute, and it shows where to begin.'}</p></header>
    <div className="run-sheet welcome-sheet">
      <GaitTrack progress={progress} gait={gait.id} moving={state.isStarted && !state.isFinished} letter={next?.trim() ? next : undefined} label={`${Math.round(progress * 100)}% of the line typed`}/>
      {state.isFinished ? <div className="welcome-answer" role="status">
        <p className="result-speed"><strong>{state.wpm}</strong> WPM, {Math.round(state.accuracy)}% accurate</p>
        <GaitScale wpm={state.wpm}/>
        <p>{beginner ? 'Start with the course. It introduces one key at a time, and there is no speed to keep up with.' : state.wpm < 45 ? 'You know your way around. Drills on the keys that slow you down will bring the quickest gains.' : 'You are quick already. A longer test will find the keys that still hold you back.'}</p>
        <div className="button-row">{beginner
          ? <button type="button" className="primary-button button-large" onClick={() => onNavigate('learn')}>Start the course <ArrowRight size={20}/></button>
          : state.wpm < 45 ? <button type="button" className="primary-button button-large" onClick={() => onPractise(null)}>Start a drill <ArrowRight size={20}/></button>
          : <button type="button" className="primary-button button-large" onClick={() => onNavigate('test')}>Take a one-minute test <ArrowRight size={20}/></button>}
          <button type="button" className="secondary-button" onClick={restart}>Type it again</button></div>
      </div> : <><TypingDisplay state={state} processKey={processKey} onQuickRestart={restart} settings={look} label="Type this line to begin"/><div className="run-foot"/></>}
    </div>
    <h2>Or choose for yourself</h2>
    <div className="start-choices">
      <button type="button" onClick={() => onNavigate('learn')}><strong>I look at the keys</strong><span>Take the course from the first key.</span><ArrowRight size={20}/></button>
      <button type="button" onClick={() => onPractise(null)}><strong>I know them, but I am slow</strong><span>Drills that adapt to your weak keys.</span><ArrowRight size={20}/></button>
      <button type="button" onClick={() => onNavigate('games')}><strong>I just want to play</strong><span>Nineteen games that train real skills, seven of them in 3D.</span><ArrowRight size={20}/></button>
    </div>
  </section>;
}

function Dashboard({ onNavigate, onGame, onPractise }: Props) {
  const { progress, user } = useAccount();
  const { goals } = useGoals(), { daily } = useNavigation(), { keyLayout } = useSettings().settings;
  const plan = useMemo(() => dayPlan(progress.sessions, progress.lessons), [progress.sessions, progress.lessons]);
  const heat = useMemo(() => heatFrom(keyEvidence(progress.sessions.slice(-60)), keyLayout), [progress.sessions, keyLayout]);
  const minutes = plan.secondsToday / 60, reached = minutes >= goals.minutes;
  const book = useMemo(() => openMistakes(progress.sessions), [progress.sessions]), [ride] = useState(() => dailyRide());
  const rides = progress.sessions.filter(session => object(session.data.configuration).textType === 'daily ride' && localDay(new Date(session.occurred_at)) === ride.day).map(session => Number(session.data.wpm) || 0);
  const upNext = plan.steps.find(step => !step.done);
  const done = plan.steps.filter(step => step.done).length;
  const open = (step: PlanStep) => step.id === 'warmup' ? onPractise(step.focus ?? null) : step.id === 'game' ? onGame(step.game!) : onNavigate(step.id === 'lesson' ? 'learn' : 'test');
  const further = plan.speed === null ? null : nextGait(plan.speed);

  return <section className="today">
    <header className="page-heading"><div><h1>{done === 3 ? 'All done for today' : done ? 'Keep going' : 'Ready when you are'}</h1><p>{done === 3 ? 'Your hands keep learning while you rest. Come back tomorrow, or carry on for fun.' : 'Three short things, about six minutes. Do them in any order.'}</p></div></header>
    <div className="today-grid">
      <ol className="plan">{plan.steps.map((step, index) => <li key={step.id} data-done={step.done} data-next={step === upNext || undefined}>
        <span className="plan-mark" aria-hidden="true">{step.done ? <Check size={22}/> : index + 1}</span>
        <div><h2>{step.title}</h2><p>{step.detail}</p></div>
        <button type="button" className={step === upNext ? 'primary-button' : 'secondary-button'} onClick={() => open(step)}>{step.done ? 'Again' : 'Start'} <small>{step.minutes} min</small><span className="visually-hidden">, {step.title}</span></button>
      </li>)}</ol>
      <aside className="sheet today-goal">
        <h2>Today</h2>
        <p className="goal-minutes"><strong>{minutes < 10 ? Math.round(minutes * 10) / 10 : Math.round(minutes)}</strong> of {goals.minutes} minutes</p>
        <progress max={goals.minutes} value={Math.min(goals.minutes, minutes)} aria-label="Minutes typed today"/>
        <p className="quiet">{reached ? 'Goal reached.' : `${Math.max(1, Math.ceil(goals.minutes - minutes))} more to reach your goal.`}</p>
        <div className="week-keys" role="img" aria-label={`You typed on ${plan.week.filter(day => day.active).length} of the last 7 days`}>{plan.week.map(day => <span key={day.day} data-active={day.active} data-today={day.today}>{day.letter}</span>)}</div>
        <p className="streak"><Flame size={19} aria-hidden="true"/>{plan.streak ? `${plan.streak} ${plan.streak === 1 ? 'day' : 'days'} in a row` : 'Type today to start a streak'}</p>
      </aside>
    </div>
    <div className="today-lower">
      <section className="sheet today-card"><h2>Daily ride {ride.number}</h2><p>{ride.title}. The same text for everyone, new every day, with a leaderboard.</p><p className="quiet">{rides.length ? `Your best today: ${Math.max(...rides)} WPM.` : 'You have not ridden it yet.'}</p><button type="button" className="secondary-button" onClick={daily}>{rides.length ? 'Beat it' : 'Ride it'}</button></section>
      <section className="sheet today-card"><h2>Mistake book</h2>{book.length ? <><p>{book.length} {book.length === 1 ? 'word' : 'words'} to put right.</p><ul className="missed-words">{book.slice(0, 6).map(entry => <li key={entry.word}>{entry.word}</li>)}</ul><button type="button" className="secondary-button" onClick={() => onPractise({ keys: [], pairs: [], words: book.slice(0, 16).map(entry => entry.word) })}>Practise them</button></> : <p>Empty. Words you get wrong are kept here until you have typed them cleanly three times.</p>}</section>
      <section className="sheet today-speed"><h2>Your pace</h2>{plan.speed === null ? <><p>Take a test to see how fast you are.</p><button type="button" className="secondary-button" onClick={() => onNavigate('test')}>Speed test</button></> : <>
        <div className="today-speed-head"><p className="result-speed"><strong>{plan.speed}</strong> WPM</p><Horse gait={gaitFor(plan.speed).id} moving/></div>
        <GaitScale wpm={plan.speed}/>
        <p className="quiet">Average of your latest runs{plan.accuracy !== null ? `, at ${Math.round(plan.accuracy)}% accuracy` : ''}. {further ? `${further.missing} WPM to a ${further.gait.label.toLowerCase()}.` : ''} Best so far: {plan.best}.</p>
      </>}</section>
      <section className="sheet"><h2>Your keys</h2><p className="quiet today-keys-note">{hasFocus(plan.focus) ? <>Worth some care: {[...plan.focus.keys.map(key => key.toUpperCase()), ...plan.focus.pairs].slice(0, 6).map(key => <kbd className="key" key={key}>{key}</kbd>)}</> : 'Colours show where mistakes happen, once a key has been typed ten times.'}</p><Keyboard label="Keyboard coloured by how often each key goes wrong" heat={heat} layout={keyLayout} minimum={10}/><HeatLegend/></section>
    </div>
    {!user && progress.sessions.length >= 3 && <p className="quiet today-note">Your progress is kept in this browser only.</p>}
  </section>;
}
