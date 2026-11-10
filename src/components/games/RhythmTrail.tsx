import { useGameAttempt } from '../../hooks/useGameAttempt';
import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../../core/settingsStore';
import { Caret } from '../typing/Caret';
import { SessionReport } from '../results/SessionReport';
import { ThemedSelect } from '../settings/ThemedSelect';
import { rhythmGrade } from './skillRounds';

type Hit = { expected:string; typed:string; offset:number|null; grade:string };
export function RhythmTrail() {
  const {settings} = useSettings();
  const [tempo,setTempo] = useState(90);
  const [phase,setPhase] = useState<'ready'|'playing'|'finished'>('ready');
  const [sequence,setSequence] = useState<string[]>([]);
  const [hits,setHits] = useState<Hit[]>([]);
  const [paused,setPaused] = useState(false);
  const [focused,setFocused] = useState(false);
  const [feedback,setFeedback] = useState('The first key sets your rhythm.');
  const [elapsed,setElapsed] = useState(0);
  const [beat,setBeat] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const lastHit = useRef<number|null>(null);
  const hitsRef = useRef<Hit[]>([]);
  const activeTime = useRef(0);
  const interval = 60000 / tempo;
  const index = hits.length;
  const groupStart = Math.floor(index/6)*6;
  const correct = hits.filter(hit => hit.expected === hit.typed).length;
  const graded = hits.filter(hit => hit.offset !== null);
  const perfect = graded.filter(hit => hit.grade === 'perfect').length;
  const steady = graded.filter(hit => hit.grade === 'steady').length;
  const score = hits.reduce((sum,hit) => sum + (hit.expected === hit.typed ? hit.grade === 'perfect' ? 100 : hit.grade === 'steady' ? 60 : 20 : 0),0);
  function start() {
    const patterns = ['fjdkls','asdfjk','jfkdal','slakfj','dkjfsa'];
    setSequence(Array.from({length:4},() => patterns[Math.floor(Math.random()*patterns.length)]!).join('').split(''));
    hitsRef.current = []; setHits([]); setPaused(false); setPhase('playing'); lastHit.current = null;
    setElapsed(0); activeTime.current = 0; setFeedback('The first key sets your rhythm.'); setBeat(value => value+1);
  }
  useGameAttempt(phase, paused, "Rhythm Trail", { tempo });
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    field.current?.focus();
    const started = performance.now();
    const timer = setInterval(() => setElapsed((activeTime.current + performance.now()-started)/1000),200);
    const hide = () => {if (document.hidden) setPaused(true);};
    document.addEventListener('visibilitychange',hide);
    return () => {activeTime.current += performance.now()-started; clearInterval(timer); document.removeEventListener('visibilitychange',hide); lastHit.current = null;};
  },[phase,paused]);
  function type(key:string) {
    if (phase !== 'playing' || paused || hitsRef.current.length >= sequence.length) return;
    const now = performance.now();
    const offset = lastHit.current === null ? null : now-lastHit.current-interval;
    if (lastHit.current === null) setBeat(value => value+1);
    lastHit.current = now;
    const expected = sequence[hitsRef.current.length]!;
    const grade = offset === null ? 'anchor' : rhythmGrade(offset,interval);
    const next = [...hitsRef.current,{expected,typed:key,offset,grade}]; hitsRef.current = next; setHits(next);
    setFeedback(key !== expected ? `That was ${expected}. Relax and follow the next key.` : grade === 'anchor' ? 'Rhythm set. One key per beat.' : grade === 'perfect' ? 'On beat. Keep that rhythm.' : grade === 'steady' ? 'Steady. Keep it even.' : `${offset! < 0 ? 'A little early' : 'A little late'}. Follow the pulse.`);
    if (next.length === sequence.length) setPhase('finished');
  }
  if (phase === 'finished') return <SessionReport gameData={{game:'Rhythm Trail', outcome: hits.length >= sequence.length ? 'completed' : 'stopped', tempo, sequence, hits, elapsed, score}} title="Your rhythm, measured." subtitle={`Rhythm Trail · ${tempo} beats per minute`}
    metrics={[{label:'Score',value:score,note:'accurate, on-beat keys earn more'},{label:'Key accuracy',value:`${hits.length ? Math.round(correct/hits.length*100) : 0}%`,note:`${correct} correct out of ${hits.length}`},{label:'On beat',value:graded.length ? `${Math.round((perfect+steady)/graded.length*100)}%` : '—',note:'within 35% of the beat interval'}]}
    details={[{label:'Keys played',value:`${hits.length}/24`},{label:'Active time',value:`${elapsed.toFixed(1)} seconds`},{label:'Target interval',value:`${Math.round(interval)} ms`},{label:'Perfect intervals',value:perfect,note:'within 15% of target'},{label:'Steady intervals',value:steady},{label:'Average timing error',value:graded.length ? `${Math.round(graded.reduce((sum,hit) => sum+Math.abs(hit.offset!),0)/graded.length)} ms` : '—'}]}
    actions={<><button className="primary-button" onClick={start}>Play again</button><button className="secondary-button" onClick={() => setPhase('ready')}>Change tempo</button></>}>
    <div className="report-coaching"><h2>{graded.length && (perfect+steady)/graded.length >= .8 ? 'A steady foundation' : 'Slow down to find your rhythm'}</h2><p>{graded.length && (perfect+steady)/graded.length >= .8 ? 'Try the next tempo while keeping your hands relaxed.' : 'Watch the pulse and aim for even gaps between keys. The first key after a pause sets a new rhythm and is excluded from timing scores.'}</p><div className="rhythm-review" aria-label="Timing for each key">{hits.map((hit,i) => <span key={i} title={`${hit.expected}: ${hit.expected !== hit.typed ? 'wrong key' : hit.grade}${hit.offset === null ? '' : ` (${Math.round(hit.offset)} ms)`}`} className={hit.expected !== hit.typed ? 'miss' : hit.grade}>{hit.expected}</span>)}</div></div>
  </SessionReport>;
  return <section className="challenge-panel">
    <div className="game-options"><ThemedSelect label="Tempo" value={String(tempo)} disabled={phase === 'playing'} onChange={value => setTempo(Number(value))} options={[{value:'60',label:'60 BPM',description:'One key each second'},{value:'90',label:'90 BPM',description:'A steady intermediate rhythm'},{value:'120',label:'120 BPM',description:'Two keys each second'}]}/><span>24 keys · Accuracy + cadence</span></div>
    {phase === 'ready' ? <div className="challenge-stage"><h2>Find your steady beat.</h2><p>Type the six displayed keys in order, one per pulse. Your first key sets the rhythm. Four phrases make a trail; timing and accuracy both earn points.</p><button className="primary-button" onClick={start}>Start trail</button></div> : <>
    <div className="challenge-hud"><span><strong>{index}/24</strong>keys</span><span><strong>{score}</strong>points</span><span><strong>{tempo}</strong>BPM</span></div>
    <div className="challenge-stage"><div key={beat} className={`rhythm-pulse ${paused ? 'paused' : ''}`} style={{animationDuration:`${interval}ms`}} aria-hidden="true"/><span className="eyebrow">{paused ? 'PAUSED' : `PHRASE ${Math.floor(index/6)+1} OF 4`}</span>
      <div className="rhythm-phrase" data-typing-area style={{fontFamily:settings.fontFamily === 'mono' ? "'JetBrains Mono', monospace" : 'Inter, sans-serif'}}>
        <span data-typing-content>{sequence.slice(groupStart,groupStart+6).map((key,i) => <span key={i} data-rhythm-char={i} className={groupStart+i < index ? hits[groupStart+i]?.typed === key ? 'correct' : 'incorrect' : ''}>{key}</span>)}</span>
        <Caret key={groupStart} targetSelector={`[data-rhythm-char="${index%6}"]`} isActive={focused && !paused} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness}/>
      </div>
      <input ref={field} className="rhythm-input" aria-label="Rhythm keys" placeholder={paused ? 'Paused' : 'Type the displayed keys here'} value="" disabled={paused} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyDown={e => {if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.nativeEvent.isComposing) {e.preventDefault(); type(e.key);}}} onChange={e => {for (const key of e.target.value) type(key);}}/>
      <p role="status">{paused ? 'Resume to set a fresh rhythm.' : feedback}</p>
    </div>
    <div className="button-row"><button className="secondary-button" onClick={() => {setPaused(value => !value); setBeat(value => value+1);}}>{paused ? 'Resume' : 'Pause'}</button><button className="text-button" onClick={() => setPhase('finished')}>End trail</button></div>
    </>}
  </section>;
}
