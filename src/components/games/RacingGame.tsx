import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Flag, Pause, Play, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAccount } from '../../hooks/useAccount';
import { useGameAttempt } from '../../hooks/useGameAttempt';
import { ThemedSelect } from '../settings/ThemedSelect';
import { SessionReport } from '../results/SessionReport';
import { Car } from './GameVisuals';
import { TypingPassage } from './TypingPassage';
import { advanceJourney, journeyAccuracy, newJourneyRun, rivalProgress } from './journeyRules';
import { defaultRaceSettings, raceBucket, raceOrder, raceText, type RaceRound, type RaceSettings, type RaceUpdate } from './raceRules';
import { emptyRoom, RaceRoom, type RoomState } from './raceRoom';
import './racing.css';

type Phase='setup'|'lobby'|'countdown'|'playing'|'finished';
type PlayMode='solo'|'online'|'friends';
const inviteCode=()=>/^#race=([A-F0-9]{12})$/i.exec(window.location.hash)?.[1]?.toUpperCase()??'';
const settingLabel=(s:RaceSettings)=>`${s.format} · ${s.content} · ${s.length}${s.format==='characters'?' characters':' words'}`;

export function RacingGame() {
  const {user}=useAccount();
  const [mode,setMode]=useState<PlayMode>(()=>inviteCode()?'friends':'solo');
  const [settings,setSettings]=useState<RaceSettings>(defaultRaceSettings);
  const [pace,setPace]=useState('30'), [alias,setAlias]=useState(String(user?.user_metadata?.username??'Guest driver').slice(0,24));
  const [roomCode,setRoomCode]=useState(inviteCode), [copyStatus,setCopyStatus]=useState('');
  const [phase,setPhase]=useState<Phase>('setup'), [paused,setPaused]=useState(false),[feedback,setFeedback]=useState('');
  const [round,setRound]=useState<RaceRound|null>(null),[roomState,setRoomState]=useState<RoomState>({...emptyRoom});
  const [clock,setClock]=useState(Date.now());
  const resumeButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(paused&&!document.querySelector('[role="dialog"]'))resumeButton.current?.focus({preventScroll:true});},[paused]);
  const id=useRef(crypto.randomUUID()), room=useRef<RaceRoom|null>(null), run=useRef(newJourneyRun());
  const seenRound=useRef(''), sequence=useRef(0), finished=useRef(false), lastPublish=useRef(0), started=useRef<number|null>(null);
  const scores=useRef<{round:string;updates:Record<string,RaceUpdate>}>({round:'',updates:{}});
  if(scores.current.round!==(round?.id??''))scores.current={round:round?.id??'',updates:{}};
  if(roomState.round?.id===round?.id&&round)scores.current.updates=roomState.updates;
  const raceUpdates=scores.current.updates;
  const actual=round?.settings??settings;
  const text=useMemo(()=>raceText(actual,round?.seed??12345),[actual,round?.seed]);
  const phaseForRecord=phase==='playing'?'playing':phase==='finished'?'finished':'ready';
  useGameAttempt(phaseForRecord,paused,'Typing Grand Prix',{configuration:{...actual,playMode:mode,rivalWpm:mode==='solo'?Number(pace):null}});
  function launch(value:RaceRound){
    if(seenRound.current===value.id)return;seenRound.current=value.id;
    run.current=newJourneyRun();sequence.current=0;finished.current=false;lastPublish.current=0;
    setRound(value);setFeedback('');setPaused(false);setClock(Date.now());setPhase('countdown');
  }
  const launchRef=useRef(launch);launchRef.current=launch;
  function connect(create=false){
    if(!supabase){setFeedback('Online races need the Supabase project URL and publishable key. Solo racing is available.');return;}
    const code=create?crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase():roomCode.trim().toUpperCase();
    if(mode==='friends'&&!/^[A-F0-9]{12}$/.test(code)){setFeedback('Enter the 12-character room code from your friend.');return;}
    room.current?.dispose();setRoomCode(code);setRound(null);seenRound.current='';setPhase('lobby');setFeedback('');setRoomState({...emptyRoom});
    room.current=new RaceRoom(supabase,mode==='online'?`queue-${raceBucket(settings)}`:`friend-${code}`,settings,{id:id.current,name:alias.trim().slice(0,24)||'Guest driver',joined:Date.now(),ready:mode==='online'},mode==='online',state=>{
      setRoomState(state);
      if(state.round?.players.some(p=>p.id===id.current))launchRef.current(state.round);
    });
  }
  function solo(){launch({id:crypto.randomUUID(),host:id.current,seed:crypto.getRandomValues(new Uint32Array(1))[0]!,settings:{...settings},startsAt:Date.now()+3000,players:[{id:id.current,name:alias.trim()||'You',joined:Date.now(),ready:true}]});}
  function leave(){room.current?.dispose();room.current=null;setRound(null);setRoomState({...emptyRoom});setPhase('setup');setPaused(false);run.current=newJourneyRun();}
  useEffect(()=>()=>room.current?.dispose(),[]);
  function sync(){
    if(mode!=='solo'&&round)run.current.elapsed=Math.max(0,Math.min(180,(Date.now()-round.startsAt)/1000));
    else if(started.current!==null){const now=performance.now();run.current.elapsed+=(now-started.current)/1000;started.current=now;}
  }
  function publish(done=false,stopped=false){
    if(mode==='solo'||!round)return;
    const s=run.current;room.current?.publish({round:round.id,id:id.current,seq:++sequence.current,correct:s.correct,errors:s.errors,keys:s.keys,elapsed:Math.min(180,s.elapsed),done,stopped});lastPublish.current=Date.now();
  }
  function end(stopped=false){
    if(finished.current)return;finished.current=true;sync();started.current=null;
    publish(run.current.correct===text.length,stopped||run.current.correct<text.length);setPhase('finished');setPaused(false);
  }
  const endRef=useRef(end);endRef.current=end;
  useEffect(()=>{
    if(phase!=='countdown')return;
    const timer=setInterval(()=>{const now=Date.now();setClock(now);if(round&&now>=round.startsAt){run.current.elapsed=Math.min(180,Math.max(0,(now-round.startsAt)/1000));setPhase('playing');}},50);
    return()=>clearInterval(timer);
  },[phase,round]);
  useEffect(()=>{
    if(phase!=='playing'||paused)return;
    started.current=mode==='solo'?performance.now():null;
    const timer=setInterval(()=>{
      sync();const s=run.current;
      if(s.elapsed>=(s.samples[s.samples.length-1]?.seconds??0)+1)s.samples.push({seconds:s.elapsed,wpm:s.correct/5/Math.max(.01,s.elapsed/60),accuracy:journeyAccuracy(s)});
      if(s.elapsed>=180)endRef.current(true);
      else if(Date.now()-lastPublish.current>=500)publish();
      setClock(Date.now());
    },100);
    const pause=()=>{if(mode==='solo')setPaused(true);};
    const hidden=()=>{if(document.hidden)pause();};
    const observer=new MutationObserver(()=>{if(document.querySelector('[role="dialog"]'))pause();});const header=document.querySelector('.app-header');if(header)observer.observe(header,{childList:true,subtree:true});
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hidden);
    return()=>{if(mode==='solo')sync();started.current=null;clearInterval(timer);observer.disconnect();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hidden);};
  },[phase,paused,round,mode]);
  useEffect(()=>{if(roomState.status==='error'&&(phase==='playing'||phase==='countdown')){if(phase==='playing')endRef.current(true);else setPhase('lobby');}},[roomState.status,phase]);
  function type(key:string){
    if(phase!=='playing'||paused||finished.current)return;sync();
    if(run.current.elapsed>=180){end(true);return;}
    const correct=advanceJourney(run.current,[text],key);setFeedback(correct?'':'Match the highlighted character. Errors hold your car in place.');
    if(run.current.correct===text.length)end();setClock(Date.now());
  }
  const s=run.current, accuracy=journeyAccuracy(s), wpm=s.correct/5/Math.max(.01,s.elapsed/60);
  const own:RaceUpdate={round:round?.id??'',id:id.current,seq:sequence.current,correct:s.correct,errors:s.errors,keys:s.keys,elapsed:s.elapsed,done:s.correct===text.length,stopped:phase==='finished'&&s.correct<text.length};
  const opponents=mode==='solo'?[.85,1.15].map((m,i)=>({id:`cpu-${i}`,name:`CPU · ${(Number(pace)*m).toFixed(0)} WPM`,correct:rivalProgress(s.elapsed,Number(pace)*m,text.length)*text.length,done:rivalProgress(s.elapsed,Number(pace)*m,text.length)===1,elapsed:text.length/(Number(pace)*m*5)*60,errors:0,stopped:false,disconnected:false})):(round?.players??[]).filter(p=>p.id!==id.current).map(p=>({id:p.id,name:p.name,correct:raceUpdates[p.id]?.correct??0,done:raceUpdates[p.id]?.done??false,elapsed:raceUpdates[p.id]?.elapsed??180,errors:raceUpdates[p.id]?.errors??0,stopped:raceUpdates[p.id]?.stopped??false,disconnected:!roomState.players.some(v=>v.id===p.id)}));
  const rank=1+opponents.filter(p=>raceOrder(p,own)<0).length;
  async function copyInvite(){try{await navigator.clipboard.writeText(`${location.origin}${location.pathname}#race=${roomCode}`);setCopyStatus('Invite copied');}catch{setCopyStatus('Copy the room code below to invite your friend.');}}
  const standings=<div className="race-standings"><h3>Race standings {mode!=='solo'&&<small>Live · casual race</small>}</h3>{[{...own,name:'You',disconnected:false},...opponents].sort((a,b)=>raceOrder(a,b)).map((p,i)=><div key={p.id}><b>{i+1}</b><span>{p.name}</span><strong>{p.done?`${p.elapsed.toFixed(2)}s`:p.disconnected?'Disconnected':p.stopped?'Stopped':`${Math.floor(p.correct/text.length*100)}%`}</strong></div>)}</div>;
  if(phase==='finished')return <SessionReport title={own.done?'Finish line crossed.':'Your race summary.'} subtitle={`Typing Grand Prix · ${mode} · ${settingLabel(actual)}`}
    gameData={{game:'Typing Grand Prix',configuration:{...actual,playMode:mode,rivalWpm:mode==='solo'?Number(pace):null,seed:round?.seed,raceVersion:3},text,outcome:own.done?'completed':'stopped',score:Math.round(s.correct*10*accuracy/100),activeSeconds:s.elapsed,wpm,accuracy,timeline:s.samples,keyStats:Object.entries(s.keyAttempts).map(([key,attempts])=>({key,attempts,errors:s.mistakes[key]??0}))}}
    metrics={[{label:'WPM',value:Math.round(wpm)},{label:'Accuracy',value:`${accuracy.toFixed(1)}%`},{label:'Completion',value:`${Math.round(s.correct/text.length*100)}%`}]}
    details={[{label:'Active time',value:`${s.elapsed.toFixed(2)}s`},{label:'Correct characters',value:s.correct},{label:'Errors',value:s.errors},{label:'Format',value:actual.format},{label:'Content',value:actual.content},{label:'Play mode',value:mode==='solo'?'Computer rivals':`Unranked ${mode}`}]}
    actions={<><button className="primary-button" onClick={()=>{if(mode==='solo')solo();else {setPhase('lobby');setFeedback('Mark yourself ready for another race.');}}}>Race again</button><button className="secondary-button" onClick={leave}>Race setup</button></>}>{roomState.status==='error'&&mode!=='solo'&&<p role="status" className="info-banner">{roomState.message}</p>}{standings}<p className="race-note">{mode==='solo'?'Computer rivals run at the selected pace.':'Standings update as other racers finish. Times are reported by players’ devices; these races do not award ranked records.'}</p></SessionReport>;
  if(phase==='setup')return <section className="race-setup">
    <header><h2>Your next race</h2><p>Type accurately to move your car. Every correct key counts.</p></header>
    <div className="race-mode-tabs" role="group" aria-label="Race opponents">{(['solo','online','friends'] as const).map(v=><button key={v} aria-pressed={mode===v} onClick={()=>{setMode(v);setFeedback('');}}>{v==='solo'?'Solo':v==='online'?'Online':'Friends'}<small>{v==='solo'?'Computer rivals':v==='online'?'Find real racers':'Create or join a room'}</small></button>)}</div>
    <div className="race-filter-grid"><ThemedSelect label="Format" value={settings.format} onChange={v=>setSettings({...settings,format:v as RaceSettings['format']})} options={[{value:'words',label:'Words',description:'A list of typing targets'},{value:'characters',label:'Characters',description:'Individual key control, without spaces'},{value:'paragraph',label:'Paragraph',description:'Continuous reading and typing'}]}/><ThemedSelect label="Content" value={settings.content} onChange={v=>setSettings({...settings,content:v as RaceSettings['content']})} options={[{value:'words',label:'Letters / words'},{value:'numbers',label:'Numbers'},{value:'alphanumeric',label:'Letters + numbers'},{value:'punctuation',label:'Punctuation'}]}/><ThemedSelect label="Length" value={String(settings.length)} onChange={v=>setSettings({...settings,length:Number(v)})} options={[10,25,50,100].map(n=>({value:String(n),label:`${n} ${settings.format==='characters'?'characters':'words'}`}))}/>{mode==='solo'&&<ThemedSelect label="Rival pace" value={pace} onChange={setPace} options={['15','30','50','80'].map(v=>({value:v,label:`${v} WPM`,description:'Two computer rivals at ±15%'}))}/>}</div>
    {mode!=='solo'&&<label className="race-alias">Driver name<input value={alias} maxLength={24} onChange={e=>setAlias(e.target.value)} autoComplete="nickname"/></label>}
    <details className="race-preview"><summary>Preview the text</summary><p>{text.slice(0,180)}{text.length>180?'…':''}</p></details>
    {mode==='friends'?<div className="friend-room-actions"><button className="primary-button" disabled={!supabase} onClick={()=>connect(true)}>Create room</button><span>or</span><label>Room code<input value={roomCode} maxLength={12} onChange={e=>setRoomCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))} placeholder="12-character code"/></label><button className="secondary-button" disabled={!supabase} onClick={()=>connect()}>Join room</button></div>:<button className="primary-button" disabled={mode==='online'&&!supabase} onClick={()=>mode==='solo'?solo():connect()}><Flag size={16}/>{mode==='solo'?'Start race':'Find a race'}</button>}
    <p className="race-note">{mode==='solo'?'Three minutes to reach the finish line.':mode==='online'?'We match racers using the same filters. The race starts when at least two drivers are ready. No bots fill empty seats.':'Share a room code or invite link. Anyone with the code can join. The host chooses the race settings.'} {user?'Your typing result is saved to your activity.':'Guests can race without an account. Sign in to save activity.'}</p>{!supabase&&mode!=='solo'&&<p className="info-banner">Add the Supabase project URL and publishable key to enable online rooms.</p>}{feedback&&<p role="status">{feedback}</p>}
  </section>;
  if(phase==='lobby')return <section className="race-lobby"><Users size={28}/><h2>{mode==='friends'?'Your starting grid':'Finding your next race'}</h2><p role="status">{roomState.status!=='connected'?roomState.message:roomState.players.length<2?'Waiting for another racer. You can leave at any time.':roomState.round&&Date.now()<roomState.round.startsAt+180000&&roomState.round.players.some(p=>!roomState.updates[p.id]?.done&&!roomState.updates[p.id]?.stopped&&roomState.players.some(v=>v.id===p.id))?'A race is underway. The next grid opens when it finishes.':mode==='online'?'Starting automatically when two drivers are ready…':'Mark yourself ready. The host starts the grid.'}</p>
    {mode==='friends'&&<div className="room-code"><code>{roomCode}</code><button className="secondary-button" onClick={copyInvite}><Copy size={14}/> Copy invite</button><small role="status">{copyStatus}</small></div>}
    <p className="race-note">{settingLabel(roomState.round?.settings??settings)} · Up to 4 racers per grid</p><ul className="lobby-drivers">{roomState.players.map(p=><li key={p.id}><span>{p.name}{p.id===id.current?' (you)':''}{p.id===roomState.host?' · host':''}</span><strong>{p.ready?'Ready':'Not ready'}</strong></li>)}</ul>
    <div className="button-row"><button className="primary-button" disabled={roomState.status!=='connected'} onClick={()=>void room.current?.ready(!roomState.players.find(p=>p.id===id.current)?.ready)}>{roomState.players.find(p=>p.id===id.current)?.ready?'Not ready':'Ready to race'}</button>{mode==='friends'&&roomState.host===id.current&&<button className="secondary-button" onClick={()=>{if(!room.current?.start())setFeedback('At least two drivers, including the host, must be ready. Finish the current race before starting another.');}}>Start grid</button>}<button className="text-button" onClick={leave}>Leave lobby</button></div>{feedback&&<p role="status">{feedback}</p>}
  </section>;
  return <section className="race-session" data-playing={phase==='playing'&&!paused}>
    <div className="race-dashboard"><span><small>POSITION</small><strong>{phase==='countdown'?'—':rank}/{opponents.length+1}</strong></span><span><small>WPM</small><strong>{Math.round(wpm)}</strong></span><span><small>ACCURACY</small><strong>{accuracy.toFixed(0)}%</strong></span><span><small>TIME LEFT</small><strong>{Math.ceil(180-s.elapsed)}s</strong></span></div>
    <div className="race-track" data-running={phase==='playing'&&!paused}><div className="track-finish"><Flag size={18}/></div>{[{id:id.current,name:'YOU',correct:s.correct,disconnected:false},...opponents].map((p,i)=><div className="race-lane" key={p.id}><span className="lane-label">{p.name}{p.disconnected?' · left race':''}</span><div className="car-path"><div className="car-position" style={{left:`${p.correct/text.length*100}%`}}><Car rival={i>0}/></div></div></div>)}</div>
    {phase==='countdown'&&<div className="race-countdown" role="status"><div className="starting-lights">{[3,2,1].map(n=><i key={n} data-lit={Math.ceil((round!.startsAt-clock)/1000)<=n}/>)}</div><strong>{Math.max(1,Math.ceil((round!.startsAt-clock)/1000))}</strong><span>Read the passage. Type when the lights turn green.</span></div>}
    {paused?<div className="journey-intro"><Pause/><h2>Race paused</h2><button ref={resumeButton} className="primary-button" onClick={()=>setPaused(false)}><Play size={16}/> Resume race</button></div>:<TypingPassage text={text} offset={s.correct} enabled={phase==='playing'} onKey={type} feedback={feedback} label={`${actual.format==='characters'?'Character course':'Race passage'} · ${actual.content}`}/>}
    <div className="journey-actions"><progress value={s.correct} max={text.length} aria-label="Race completion"/>{mode==='solo'&&phase==='playing'&&!paused&&<button className="secondary-button" onClick={()=>setPaused(!paused)}>{paused?'Resume':'Pause'}</button>}<button className="text-button" onClick={()=>phase==='countdown'?leave():end(true)}>{phase==='countdown'?'Cancel':'End race'}</button></div>{mode!=='solo'&&<p className="race-note">Live race · the clock keeps running when you switch tabs.</p>}
  </section>;
}

