import { useGameAttempt } from '../../hooks/useGameAttempt';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ThemedSelect } from '../settings/ThemedSelect';
import { CaretInput } from '../typing/CaretInput';
import { SessionReport } from '../results/SessionReport';
import { WORD_LIST } from '../../data/words';
import { Flag, Sparkles } from 'lucide-react';

export function WordChallenge({ memory }: { memory: boolean }) {
  const [duration, setDuration] = useState(60);
  const [difficulty, setDifficulty] = useState('normal');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [paused, setPaused] = useState(false);
  const [remaining, setRemaining] = useState(60);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [target, setTarget] = useState('');
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const deadline = useRef(0);
  const pauseStarted = useRef(0);
  const bestKey = `th-game-${memory ? 'memory' : 'sprint'}-${difficulty}-${duration}`;
  const [best, setBest] = useState(0);
  const pool = useMemo(() => WORD_LIST.filter(word => difficulty === 'easy' ? word.length <= 4 : difficulty === 'hard' ? word.length >= 7 : word.length >= 4 && word.length <= 7), [difficulty]);
  useGameAttempt(phase, paused, "Word Quest", { memory, difficulty, duration });
  useEffect(() => { setBest(Number(localStorage.getItem(bestKey)) || 0); }, [bestKey]);
  function next() {
    setTarget(pool[Math.floor(Math.random() * pool.length)] ?? 'typing');
    setInput(''); setPreview(memory);
  }
  function start() {
    setScore(0); setStreak(0); setLongestStreak(0); setMistakes([]); setAttempts(0); setCorrect(0); setFeedback(''); setPaused(false);
    setActiveSeconds(0); setRemaining(duration); deadline.current = performance.now() + duration * 1000;
    setPhase('playing'); next();
  }
  function pause() {
    if (!paused) pauseStarted.current = performance.now();
    else deadline.current += performance.now() - pauseStarted.current;
    setPaused(value => !value);
  }
  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    const interval = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) { setActiveSeconds(duration); setPhase('finished'); }
    }, 100);
    const hidden = () => { if (document.hidden) { pauseStarted.current = performance.now(); setPaused(true); } };
    document.addEventListener('visibilitychange', hidden);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', hidden); };
  }, [phase, paused]);
  useEffect(() => {
    if (!preview || paused || phase !== 'playing') return;
    const timeout = setTimeout(() => setPreview(false), difficulty === 'hard' ? 900 : difficulty === 'easy' ? 2200 : 1500);
    return () => clearTimeout(timeout);
  }, [preview, target, paused, phase, difficulty]);
  useEffect(() => { if (phase === 'playing' && !paused && !preview) field.current?.focus(); }, [phase, paused, preview, target]);
  useEffect(() => {
    if (phase === 'finished' && score > best) { setBest(score); localStorage.setItem(bestKey, String(score)); }
  }, [phase, score, best, bestKey]);
  function submit() {
    if (phase !== 'playing' || paused || preview || !input.trim()) return;
    if (performance.now() >= deadline.current) { setActiveSeconds(duration); setPhase('finished'); return; }
    const match = input.trim() === target;
    setAttempts(value => value + 1);
    if (match) { setScore(value => value + 10 + Math.min(streak, 10) * 2); setCorrect(value => value + 1); setStreak(value => value + 1); setLongestStreak(value => Math.max(value, streak + 1)); }
    else { setStreak(0); setMistakes(values => [...values, target]); }
    setFeedback(match ? 'Correct. Keep your rhythm.' : `The word was “${target}”. Start a new streak.`);
    next();
  }
  if (phase === 'finished') return <SessionReport gameData={{ game:'Word Quest', outcome: activeSeconds >= duration ? 'completed' : 'stopped', memory, difficulty, duration, activeSeconds, score, longestStreak, attempts, correct, mistakes }} title="Round complete." subtitle={`${memory ? 'Word Quest · Recall' : 'Word Quest · Sprint'} · ${difficulty} · ${duration}-second round`}
    metrics={[{label:'Score',value:score,note:'points earned'},{label:'Accuracy',value:`${attempts ? Math.round(correct / attempts * 100) : 0}%`,note:'correct submitted words'},{label:'Best streak',value:longestStreak,note:'consecutive words'}]}
    details={[{label:'Game',value:memory ? 'Word Quest · Recall' : 'Word Quest · Sprint'},{label:'Difficulty',value:difficulty},{label:'Round limit',value:`${duration} seconds`},{label:'Active time',value:`${activeSeconds.toFixed(1)} seconds`},{label:'Words attempted',value:attempts},{label:'Correct words',value:correct},{label:'Incorrect words',value:attempts-correct},{label:'Personal best',value:best,note:'stored on this device'},{label:'Scoring',value:'10 + streak bonus',note:'up to 30 points per word'}]}
    actions={<><button className="primary-button" onClick={start}>Play again</button><button className="secondary-button" onClick={() => setPhase('ready')}>Change options</button></>}>
      <div className="report-coaching"><h2>{mistakes.length ? 'Words to revisit' : 'Keep your rhythm'}</h2><p>{mistakes.length ? [...new Set(mistakes)].slice(-12).join(' · ') : 'Try a longer round or a higher difficulty for your next challenge.'}</p></div>
    </SessionReport>;
  return <section className="challenge-panel">
    <div className="game-options"><ThemedSelect label="Difficulty" disabled={phase === 'playing'} value={difficulty} onChange={value => {setPhase('ready');setDifficulty(value);}} options={[{value:'easy',label:'Easy',description:'Short words'},{value:'normal',label:'Normal',description:'Everyday words'},{value:'hard',label:'Hard',description:'Longer words'}]}/><ThemedSelect label="Round" disabled={phase === 'playing'} value={String(duration)} onChange={value => {setPhase('ready');setDuration(Number(value));}} options={[30,60,90].map(value => ({value:String(value),label:`${value} seconds`}))}/><span>Best · {best}</span></div>
    <div className="challenge-hud"><span><strong>{score}</strong> points</span><span><strong>{phase === 'ready' ? duration : remaining}</strong> seconds</span><span><strong>{streak}</strong> streak</span></div>
    <div className="quest-trail" aria-label={`${Math.min(streak,10)} of 10 streak milestones`}><div className="quest-track"/><div className="quest-traveler" style={{left:`${5+Math.min(streak,10)*9}%`}}><Sparkles size={18}/></div>{[0,2,4,6,8,10].map(value=><span key={value} className={streak>=value?'passed':''}><i/>{value===10?<Flag size={12}/>:value}</span>)}</div>
    {phase === 'ready' ? <div className="challenge-stage"><h2>{memory ? 'Look. Remember. Type.' : 'Find your fastest rhythm.'}</h2><p>{memory ? 'Remember each word, then type it after it disappears.' : 'Type each word and press Space or Enter. Build a streak for bonus points.'}</p><button className="primary-button" onClick={start}>Start round</button></div> : <>
      <div className="challenge-stage"><span className="eyebrow">{paused ? 'PAUSED' : preview ? 'REMEMBER THIS WORD' : memory ? 'TYPE FROM MEMORY' : 'TYPE THE WORD'}</span><h2 key={target} className="challenge-word quest-word">{paused ? 'Take a breath.' : memory && !preview ? '• • • • •' : target}</h2><CaretInput ref={field} aria-label="Your word" disabled={paused || preview} value={input} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} maxLength={24} placeholder={preview ? 'Look closely…' : 'Type here…'} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); submit(); } }} /><p role="status">{feedback || 'Accuracy first. Speed follows.'}</p></div>
      <div className="button-row"><button className="secondary-button" onClick={pause}>{paused ? 'Resume' : 'Pause'}</button><button className="text-button" onClick={() => { setActiveSeconds(Math.min(duration, Math.max(0, duration - (deadline.current - (paused ? pauseStarted.current : performance.now())) / 1000))); setPhase('finished'); }}>End round</button></div>
    </>}
  </section>;
}

