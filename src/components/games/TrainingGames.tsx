import { ArrowRight, Check, Package } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SessionReport } from '../results/SessionReport';
import { CaretInput } from '../typing/CaretInput';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, KeyCatcher, PauseCover, RoundMarks, RoundReview, useGame } from './gameKit';
import { GameWord } from './GameWord';
import { Plant } from './GameVisuals';
import { createDeliveries, DELIVERIES, deliveryMatches, gardenSequence, nextGardenPair, type Delivery } from './trainingRounds';

interface RoundRecord { label: string; seconds: number; errors: number; solved: boolean }
const PLANTS = 8;

function TrainingReport({ name, title, unit, slip, total, records, onRestart, children }: { name: string; title: string; unit: string; slip: [string, string]; total: number; records: RoundRecord[]; onRestart: () => void; children?: ReactNode }) {
  const solved = records.filter(row => row.solved).length, clean = records.filter(row => row.solved && !row.errors).length, errors = records.reduce((sum, row) => sum + row.errors, 0), seconds = records.reduce((sum, row) => sum + row.seconds, 0);
  const score = Math.max(0, records.reduce((sum, row) => sum + (row.solved ? 100 + Math.max(0, 50 - Math.round(row.seconds)) : 0) - row.errors * 10, 0));
  return <SessionReport title={title} subtitle={name} gameData={{ game: name, records, score, activeSeconds: seconds, outcome: records.length >= total ? 'completed' : 'stopped' }}
    metrics={[{ label: unit, value: `${solved} of ${total}` }, { label: 'Without a slip', value: clean }, { label: 'Score', value: score }]}
    details={[{ label: 'Slips', value: errors }, { label: 'Average round', value: records.length ? `${(seconds / records.length).toFixed(1)} s` : '–' }, { label: 'Time', value: `${seconds.toFixed(0)} s` }]}
    actions={<button className="primary-button" onClick={onRestart}>Play again</button>}>
    {children}
    <RoundReview title="Round by round" items={records.map(row => ({ label: row.label, right: row.solved && !row.errors, note: `${row.seconds.toFixed(1)} s${row.errors ? `, ${row.errors} ${row.errors === 1 ? slip[0] : slip[1]}` : ''}${row.solved ? '' : ', not finished'}` }))}/>
  </SessionReport>;
}

export function KeyGarden() {
  const game = useGame('Key Garden', {}), [round, setRound] = useState(0), [pair, setPair] = useState('th'), [typed, setTyped] = useState(''), [errors, setErrors] = useState(0);
  const [mistakes, setMistakes] = useState<Record<string, number>>({}), [records, setRecords] = useState<RoundRecord[]>([]), [focused, setFocused] = useState(false), [feedback, setFeedback] = useState('');
  const since = useRef(0), sequence = gardenSequence(pair);

  function start() { since.current = 0; setRound(0); setPair('th'); setTyped(''); setErrors(0); setMistakes({}); setRecords([]); setFeedback(''); game.start(); }
  /** The next plant follows straight away, so the hands never have to stop. */
  function grow(solved: boolean, slips: number, missed: Record<string, number>) {
    const now = game.seconds(), rows = [...records, { label: pair, seconds: now - since.current, errors: slips, solved }]; since.current = now; setRecords(rows);
    if (!solved || rows.length === PLANTS) { game.finish(); return; }
    const care = slips ? missed : { ...missed, [pair]: Math.max(0, (missed[pair] ?? 0) - 1) }, following = nextGardenPair(rows.length, care, pair);
    setMistakes(care); setFeedback(missed[following] ? `${following} is back for a little extra care.` : ''); setPair(following); setRound(rows.length); setTyped(''); setErrors(0);
  }
  function type(key: string) {
    if (!game.active || key.length !== 1) return;
    if (key.toLowerCase() !== sequence[typed.length]) { setErrors(value => value + 1); setMistakes(value => ({ ...value, [pair]: (value[pair] ?? 0) + 1 })); setFeedback(`Next is ${sequence[typed.length] === ' ' ? 'the space bar' : sequence[typed.length]!.toUpperCase()}.`); return; }
    const next = typed + sequence[typed.length]; setFeedback('');
    if (next === sequence) grow(true, errors, mistakes); else setTyped(next);
  }
  if (game.phase === 'finished') return <TrainingReport name="Key Garden" title={records.length === PLANTS ? 'Your garden is in bloom' : 'Garden closed'} unit="Plants grown" slip={['slip', 'slips']} total={PLANTS} records={records} onRestart={start}/>;
  return <section className="game">
    {game.phase === 'playing' && <Hud items={[{ label: 'Plant', value: `${round + 1} of ${PLANTS}` }, { label: 'Letters', value: pair }, { label: 'Slips here', value: errors }]}/>}
    <div className="game-stage garden-stage">
      {game.phase === 'ready' ? <GameCover title="Letters that belong together" action="Plant the first seed" onAction={start}>English repeats a few letter groups all the time. Type each one both ways and a plant grows. The ones you trip over come back.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <><div className="garden-word"><GameWord word={sequence} typed={typed} active={focused}/></div><p className="stage-cue" role="status">{feedback || 'Type the groups, with a space between them.'}</p><KeyCatcher enabled={game.active} onKey={type} label={`Type ${sequence}`} onFocusChange={setFocused}/></>}
      <div className="garden-bed" role="img" aria-label={game.phase === 'ready' ? 'A garden bed' : `${records.length} of ${PLANTS} plants grown`}>{Array.from({ length: PLANTS }, (_, index) => <div key={index} style={{ '--growth': game.phase === 'ready' ? [.95, .6, .8, .4, 1, .55, .75, .35][index] : index < records.length ? 1 : index === round && game.phase === 'playing' ? .12 + typed.length / sequence.length * .7 : 0 } as CSSProperties}><Plant kind={index % 3} bloom={index < records.length || (game.phase === 'ready' && index % 2 === 0)}/><kbd>{records[index]?.label ?? (index === round && game.phase === 'playing' ? pair : '')}</kbd></div>)}</div>
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={() => { if (typed || errors) grow(false, errors, mistakes); else game.finish(); }}/>}
  </section>;
}

const fields: { key: keyof Delivery; label: string }[] = [{ key: 'recipient', label: 'Name' }, { key: 'route', label: 'Route' }, { key: 'reference', label: 'Parcel number' }];
const blank = (): Delivery => ({ recipient: '', route: '', reference: '' });
export function DispatchDesk() {
  const game = useGame('Dispatch Desk', {}), [parcels, setParcels] = useState<Delivery[]>([]), [records, setRecords] = useState<RoundRecord[]>([]), [values, setValues] = useState<Delivery>(blank), [errors, setErrors] = useState(0), [feedback, setFeedback] = useState('');
  const inputs = useRef<(HTMLInputElement | null)[]>([]), since = useRef(0), round = records.length, parcel = parcels[round];

  function start() { since.current = 0; setParcels(createDeliveries()); setRecords([]); setValues(blank()); setErrors(0); setFeedback(''); game.start(); }
  useEffect(() => { if (game.active && parcel) inputs.current.find((input, index) => input && input.value !== parcel[fields[index]!.key])?.focus({ preventScroll: true }); }, [game.active, round]);
  function record(solved: boolean) { const now = game.seconds(), rows = [...records, { label: parcel!.reference, seconds: now - since.current, errors, solved }]; since.current = now; setRecords(rows); setValues(blank()); setErrors(0); return rows; }
  function send() {
    if (!parcel || !game.active) return;
    if (!deliveryMatches(values, parcel)) {
      const index = fields.findIndex(({ key }) => values[key] !== parcel[key]); setErrors(value => value + 1);
      setFeedback(`Check the ${fields[index]!.label.toLowerCase()}. Capitals, spaces and dashes count.`); inputs.current[index]?.focus(); return;
    }
    const rows = record(true); setFeedback(rows.length < DELIVERIES ? 'Sent. Here is the next one.' : '');
    if (rows.length === DELIVERIES) game.finish();
  }
  if (game.phase === 'finished') return <TrainingReport name="Dispatch Desk" title={records.length === DELIVERIES && records.every(row => row.solved) ? 'All parcels on their way' : 'Desk closed'} unit="Parcels sent" slip={['wrong label', 'wrong labels']} total={DELIVERIES} records={records} onRestart={start}/>;
  return <section className="game">
    {game.phase === 'playing' && <><Hud items={[{ label: 'Parcel', value: `${Math.min(DELIVERIES, round + 1)} of ${DELIVERIES}` }, { label: 'Wrong labels', value: errors }]}/><RoundMarks total={DELIVERIES} results={records.map(row => row.solved)} label={`${round} of ${DELIVERIES} parcels sent`}/></>}
    <div className="game-stage dispatch-stage">
      {game.phase === 'ready' ? <GameCover art={<GameArt id="dispatch"/>} title="Copy the label, send the parcel" action="Open the desk" onAction={start}>Names, routes and numbers, as you meet them in a real form. Enter or Tab takes you to the next box, so the mouse can rest.</GameCover>
        : game.paused || !parcel ? <PauseCover onResume={game.resume}/>
        : <><div className="parcel" key={parcel.reference}><Package size={26} aria-hidden="true"/><dl>{fields.map(({ key, label }) => <div key={key}><dt>{label}</dt><dd>{parcel[key]}</dd></div>)}</dl><i aria-hidden="true"/></div>
          <form className="dispatch-form" onSubmit={event => { event.preventDefault(); send(); }}>{fields.map(({ key, label }, index) => <label key={key}><span>{label}{values[key] === parcel[key] && <Check size={18} aria-label="matches"/>}</span><CaretInput ref={input => { inputs.current[index] = input; }} aria-label={label} value={values[key]} onChange={event => setValues(value => ({ ...value, [key]: event.target.value }))} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={64} onKeyDown={event => { if (event.key === 'Enter' && index < 2) { event.preventDefault(); inputs.current[index + 1]?.focus(); } }}/></label>)}
            <p role="status" className={errors ? 'form-error' : 'quiet'}>{feedback || 'Everything has to match exactly.'}</p><button className="primary-button">Send it <ArrowRight size={18}/></button></form></>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={() => { if (values.recipient || errors) record(false); game.finish(); }} end="Close the desk"/>}
  </section>;
}
