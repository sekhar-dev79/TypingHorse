import { useGameAttempt } from '../../hooks/useGameAttempt';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, PackageCheck, Sprout } from 'lucide-react';
import { CaretInput } from '../typing/CaretInput';
import { GameWord } from './GameWord';
import { SessionReport } from '../results/SessionReport';
import { deliveries, deliveryMatches, gardenSequence, nextGardenPair, type Delivery } from './trainingRounds';

type Phase = 'ready' | 'playing' | 'finished';
interface RoundRecord { label: string; seconds: number; errors: number; solved: boolean }

function TrainingReport({ name, records, onRestart, unit }: { name: string; records: RoundRecord[]; onRestart: () => void; unit: string }) {
  const solved = records.filter(record => record.solved).length;
  const errors = records.reduce((sum, record) => sum + record.errors, 0);
  const seconds = records.reduce((sum, record) => sum + record.seconds, 0);
  const longest = Math.max(1, ...records.map(record => record.seconds));
  return <SessionReport gameData={{ game:name, records, outcome: records.length >= (name === 'Key Garden' ? 8 : 4) ? 'completed' : 'stopped' }} title={solved === records.length && solved > 0 ? 'Practice that carries over.' : 'Every round is a step forward.'} subtitle={name}
    metrics={[{ label: unit, value: solved, note: `${records.length} rounds attempted` }, { label: 'Clean rounds', value: records.filter(record => record.solved && !record.errors).length }, { label: 'Active time', value: `${seconds.toFixed(1)}s` }]}
    details={[{ label: 'Game', value: name }, { label: 'Corrections', value: errors, note: name === 'Key Garden' ? 'incorrect key presses' : 'unsuccessful delivery checks' }, { label: 'Average round', value: records.length ? `${(seconds / records.length).toFixed(1)}s` : '—' }]}
    actions={<button className="primary-button" onClick={onRestart}>Play again</button>}>
    <div className="training-review"><h2>Your round, in detail</h2><p>Active seconds per round. Pauses are excluded.</p>{records.map((record, index) => <div key={index}><span>{record.label}</span><i style={{ width: `${Math.max(2, record.seconds / longest * 100)}%` }}/><small>{record.seconds.toFixed(1)}s · {record.errors ? `${record.errors} corrections` : 'clean'}{!record.solved ? ' · unfinished' : ''}</small></div>)}</div>
  </SessionReport>;
}

// Accumulate time only while the actual game is active, including across pauses.
function useRoundClock(active: boolean, round: number, session: number) {
  const total = useRef(0);
  const started = useRef<number | null>(null);
  useEffect(() => { total.current = 0; }, [round, session]);
  useEffect(() => {
    if (!active) return;
    started.current = performance.now();
    return () => { if (started.current !== null) total.current += performance.now() - started.current; started.current = null; };
  }, [active, round, session]);
  return () => (total.current + (started.current === null ? 0 : performance.now() - started.current)) / 1000;
}

function useGamePause(playing: boolean, pause: () => void) {
  const pauseRef = useRef(pause); pauseRef.current = pause;
  useEffect(() => {
    if (!playing) return;
    const blur = () => pauseRef.current();
    const hidden = () => { if (document.hidden) blur(); };
    const dialog = new MutationObserver(() => { if (document.querySelector('[role="dialog"]')) blur(); });
    const header = document.querySelector('.app-header');
    if (header) dialog.observe(header, { childList: true, subtree: true });
    window.addEventListener('blur', blur); document.addEventListener('visibilitychange', hidden);
    return () => { dialog.disconnect(); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hidden); };
  }, [playing]);
}

export function KeyGarden() {
  const [session, setSession] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [pair, setPair] = useState('th');
  const [typed, setTyped] = useState('');
  const [errors, setErrors] = useState(0);
  const [mistakes, setMistakes] = useState<Record<string, number>>({});
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [feedback, setFeedback] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const sequence = gardenSequence(pair);
  const complete = typed === sequence;
  const seconds = useRoundClock(phase === 'playing' && !paused && !complete, round, session);
  useGameAttempt(phase, paused, 'Key Garden');
  useGamePause(phase === 'playing', () => setPaused(true));
  useEffect(() => { if (phase === 'playing' && !paused && !complete) field.current?.focus(); }, [phase, paused, complete, round]);
  function start() { setSession(value => value + 1); setPhase('playing'); setRound(0); setPair('th'); setTyped(''); setErrors(0); setMistakes({}); setRecords([]); setPaused(false); setFeedback(''); }
  function type(key: string) {
    if (paused || complete || phase !== 'playing') return;
    if (key === 'Backspace') { setTyped(value => value.slice(0, -1)); return; }
    if (key.length !== 1) return;
    if (key === sequence[typed.length]) { setTyped(value => value + key); setFeedback(''); }
    else { setErrors(value => value + 1); setMistakes(value => ({ ...value, [pair]: (value[pair] ?? 0) + 1 })); setFeedback(`Try ${sequence[typed.length] === ' ' ? 'Space' : `“${sequence[typed.length]}”`}. Stay relaxed.`); }
  }
  function advance(end = false) {
    setRecords(values => [...values, { label: pair, seconds: seconds(), errors, solved: complete }]);
    if (end || round === 7) { setPhase('finished'); return; }
    const remainingMistakes = complete && !errors ? { ...mistakes, [pair]: Math.max(0, (mistakes[pair] ?? 0) - 1) } : mistakes;
    setMistakes(remainingMistakes);
    setPair(nextGardenPair(round + 1, remainingMistakes, pair)); setRound(value => value + 1); setTyped(''); setErrors(0); setFeedback('');
  }
  if (phase === 'finished') return <TrainingReport name="Key Garden" records={records} onRestart={start} unit="Plants grown"/>;
  return <section className="challenge-panel garden-game">
    <div className="garden-bed" aria-label={`${round} plants grown`}>{Array.from({ length: 8 }, (_, index) => <div key={index} className={index < round ? 'grown' : index === round && phase === 'playing' ? 'growing' : ''} style={{ '--growth': index < round ? 1 : index === round ? typed.length / sequence.length : 0 } as React.CSSProperties}><Sprout/><span>{index + 1}</span></div>)}</div>
    {phase === 'ready' ? <div className="challenge-stage"><span className="eyebrow">TRAIN YOUR LETTER TRANSITIONS</span><h2>Grow a steadier pair of hands.</h2><p>Type short letter pairs in both directions, including the spaces. Each completed pattern grows a plant. Difficult pairs return for extra practice.</p><button className="primary-button" onClick={start}>Plant your first seed</button></div> : <>
      <div className="challenge-hud"><span><strong>{round + 1}/8</strong>garden bed</span><span><strong>{pair}</strong>focus pair</span><span><strong>{errors}</strong>corrections</span></div>
      <div className="challenge-stage"><span className="eyebrow">{paused ? 'PAUSED' : complete ? 'A NEW PLANT HAS GROWN' : 'TYPE EACH PAIR · SPACE BETWEEN PAIRS'}</span><div className="garden-pattern">{paused ? <Sprout size={40}/> : <GameWord word={sequence} typed={typed} active={focused && !complete}/>}</div>
        {!complete && <input ref={field} className="garden-key-input" aria-label="Garden typing input" value="" disabled={paused} placeholder="Type the pattern above…" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyDown={event => { if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return; if (event.key.length === 1 || event.key === 'Backspace') { event.preventDefault(); type(event.key); } }} onChange={event => { if (event.target.value.length === 1) type(event.target.value); }}/>}<p role="status">{feedback || (complete ? 'Let that movement settle, then grow the next one.' : 'Wrong keys stay here so you can correct the movement.')}</p>
        {complete && !paused && <button autoFocus className="primary-button" onClick={() => advance()}>{round === 7 ? 'View garden results' : 'Grow next plant'} <ArrowRight size={15}/></button>}
      </div><div className="button-row"><button className="secondary-button" onClick={() => setPaused(value => !value)}>{paused ? 'Resume' : 'Pause'}</button><button className="text-button" onClick={() => advance(true)}>End round</button></div>
    </>}
  </section>;
}

const fields: { key: keyof Delivery; label: string }[] = [{ key: 'recipient', label: 'Recipient' }, { key: 'route', label: 'Route' }, { key: 'reference', label: 'Parcel ID' }];
const emptyDelivery = (): Delivery => ({ recipient: '', route: '', reference: '' });
export function DispatchDesk() {
  const [session, setSession] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [values, setValues] = useState<Delivery>(emptyDelivery);
  const [errors, setErrors] = useState(0);
  const [resolved, setResolved] = useState(false);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const expected = deliveries[round]!;
  const seconds = useRoundClock(phase === 'playing' && !paused && !resolved, round, session);
  useGameAttempt(phase, paused, 'Dispatch Desk');
  useGamePause(phase === 'playing', () => setPaused(true));
  useEffect(() => { if (phase === 'playing' && !paused && !resolved) inputs.current.find((input, index) => input && input.value !== expected[fields[index]!.key])?.focus(); }, [phase, round, paused, resolved, expected]);
  function start() { setSession(value => value + 1); setPhase('playing'); setRound(0); setValues(emptyDelivery()); setErrors(0); setResolved(false); setPaused(false); setFeedback(''); setRecords([]); }
  function check() {
    if (paused || resolved) return;
    if (deliveryMatches(values, expected)) { setResolved(true); setFeedback('Delivery verified. Ready to dispatch.'); }
    else { setErrors(value => value + 1); const index = fields.findIndex(({ key }) => values[key] !== expected[key]); setFeedback(`Check ${fields[index]!.label.toLowerCase()}. Match capitals, spaces, and separators exactly.`); inputs.current[index]?.focus(); }
  }
  function advance(end = false) {
    setRecords(items => [...items, { label: expected.reference, seconds: seconds(), errors, solved: resolved }]);
    if (end || round === deliveries.length - 1) { setPhase('finished'); return; }
    setRound(value => value + 1); setValues(emptyDelivery()); setErrors(0); setResolved(false); setFeedback('');
  }
  if (phase === 'finished') return <TrainingReport name="Dispatch Desk" records={records} onRestart={start} unit="Deliveries sent"/>;
  return <section className="challenge-panel dispatch-game">
    <div className="dispatch-route" aria-label={`${round} deliveries completed`}>{deliveries.map((delivery, index) => <span key={delivery.reference} className={index <= round && phase !== 'ready' ? 'current' : ''}>{index < round ? <Check size={16}/> : <PackageCheck size={18}/>}<small>{index + 1}</small></span>)}</div>
    {phase === 'ready' ? <div className="challenge-stage"><span className="eyebrow">REAL-WORLD KEYBOARD FLUENCY</span><h2>Keep the deliveries moving.</h2><p>Copy each delivery label into three fields. Use Tab or Enter to move between fields. Train names, capitals, numbers, and separators with no time pressure.</p><button className="primary-button" onClick={start}>Open dispatch desk</button></div> : <>
      <div className="dispatch-heading"><span className="eyebrow">DELIVERY {round + 1} OF {deliveries.length}</span><span>{resolved ? 'Verified' : paused ? 'Paused' : 'Awaiting verification'}</span></div>
      <div className={`dispatch-workspace ${resolved ? 'sent' : ''}`}><div className="dispatch-label"><PackageCheck size={25}/><small>REFERENCE LABEL · SAMPLE DATA</small>{fields.map(({ key, label }) => <div key={key}><small>{label}</small><strong>{paused ? '—' : expected[key]}</strong></div>)}<div className="parcel-barcode" aria-hidden="true"/></div>
        <div className="challenge-stage dispatch-fields">{fields.map(({ key, label }, index) => <label key={key}><span>{label}{values[key] === expected[key] && <Check size={14}/>}</span><CaretInput ref={input => { inputs.current[index] = input; }} aria-label={`Delivery ${label.toLowerCase()}`} value={values[key]} onChange={event => setValues(value => ({ ...value, [key]: event.target.value }))} disabled={paused || resolved} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={64} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (index < 2) inputs.current[index + 1]?.focus(); else check(); } }}/></label>)}</div>
      </div><p role="status" className="dispatch-feedback">{feedback || 'Tab / Enter moves between fields. Check every detail before dispatching.'}</p>
      <div className="button-row">{!paused && (resolved ? <button autoFocus className="primary-button" onClick={() => advance()}>{round === 3 ? 'View results' : 'Dispatch & next'} <ArrowRight size={15}/></button> : <button className="primary-button" onClick={check}>Verify delivery</button>)}<button className="secondary-button" onClick={() => setPaused(value => !value)}>{paused ? 'Resume' : 'Pause'}</button><button className="text-button" onClick={() => advance(true)}>End round</button></div>
    </>}
  </section>;
}
