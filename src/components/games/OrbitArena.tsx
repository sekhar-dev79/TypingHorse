import { useGameAttempt } from '../../hooks/useGameAttempt';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Heart, Pause, Play, RotateCcw, Shield } from 'lucide-react';
import { ThemedSelect } from '../settings/ThemedSelect';
import { GameWord } from './GameWord';
import { SessionReport } from '../results/SessionReport';
import { fingerFor, keyLabel } from '../../utils/fingerGuide';
import { WORD_LIST } from '../../data/words';

type Mode='words'|'letters'|'grid';
type Target={id:number;word:string;typed:string;angle:number;radius:number;lane:number;life:number};
const modes=[{id:'words',title:'Word blaster',help:'Type incoming words before they reach your station.'},{id:'letters',title:'Key defender',help:'Intercept single keys as they spiral toward the core.'},{id:'grid',title:'Signal grid',help:'Type the word on a signal before it fades away.'}] as const;
export function OrbitArena() {
  const [mode,setMode]=useState<Mode>('letters');
  const [difficulty,setDifficulty]=useState('easy');
  const [keySet,setKeySet]=useState('home');
  const [shot,setShot]=useState<{x:number;y:number;id:number}|null>(null);
  const [phase,setPhase]=useState<'ready'|'playing'|'finished'>('ready');
  const [paused,setPaused]=useState(false);
  const [focused,setFocused]=useState(false);
  const [targets,setTargets]=useState<Target[]>([]);
  const [score,setScore]=useState(0);
  const [lives,setLives]=useState(5);
  const [remaining,setRemaining]=useState(60);
  const [feedback,setFeedback]=useState('');
  const [burst,setBurst]=useState(0);
  const input=useRef<HTMLInputElement>(null);
  const game=useRef({targets:[] as Target[],elapsed:0,spawn:0,id:0,score:0,lives:5,keys:0,errors:0,cleared:0,streak:0,bestStreak:0,locked:0});
  const currentMode=modes.find(item=>item.id===mode)!;
  const speed=difficulty==='easy' ? 6 : difficulty==='hard' ? 11 : 8;
  const pool = useMemo(() => WORD_LIST.filter(word => word.length > 2 && word.length <= (difficulty === 'hard' ? 7 : 5)), [difficulty]);
  function start() {
    game.current={targets:[],elapsed:0,spawn:10,id:0,score:0,lives:5,keys:0,errors:0,cleared:0,streak:0,bestStreak:0,locked:0};
    setShot(null);setTargets([]);setScore(0);setLives(5);setRemaining(60);setPaused(false);setFeedback('Type a target to lock on.');setPhase('playing');
  }
  useGameAttempt(phase, paused, "Keyboard Defender", { mode, difficulty, keySet });
  useEffect(()=>{
    if (phase!=='playing'||paused) return;
    input.current?.focus({preventScroll:true});
    let frame=0,previous=performance.now(),painted=0;
    const loop=(now:number)=>{
      const dt=Math.min(.1,(now-previous)/1000);previous=now;
      const run=game.current;run.elapsed+=dt;run.spawn+=dt;
      const spawnEvery=difficulty==='easy'?2.6:difficulty==='hard'?1.5:2;
      if(run.spawn>=spawnEvery&&run.targets.length<5){
        run.spawn=0; const id=++run.id;
        const keys=keySet==='home'?'asdfghjkl;':keySet==='upper'?'qwertyuiop':keySet==='lower'?'zxcvbnm':'abcdefghijklmnopqrstuvwxyz';
        const word=mode==='letters'?keys[Math.floor(Math.random()*keys.length)]!:pool[Math.floor(Math.random()*pool.length)]!;
        const used=run.targets.map(target=>target.lane);let lane=Math.floor(Math.random()*9);while(used.includes(lane))lane=(lane+1)%9;
        run.targets.push({id,word,typed:'',angle:id*2.399,radius:42,lane,life:mode==='grid'?(difficulty==='hard'?4:7):20});
      }
      for(const target of run.targets){target.radius-=dt*speed/2;target.angle+=dt*(mode==='letters'?.2:.045);target.life-=dt;}
      const expired=run.targets.filter(target=>mode==='grid'?target.life<=0:target.radius<=7);
      if(expired.length){run.lives=Math.max(0,run.lives-expired.length);run.streak=0;run.targets=run.targets.filter(target=>!expired.includes(target));if(expired.some(target=>target.id===run.locked))run.locked=0;setLives(run.lives);setFeedback('Signal lost. Find your next target.');}
      // Cap React commits on high-refresh displays. Caret animation stays independent.
      if (now-painted >= 1000/30) { setTargets(run.targets.map(target=>({...target}))); setRemaining(Math.max(0,Math.ceil(60-run.elapsed))); painted=now; }
      if(run.elapsed>=60||run.lives<=0){setPhase('finished');return;}
      frame=requestAnimationFrame(loop);
    };
    frame=requestAnimationFrame(loop);
    const pause=()=>setPaused(true);
    const hidden=()=>{if(document.hidden)pause();};
    const observer=new MutationObserver(()=>{if(document.querySelector('.app-header [role="dialog"]'))pause();});const header=document.querySelector('.app-header');if(header)observer.observe(header,{childList:true,subtree:true});
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hidden);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hidden);};
  },[phase,paused,mode,difficulty,speed,pool,keySet]);
  function type(key:string){
    if(phase!=='playing'||paused)return;
    const run=game.current;
    if(key==='Backspace'){const target=run.targets.find(target=>target.id===run.locked);if(target){target.typed=target.typed.slice(0,-1);if(!target.typed)run.locked=0;}return;}
    if(key.length!==1)return;
    run.keys++;
    let target=run.targets.find(target=>target.id===run.locked);
    if(!target)target=[...run.targets].sort((a,b)=>a.radius-b.radius).find(target=>target.word.startsWith(key));
    if(!target||target.word[target.typed.length]!==key){run.errors++;run.streak=0;setFeedback('Check the next letter. Accuracy protects your streak.');return;}
    run.locked=target.id;target.typed+=key;
    if(target.typed===target.word){setShot({x:50+Math.cos(target.angle)*target.radius,y:50+Math.sin(target.angle)*target.radius,id:target.id});run.score+=target.word.length*10+Math.min(run.streak,10)*5;run.cleared++;run.streak++;run.bestStreak=Math.max(run.bestStreak,run.streak);run.targets=run.targets.filter(item=>item.id!==target!.id);run.locked=0;setScore(run.score);setBurst(value=>value+1);setFeedback(`${run.streak} cleared in a row. Keep going.`);}
    setTargets(run.targets.map(target=>({...target})));
  }
  const stats=game.current;
  if(phase==='finished')return <SessionReport gameData={{game:'Keyboard Defender', outcome: lives <= 0 ? 'failed' : stats.elapsed >= 60 ? 'completed' : 'stopped', mode, difficulty, keySet, score, lives, stats: {...stats}}} title={stats.elapsed>=60&&lives>0?'Station secured.':lives<=0?'A new mission awaits.':'Mission complete.'} subtitle={`Keyboard Defender · ${currentMode.title} · ${difficulty}${mode==='letters'?' · '+(keySet==='all'?'all letters':keySet+' row'):''}`}
    metrics={[{label:'Score',value:score,note:'letters + streak bonuses'},{label:'Accuracy',value:stats.keys?`${Math.round((stats.keys-stats.errors)/stats.keys*100)}%`:'—',note:'correct keys / attempted keys'},{label:'Best streak',value:stats.bestStreak,note:'targets intercepted'}]}
    details={[{label:'Targets cleared',value:stats.cleared},{label:'Active time',value:`${Math.min(60,stats.elapsed).toFixed(1)}s`},{label:'Key attempts',value:stats.keys},{label:'Incorrect keys',value:stats.errors},{label:'Shields remaining',value:lives},{label:'Mode',value:currentMode.title}]}
    actions={<><button className="primary-button" onClick={start}><RotateCcw size={15}/> Play again</button><button className="secondary-button" onClick={()=>setPhase('ready')}>Mission setup</button></>}/>;
  return <section className="orbit-game">
    <div className="mission-setup"><div className="mode-tabs" role="group" aria-label="Arena mode">{modes.map(item=><button key={item.id} disabled={phase==='playing'} aria-pressed={mode===item.id} onClick={()=>setMode(item.id)}>{item.title}</button>)}</div>{mode==='letters'&&<ThemedSelect label="Keys" value={keySet} disabled={phase==='playing'} onChange={setKeySet} options={[{value:'home',label:'Home row'},{value:'upper',label:'Upper row'},{value:'lower',label:'Lower row'},{value:'all',label:'All letters'}]}/>}<ThemedSelect label="Difficulty" value={difficulty} disabled={phase==='playing'} onChange={setDifficulty} options={[{value:'easy',label:'Easy',description:'Slower approach, shorter words'},{value:'normal',label:'Normal',description:'Balanced pace and challenge'},{value:'hard',label:'Hard',description:'Faster signals, longer words'}]}/></div>
    <div className="orbit-hud"><span><small>SCORE</small><strong>{score.toLocaleString()}</strong></span><span><small>MISSION</small><strong>{remaining}<small>s</small></strong></span><span className="shield-health" aria-label={`${lives} shields remaining`}>{Array.from({length:5},(_,i)=><Heart key={i} size={15} fill={i<lives?'currentColor':'none'} opacity={i<lives?1:.2}/>)}</span></div>
    <div className={`orbit-board ${mode==='grid'?'signal-board':''}`} data-playing={phase==='playing'&&!paused}>
      <div className="orbit-rings" aria-hidden="true"><i/><i/><i/></div><div className="orbit-core" key={burst} aria-hidden="true"><Shield size={24}/>{burst>0&&<i className="core-burst"/>}</div>
      {shot&&mode!=='grid'&&<svg key={shot.id} className="defense-beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="50" y1="50" x2={shot.x} y2={shot.y}/><circle cx={shot.x} cy={shot.y} r="3"/></svg>}
      {mode==='grid'&&<div className="signal-cells" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i}/>)}</div>}
      {phase==='playing'&&!paused&&targets.map(target=><div key={target.id} className={`orbit-target ${stats.locked===target.id?'locked':''}`} style={{left:`${mode==='grid'?17+(target.lane%3)*33:50+Math.cos(target.angle)*target.radius}%`,top:`${mode==='grid'?17+Math.floor(target.lane/3)*33:50+Math.sin(target.angle)*target.radius}%`}}><svg className="defense-ship" viewBox="0 0 40 24" aria-hidden="true"><path d="m20 2 7 11 10 4-7 5-10-5-10 5-7-5 10-4Z" fill="currentColor"/><path d="m20 8 4 6h-8Z" fill="var(--th-background)"/></svg><GameWord word={target.word} typed={target.typed} active={focused&&stats.locked===target.id}/>{mode==='grid'&&<span className="signal-life" style={{transform:`scaleX(${target.life/(difficulty==='hard'?4:7)})`}}/>}</div>)}
      {phase==='ready'?<div className="mission-cover"><Crosshair size={30}/><p className="eyebrow">60-SECOND MISSION</p><h2>{currentMode.title}</h2><p>{currentMode.help} Five shields. One station.</p><button className="primary-button" onClick={start}><Play size={16}/> Launch mission</button></div>:paused?<div className="mission-cover"><Pause size={28}/><h2>Mission paused</h2><p>Your station is safe. Continue when you’re ready.</p><button className="primary-button" onClick={()=>setPaused(false)}><Play size={16}/> Resume mission</button></div>:null}
    </div>
    {phase==='playing'&&<div className="orbit-controls"><input ref={input} aria-label="Arena typing input" value="" disabled={paused} placeholder="Type a target here…" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onPaste={event=>event.preventDefault()} onKeyDown={event=>{if(event.repeat){event.preventDefault();return;}if(event.ctrlKey||event.metaKey||event.altKey||event.nativeEvent.isComposing)return;if(event.key.length===1||event.key==='Backspace'){event.preventDefault();type(event.key);}}} onChange={event=>{if(event.target.value.length===1)type(event.target.value);}}/><button className="icon-button" aria-label={paused?'Resume mission':'Pause mission'} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button><button className="text-button" onClick={()=>setPhase('finished')}>End</button></div>}
    {mode==='letters'&&phase==='playing'&&!paused&&targets.length>0&&<p className="defense-hint">Next: <kbd>{keyLabel(targets[0]!.word)}</kbd> · {fingerFor(targets[0]!.word)}</p>}
    <p className="mission-feedback" role="status">{phase==='ready'?'Type to lock on · Backspace to undo · Pause at any time':!focused&&!paused?'Click the input to regain control.':feedback}</p>
  </section>;
}

