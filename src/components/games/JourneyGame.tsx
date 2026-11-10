import { useEffect, useMemo, useRef, useState } from 'react';
import { KingdomScene } from './GameVisuals';
export { Car, KingdomScene } from './GameVisuals';
import { LockKeyhole, Pause, Play, RotateCcw, Sparkles, Check, ArrowRight } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';
import { useGameAttempt } from '../../hooks/useGameAttempt';
import { keyLabel } from '../../utils/fingerGuide';
import { TypingPassage } from './TypingPassage';
import { SessionReport } from '../results/SessionReport';
import { advanceJourney, journeyAccuracy, journeyPassed, newJourneyRun, worlds, worldUnlocked } from './journeyRules';
import './journey.css';

export function JourneyGame() {
  const {user,progress}=useAccount();
  const [course,setCourse]=useState(0),[phase,setPhase]=useState<'ready'|'playing'|'finished'>('ready');
  const [paused,setPaused]=useState(false),[checkpoint,setCheckpoint]=useState(false),[feedback,setFeedback]=useState('');
  const [localWins,setLocalWins]=useState<number[]>([]),[,paint]=useState(0);
  const run=useRef(newJourneyRun()),started=useRef<number|null>(null);
  const continueButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if((checkpoint||paused)&&!document.querySelector('[role="dialog"]'))continueButton.current?.focus({preventScroll:true});},[checkpoint,paused]);
  const storageKey=`th-kingdom-v1-${user?.id??'guest'}`;
  useEffect(()=>{try{const saved:unknown=JSON.parse(localStorage.getItem(storageKey)??'[]');setLocalWins(Array.isArray(saved)?saved.filter((n):n is number=>Number.isInteger(n)&&n>=0&&n<worlds.length):[]);}catch{setLocalWins([]);}setPhase('ready');setCourse(0);run.current=newJourneyRun();},[storageKey]);
  const wins=useMemo(()=>new Set([...localWins,...progress.sessions.filter(s=>s.data.game==='Kingdom Trail'&&s.data.passed===true).map(s=>Number((s.data.configuration as {world?:number})?.world))]),[localWins,progress.sessions]);
  const world=worlds[course]!, prompts=world.missions,total=prompts.reduce((sum,p)=>sum+p.length,0);
  const active=phase==='playing'&&!paused&&!checkpoint;
  useGameAttempt(phase,paused||checkpoint,'Kingdom Trail',{configuration:{world:course,course:world.name,accuracyTarget:95}});
  function sync(){if(started.current!==null){const now=performance.now();run.current.elapsed+=(now-started.current)/1000;started.current=now;}}
  useEffect(()=>{
    if(!active)return;started.current=performance.now();
    const timer=setInterval(()=>{sync();const s=run.current;if(s.elapsed>=(s.samples[s.samples.length-1]?.seconds??0)+1)s.samples.push({seconds:s.elapsed,wpm:s.correct/5/Math.max(.01,s.elapsed/60),accuracy:journeyAccuracy(s)});if(s.samples.length>300)s.samples.splice(1,1);paint(v=>v+1);},250);
    const pause=()=>setPaused(true),hidden=()=>{if(document.hidden)pause();};
    const observer=new MutationObserver(()=>{if(document.querySelector('[role="dialog"]'))pause();});const header=document.querySelector('.app-header');if(header)observer.observe(header,{childList:true,subtree:true});
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hidden);
    return()=>{sync();started.current=null;clearInterval(timer);observer.disconnect();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hidden);};
  },[active]);
  function start(){run.current=newJourneyRun();setCheckpoint(false);setPaused(false);setFeedback('');setPhase('playing');}
  function finish(){sync();started.current=null;if(journeyPassed(run.current,prompts)){const next=[...new Set([...wins,course])].filter(Number.isInteger);setLocalWins(next);try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{/* Signed-in session history also keeps mastery. */}}setPhase('finished');}
  function type(key:string){if(!active)return;sync();const previous=run.current.index;const ok=advanceJourney(run.current,prompts,key);setFeedback(ok?'':'Try the highlighted character. Take your time.');if(run.current.index===prompts.length)finish();else if(run.current.index!==previous)setCheckpoint(true);paint(v=>v+1);}
  const s=run.current,accuracy=journeyAccuracy(s),passed=journeyPassed(s,prompts),wpm=s.correct/5/Math.max(.01,s.elapsed/60);
  const mission=Math.min(prompts.length-1,checkpoint?s.index-1:s.index),prompt=prompts[mission]!;
  if(phase==='finished')return <SessionReport title={passed?`${world.name} restored!`:'Keep exploring. You are learning.'} subtitle={`Kingdom Trail · ${world.name}`} gameData={{game:'Kingdom Trail',configuration:{world:course,course:world.name,accuracyTarget:95},passed,outcome:s.index===prompts.length?'completed':'stopped',activeSeconds:s.elapsed,wpm,accuracy,score:Math.round(s.correct*10*accuracy/100),keyStats:Object.entries(s.keyAttempts).map(([key,attempts])=>({key,attempts,errors:s.mistakes[key]??0})),timeline:s.samples}}
    metrics={[{label:'Accuracy',value:`${accuracy.toFixed(1)}%`,note:'95% unlocks the next world'},{label:'Missions',value:`${s.index}/4`},{label:'Active time',value:`${s.elapsed.toFixed(1)}s`,note:'reading breaks excluded'}]}
    details={[{label:'Correct characters',value:s.correct},{label:'Incorrect keys',value:s.errors},{label:'Typing speed',value:Math.round(wpm)},{label:'World mastery',value:passed?'Earned':'Complete all four missions at 95% accuracy'}]}
    actions={<><button className="primary-button" onClick={start}><RotateCcw size={15}/> Try again</button>{passed&&course<worlds.length-1&&<button className="primary-button" onClick={()=>{setCourse(course+1);setPhase('ready');run.current=newJourneyRun();}}>Next world <ArrowRight size={15}/></button>}<button className="secondary-button" onClick={()=>{setPhase('ready');run.current=newJourneyRun();}}>World map</button></>}>
    <div className="journey-review"><h2>{passed?'A new path is open.':'Your next practice goal'}</h2><p>{s.errors?Object.entries(s.mistakes).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([key,errors])=>`${keyLabel(key)}: ${errors} misses`).join(' · '):'Keep your hands relaxed and return to the home row after each reach.'}</p></div>
  </SessionReport>;
  return <section className="journey-game kingdom-game" data-phase={phase}>
    {phase==='ready'&&<div className="journey-setup"><div className="world-map-heading"><strong>World map</strong><span>{wins.size} of {worlds.length} restored</span></div><div className="world-picker" role="group" aria-label="Adventure worlds">{worlds.map((w,i)=><button key={w.name} disabled={!worldUnlocked(i,wins)} aria-pressed={course===i} onClick={()=>setCourse(i)}><span>{worldUnlocked(i,wins)?wins.has(i)?'✓':i+1:<LockKeyhole size={13}/>}</span>{w.name}</button>)}</div></div>}
    {phase==='playing'&&<div className="journey-hud"><span><small>{world.name.toUpperCase()}</small><strong>Mission {mission+1} / 4</strong></span><span><small>ACCURACY · GOAL 95%</small><strong>{accuracy.toFixed(0)}%</strong></span></div>}
    <KingdomScene progress={s.correct/total} scene={world.scene} active={active}/>
    {phase==='playing'&&<ol className="kingdom-missions">{['Find the keys','Build connections','Open the path','Final challenge'].map((name,i)=><li key={name} data-complete={s.index>i} data-active={phase==='playing'&&mission===i}><span>{s.index>i?<Check size={13}/>:i+1}</span>{name}</li>)}</ol>}
    {phase==='ready'?<div className="journey-intro"><span className="eyebrow">{world.skill}</span><h2>{world.name}</h2><p>Four short missions, at your pace. Reach 95% accuracy to unlock the next world.</p><div className="kingdom-first-mission"><small>YOUR FIRST MISSION</small><p>{prompts[0]}</p></div><button className="primary-button" onClick={start}><Sparkles size={16}/> Begin adventure</button></div>:checkpoint?<div className="kingdom-checkpoint" role="status"><Check size={26}/><h2>Landmark {s.index} restored.</h2><p>{accuracy.toFixed(1)}% accuracy · Next: {['Find the keys','Build connections','Open the path','Final challenge'][s.index]}</p><p className="checkpoint-preview">{prompts[s.index]}</p><button ref={continueButton} className="primary-button" onClick={()=>{setCheckpoint(false);setPaused(false);setFeedback('');}}>Mission {s.index+1}: continue <ArrowRight size={15}/></button></div>:paused?<div className="journey-intro"><Pause/><h2>Adventure paused</h2><button ref={continueButton} className="primary-button" onClick={()=>setPaused(false)}><Play size={16}/> Resume</button></div>:<TypingPassage guide key={`${course}-${mission}`} text={prompt} offset={s.offset} enabled={active} onKey={type} feedback={feedback} label={`${['Find the keys','Build connections','Open the path','Final challenge'][mission]}`}/>}
    {phase==='playing'&&<div className="journey-actions"><progress value={s.correct} max={total} aria-label="World completion"/>{!checkpoint&&!paused&&<button className="secondary-button" onClick={()=>setPaused(!paused)}>{paused?'Resume':'Pause'}</button>}<button className="text-button" onClick={finish}>End adventure</button></div>}
  </section>;
}

