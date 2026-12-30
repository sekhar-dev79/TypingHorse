import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { useGameAttempt } from '../../hooks/useGameAttempt';
import { fingerFor, keyLabel } from '../../utils/fingerGuide';
import { SessionReport } from '../results/SessionReport';
import { GameActions, GameCover, Hud, PauseCover, useAutoPause } from './gameKit';
import { KingdomScene } from './GameVisuals';
import { advanceJourney, journeyAccuracy, journeyPassed, newJourneyRun, worlds, worldUnlocked } from './journeyRules';
import { TypingPassage } from './TypingPassage';

const missionNames = ['Find the keys', 'Join them up', 'Open the road', 'The last stretch'];
export function JourneyGame() {
  const { user, progress } = useAccount();
  const [course, setCourse] = useState(0), [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready'), [paused, setPaused] = useState(false), [checkpoint, setCheckpoint] = useState(false), [feedback, setFeedback] = useState('');
  const [localWins, setLocalWins] = useState<number[]>([]), [, repaint] = useState(0);
  const run = useRef(newJourneyRun()), started = useRef<number | null>(null), goOn = useRef<HTMLButtonElement>(null), placed = useRef('');
  const storageKey = `th-kingdom-v1-${user?.id ?? 'guest'}`;
  useEffect(() => { if (checkpoint && !document.querySelector('[role="dialog"]')) goOn.current?.focus({ preventScroll: true }); }, [checkpoint]);
  useEffect(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]'); setLocalWins(Array.isArray(saved) ? saved.filter((value): value is number => Number.isInteger(value) && value >= 0 && value < worlds.length) : []); } catch { setLocalWins([]); }
    setPhase('ready'); run.current = newJourneyRun(); placed.current = '';
  }, [storageKey]);
  const wins = useMemo(() => new Set([...localWins, ...progress.sessions.filter(row => row.data.game === 'Kingdom Trail' && row.data.passed === true).map(row => Number((row.data.configuration as { world?: number } | undefined)?.world)).filter(Number.isInteger)]), [localWins, progress.sessions]);
  // Start the visit at the furthest world that is open.
  useEffect(() => { if (phase !== 'ready' || placed.current === storageKey || !wins.size) return; placed.current = storageKey; const first = worlds.findIndex((_, index) => !wins.has(index) && worldUnlocked(index, wins)); setCourse(first < 0 ? 0 : first); }, [wins, phase, storageKey]);
  const world = worlds[course]!, prompts = world.missions, total = prompts.reduce((sum, prompt) => sum + prompt.length, 0), active = phase === 'playing' && !paused && !checkpoint;
  useGameAttempt(phase, paused || checkpoint, 'Kingdom Trail', { configuration: { world: course, course: world.name, accuracyTarget: 95 } });
  useAutoPause(active, () => setPaused(true));

  function sync() { if (started.current !== null) { const now = performance.now(); run.current.elapsed += (now - started.current) / 1000; started.current = now; } }
  useEffect(() => {
    if (!active) return;
    started.current = performance.now();
    const timer = setInterval(() => {
      sync(); const state = run.current;
      if (state.elapsed >= (state.samples[state.samples.length - 1]?.seconds ?? 0) + 1) state.samples.push({ seconds: state.elapsed, wpm: state.correct / 5 / Math.max(.01, state.elapsed / 60), accuracy: journeyAccuracy(state) });
      if (state.samples.length > 300) state.samples.splice(1, 1);
    }, 250);
    return () => { sync(); started.current = null; clearInterval(timer); };
  }, [active]);
  function start() { run.current = newJourneyRun(); setCheckpoint(false); setPaused(false); setFeedback(''); setPhase('playing'); }
  function finish() {
    sync(); started.current = null;
    if (journeyPassed(run.current, prompts)) { const next = [...new Set([...wins, course])]; setLocalWins(next); try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* The saved sessions also know which worlds are done. */ } }
    setPhase('finished');
  }
  function type(key: string) {
    if (!active) return;
    sync(); const before = run.current.index, right = advanceJourney(run.current, prompts, key), expected = prompts[before]![run.current.offset];
    setFeedback(right || !expected ? '' : `Next is ${keyLabel(expected)}, with your ${fingerFor(expected).toLowerCase()}.`);
    if (run.current.index === prompts.length) finish(); else if (run.current.index !== before) setCheckpoint(true);
    repaint(value => value + 1);
  }
  const state = run.current, accuracy = journeyAccuracy(state), passed = journeyPassed(state, prompts), wpm = state.correct / 5 / Math.max(.01, state.elapsed / 60);
  const mission = Math.min(prompts.length - 1, checkpoint ? state.index - 1 : state.index), prompt = prompts[mission]!;
  if (phase === 'finished') {
    const missed = Object.entries(state.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 6), complete = state.index === prompts.length;
    return <SessionReport title={passed ? `${world.name} is yours` : complete ? `Almost: ${world.name} needs 95%` : 'The road waits for you'} subtitle={`Kingdom Trail · ${world.name}`}
      gameData={{ game: 'Kingdom Trail', configuration: { world: course, course: world.name, accuracyTarget: 95 }, passed, outcome: complete ? 'completed' : 'stopped', activeSeconds: state.elapsed, wpm, accuracy, score: Math.round(state.correct * 10 * accuracy / 100), keyStats: Object.entries(state.keyAttempts).map(([key, attempts]) => ({ key, attempts, errors: state.mistakes[key] ?? 0 })), timeline: state.samples }}
      metrics={[{ label: 'Accuracy', value: `${accuracy.toFixed(1)}%`, note: '95% opens the next world' }, { label: 'Landmarks', value: `${state.index} of ${prompts.length}` }, { label: 'Speed', value: `${Math.round(wpm)} wpm` }]}
      details={[{ label: 'Right keys', value: state.correct }, { label: 'Wrong keys', value: state.errors }, { label: 'Time', value: `${state.elapsed.toFixed(0)} s` }]}
      actions={<>{passed && course < worlds.length - 1 ? <><button className="primary-button" onClick={() => { setCourse(course + 1); setPhase('ready'); run.current = newJourneyRun(); }}>On to {worlds[course + 1]!.name} <ArrowRight size={18}/></button><button className="secondary-button" onClick={start}>Ride it again</button></> : <button className="primary-button" onClick={start}>Ride it again</button>}<button className="text-button" onClick={() => { setPhase('ready'); run.current = newJourneyRun(); }}>Back to the map</button></>}>
      {missed.length > 0 && <section className="sheet"><h2>Keys that slowed you down</h2><ul className="round-review">{missed.map(([key, count]) => <li key={key} data-right="false"><code>{keyLabel(key)}</code><small>{count} wrong, use your {fingerFor(key).toLowerCase()}</small></li>)}</ul></section>}
    </SessionReport>;
  }
  return <section className="game">
    {phase === 'ready' && <ol className="world-map" aria-label="Worlds">{worlds.map((item, index) => { const open = worldUnlocked(index, wins); return <li key={item.name}><button type="button" disabled={!open} aria-pressed={course === index} data-done={wins.has(index)} onClick={() => setCourse(index)}><span>{!open ? <LockKeyhole size={17}/> : wins.has(index) ? <Check size={19}/> : index + 1}</span><strong>{item.name}</strong><small>{open ? item.skill.split(' · ')[0] : 'Finish the world before it'}</small></button></li>; })}</ol>}
    {phase === 'playing' && <Hud items={[{ label: 'Landmark', value: `${mission + 1} of ${prompts.length}` }, { label: 'Accuracy', value: `${accuracy.toFixed(0)}%` }, { label: 'To pass', value: '95%' }]}/>}
    <div className="game-stage kingdom-stage">
      <KingdomScene progress={state.correct / total} scene={world.scene} active={active}/>
      {phase === 'ready' ? <GameCover title={world.name} action="Set off" onAction={start}>Four short stretches of road, with no clock. Get 95% of the keys right and the next world opens.</GameCover>
        : checkpoint ? <div className="game-cover" role="status"><h2>Lamp {state.index} is lit</h2><p>Next stretch: {missionNames[state.index]?.toLowerCase()}.</p><p className="next-line">{prompts[state.index]}</p><button ref={goOn} className="primary-button button-large" onClick={() => { setCheckpoint(false); setPaused(false); setFeedback(''); }}>Ride on <ArrowRight size={19}/></button></div>
        : paused ? <PauseCover onResume={() => setPaused(false)}/>
        : <TypingPassage guide key={`${course}-${mission}`} text={prompt} offset={state.offset} enabled={active} onKey={type} feedback={feedback} label={missionNames[mission]}/>}
    </div>
    {phase === 'playing' && <GameActions paused={paused} onPause={checkpoint ? undefined : () => setPaused(value => !value)} onEnd={finish} end="Turn back"/>}
  </section>;
}
