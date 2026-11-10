import { useGameAttempt } from '../../hooks/useGameAttempt';
import { useEffect, useRef, useState } from 'react';
import { LockKeyhole, LockKeyholeOpen, ScanText } from 'lucide-react';
import { CaretInput } from '../typing/CaretInput';
import { ThemedSelect } from '../settings/ThemedSelect';
import { SessionReport } from '../results/SessionReport';
import { createSkillRound, firstDifference, type SkillKind, type SkillPrompt } from './skillRounds';

export function SkillChallenge({kind}: {kind: SkillKind}) {
  const proof = kind === 'proofreader';
  const name = proof ? 'Proofreader' : 'Symbol Vault';
  const [difficulty, setDifficulty] = useState('normal');
  const [phase, setPhase] = useState<'ready'|'playing'|'finished'>('ready');
  const [prompts, setPrompts] = useState<SkillPrompt[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [tries, setTries] = useState(0);
  const [paused, setPaused] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [records, setRecords] = useState<{target:string; solved:boolean; firstTry:boolean}[]>([]);
  const [seconds, setSeconds] = useState(0);
  const elapsed = useRef(0);
  const field = useRef<HTMLInputElement>(null);
  const prompt = prompts[index];
  const solved = records.filter(item => item.solved).length;
  const firstTry = records.filter(item => item.firstTry).length;
  const score = records.reduce((sum,item) => sum + (item.firstTry ? 100 : item.solved ? 60 : 0),0);
  function start() {
    const round = createSkillRound(kind,difficulty);
    setPrompts(round); setIndex(0); setInput(round[0]!.initial); setPhase('playing');
    setRecords([]); setAttempts(0); setTries(0); setFeedback(''); setResolved(false); setPaused(false); setSeconds(0); elapsed.current = 0;
  }
  useGameAttempt(phase, paused, name, { difficulty });
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    const started = performance.now();
    const interval = setInterval(() => setSeconds((elapsed.current + performance.now() - started)/1000),200);
    const hide = () => {if (document.hidden) setPaused(true);};
    document.addEventListener('visibilitychange',hide);
    return () => { elapsed.current += performance.now() - started; clearInterval(interval); document.removeEventListener('visibilitychange',hide); };
  },[phase,paused]);
  useEffect(() => { if (phase === 'playing' && !paused && !resolved) field.current?.focus(); },[phase,index,paused,resolved]);
  function check() {
    if (!prompt || paused || resolved || phase !== 'playing') return;
    setAttempts(value => value + 1); setTries(value => value + 1);
    const mismatch = firstDifference(input,prompt.target);
    if (mismatch === -1) {
      setRecords(values => [...values,{target:prompt.target,solved:true,firstTry:tries === 0}]);
      setFeedback(proof ? 'Repaired. Clean, accurate editing.' : 'Lock opened. Exact match.'); setResolved(true);
    } else setFeedback(`Check character ${mismatch + 1}. ${input.length !== prompt.target.length ? `The answer needs ${prompt.target.length} characters including spaces.` : 'Watch capitals, punctuation, and letter order.'}`);
  }
  function reveal() {
    if (!prompt || resolved || paused) return;
    setRecords(values => [...values,{target:prompt.target,solved:false,firstTry:false}]); setInput(prompt.target); setResolved(true); setFeedback('Answer revealed. Review the correction before continuing.');
  }
  function next() {
    if (index === prompts.length - 1) {setPhase('finished'); return;}
    const nextIndex = index + 1; setIndex(nextIndex); setInput(prompts[nextIndex]!.initial); setResolved(false); setTries(0); setFeedback('');
  }
  if (phase === 'finished') return <SessionReport gameData={{game:name, outcome: records.length >= 8 ? 'completed' : 'stopped', difficulty, seconds, attempts, score, records}} title={solved === 8 ? (proof ? 'Every detail corrected.' : 'Vault unlocked.') : 'Session complete.'} subtitle={`${name}${proof ? '' : ` · ${difficulty}`} · ${records.length} of 8 challenges completed`}
    metrics={[{label:'Score',value:score,note:'100 first try · 60 after retries'},{label:'Solved',value:`${solved}/${records.length}`,note:'without revealing the answer'},{label:'First try',value:firstTry,note:'exact on the first submission'}]}
    details={[{label:'Game',value:name},{label:'Active time',value:`${seconds.toFixed(1)} seconds`},{label:'Submissions',value:attempts},{label:'Revealed answers',value:records.length-solved},{label:'Challenges remaining',value:8-records.length},{label:'Precision',value:attempts ? `${Math.round(solved/attempts*100)}%` : '—',note:'successful submissions / all submissions'}]}
    actions={<><button className="primary-button" onClick={start}>Play again</button><button className="secondary-button" onClick={() => setPhase('ready')}>Change options</button></>}>
    <div className="report-coaching"><h2>Review your round</h2><ul className="round-review">{records.map((item,i) => <li key={i}><span>{item.solved ? '✓' : '↗'}</span><code>{item.target}</code><small>{item.firstTry ? 'First try' : item.solved ? 'Corrected' : 'Revealed'}</small></li>)}</ul>{!records.length && <p>Start a new round to complete your first challenge.</p>}</div>
  </SessionReport>;
  return <section className={`challenge-panel skill-challenge ${proof ? 'proof-game' : 'vault-game'}`}>
    <div className={`skill-emblem ${resolved ? 'unlocked' : ''}`} aria-hidden="true">{proof ? <ScanText size={30}/> : resolved ? <LockKeyholeOpen size={30}/> : <LockKeyhole size={30}/>}<i/><i/></div>
    <div className="game-options">{!proof && <ThemedSelect label="Difficulty" value={difficulty} disabled={phase === 'playing'} onChange={setDifficulty} options={[{value:'easy',label:'Easy',description:'Numbers and simple separators'},{value:'normal',label:'Normal',description:'Shift keys and mixed symbols'},{value:'hard',label:'Hard',description:'Brackets, quotes, and code patterns'}]}/>}<span>{proof ? 'Precision editing' : 'Eight locks. One vault.'} · No time limit</span></div>
    {phase === 'ready' ? <div className="challenge-stage"><h2>{proof ? 'Small edits. Sharp eyes.' : 'Precision opens every lock.'}</h2><p>{proof ? 'Repair the sentence in the input. Use arrows, Home, End, and Backspace to edit. Match the reference exactly and press Enter.' : 'Type each code exactly and press Enter. Earn 100 points on your first try, or 60 after correcting it.'}</p><button className="primary-button" onClick={start}>Start round</button></div> : <>
      <div className="challenge-hud"><span><strong>{index+1}/8</strong>{proof ? 'repair' : 'lock'}</span><span><strong>{score}</strong>points</span><span><strong>{firstTry}</strong>first try</span></div>
      <div className="lock-progress" aria-label={`${records.length} of 8 challenges completed`}>{Array.from({length:8},(_,i) => <span key={i} className={i < records.length ? records[i]?.solved ? 'complete' : 'revealed' : i === index ? 'current' : ''}/>)}</div>
      <div className="challenge-stage"><span className="eyebrow">{paused ? 'PAUSED' : proof ? 'REFERENCE SENTENCE' : 'ACCESS CODE'}</span><div className="skill-reference">{paused ? 'Take a breath.' : prompt?.target}</div><p>{paused ? 'Resume when you are ready.' : prompt?.hint}</p>
        <CaretInput ref={field} aria-label={proof ? 'Repair the sentence' : 'Access code'} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') {e.preventDefault(); check();} }} disabled={paused || resolved} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={120}/>
        <p role="status">{feedback || (proof ? 'Edit the sentence below the reference, then check your repair.' : 'Every symbol counts. Take your time.')}</p>
        {!paused && (resolved ? <button autoFocus className="primary-button" onClick={next}>{index === 7 ? 'View results' : 'Next challenge'}</button> : <div className="button-row"><button className="primary-button" onClick={check}>Check {proof ? 'repair' : 'code'}</button><button className="text-button" onClick={reveal}>Reveal & skip</button></div>)}
      </div>
      <div className="button-row"><button className="secondary-button" onClick={() => setPaused(value => !value)}>{paused ? 'Resume' : 'Pause'}</button><button className="text-button" onClick={() => setPhase('finished')}>End round</button></div>
    </>}
  </section>;
}
