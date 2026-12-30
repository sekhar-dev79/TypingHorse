import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Copy, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAccount } from '../../hooks/useAccount';
import { useGameAttempt } from '../../hooks/useGameAttempt';
import { gaitFor } from '../../lib/gaits';
import { Horse } from '../brand/Horse';
import { ThemedSelect } from '../settings/ThemedSelect';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameActions, Hud, PauseCover, useAutoPause } from './gameKit';
import { TypingPassage } from './TypingPassage';
import { advanceJourney, journeyAccuracy, newJourneyRun, rivalProgress } from './journeyRules';
import { defaultRaceSettings, raceBucket, raceOrder, raceText, type RaceRound, type RaceSettings, type RaceUpdate } from './raceRules';
import { emptyRoom, RaceRoom, type RoomState } from './raceRoom';
import { RaceWorld } from './three/raceWorld';
import { canDraw3D, type WorldLook } from './three/stage';
import { Stage3D, useGameSound } from './three/Stage3D';

type Phase='setup'|'lobby'|'countdown'|'playing'|'finished';
type PlayMode='solo'|'online'|'friends';
const inviteCode=()=>/^#race=([A-F0-9]{12})$/i.exec(window.location.hash)?.[1]?.toUpperCase()??'';
const contentNames:Record<RaceSettings['content'],string>={words:'letters',numbers:'numbers',alphanumeric:'letters and numbers',punctuation:'punctuation'};
const settingLabel=(s:RaceSettings)=>`${s.length} ${s.format==='characters'?'keys':s.format==='paragraph'?'words of text':'words'} · ${contentNames[s.content]}`;
const modeNames:Record<PlayMode,string>={solo:'Against the pace',online:'Online',friends:'With friends'};

export function RacingGame() {
  const {user}=useAccount();
  const [mode,setMode]=useState<PlayMode>(()=>inviteCode()?'friends':'solo');
  const [settings,setSettings]=useState<RaceSettings>(defaultRaceSettings);
  const [pace,setPace]=useState('30'), [alias,setAlias]=useState(String(user?.user_metadata?.username??'Guest rider').slice(0,24));
  const [roomCode,setRoomCode]=useState(inviteCode), [copyStatus,setCopyStatus]=useState('');
  const [phase,setPhase]=useState<Phase>('setup'), [paused,setPaused]=useState(false),[feedback,setFeedback]=useState('');
  const [round,setRound]=useState<RaceRound|null>(null),[roomState,setRoomState]=useState<RoomState>({...emptyRoom});
  const [clock,setClock]=useState(Date.now());
  const world=useRef<RaceWorld|null>(null), sound=useGameSound(), makeWorld=useCallback((look:WorldLook)=>{const scene=new RaceWorld(look);scene.sound=sound;return scene;},[sound]);
  const id=useRef(crypto.randomUUID()), room=useRef<RaceRoom|null>(null), run=useRef(newJourneyRun());
  const run3d=useRef<RaceWorld['view']>({riders:[],running:false});
  const seenRound=useRef(''), sequence=useRef(0), finished=useRef(false), lastPublish=useRef(0), started=useRef<number|null>(null);
  const scores=useRef<{round:string;updates:Record<string,RaceUpdate>}>({round:'',updates:{}});
  if(scores.current.round!==(round?.id??''))scores.current={round:round?.id??'',updates:{}};
  if(roomState.round?.id===round?.id&&round)scores.current.updates=roomState.updates;
  const raceUpdates=scores.current.updates;
  const actual=round?.settings??settings;
  const text=useMemo(()=>raceText(actual,round?.seed??12345),[actual,round?.seed]);
  const phaseForRecord=phase==='playing'?'playing':phase==='finished'?'finished':'ready';
  useGameAttempt(phaseForRecord,paused,'Typing Grand Prix',{configuration:{...actual,playMode:mode,rivalWpm:mode==='solo'?Number(pace):null}});
  // Real opponents do not wait, so only a race against the pace can be paused.
  useAutoPause(phase==='playing'&&mode==='solo',()=>setPaused(true));
  function launch(value:RaceRound){
    if(seenRound.current===value.id)return;seenRound.current=value.id;
    run.current=newJourneyRun();sequence.current=0;finished.current=false;lastPublish.current=0;
    setRound(value);setFeedback('');setPaused(false);setClock(Date.now());setPhase('countdown');
  }
  const launchRef=useRef(launch);launchRef.current=launch;
  function connect(create=false){
    if(!supabase){setFeedback('Online races are not switched on here. You can still race against the pace.');return;}
    const code=create?crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase():roomCode.trim().toUpperCase();
    if(mode==='friends'&&!/^[A-F0-9]{12}$/.test(code)){setFeedback('Enter the 12-character room code from your friend.');return;}
    room.current?.dispose();setRoomCode(code);setRound(null);seenRound.current='';setPhase('lobby');setFeedback('');setRoomState({...emptyRoom});
    room.current=new RaceRoom(supabase,mode==='online'?`queue-${raceBucket(settings)}`:`friend-${code}`,settings,{id:id.current,name:alias.trim().slice(0,24)||'Guest rider',joined:Date.now(),ready:mode==='online'},mode==='online',state=>{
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
    return()=>{if(mode==='solo')sync();started.current=null;clearInterval(timer);};
  },[phase,paused,round,mode]);
  useEffect(()=>{if(roomState.status==='error'&&(phase==='playing'||phase==='countdown')){if(phase==='playing')endRef.current(true);else setPhase('lobby');}},[roomState.status,phase]);
  function type(key:string){
    if(phase!=='playing'||paused||finished.current)return;sync();
    if(run.current.elapsed>=180){end(true);return;}
    const correct=advanceJourney(run.current,[text],key);setFeedback(correct?'':`Next is ${text[run.current.correct]===' '?'the space bar':text[run.current.correct]}.`);
    if(run.current.correct===text.length)end();setClock(Date.now());
  }
  const s=run.current, accuracy=journeyAccuracy(s), wpm=s.correct/5/Math.max(.01,s.elapsed/60);
  const own:RaceUpdate={round:round?.id??'',id:id.current,seq:sequence.current,correct:s.correct,errors:s.errors,keys:s.keys,elapsed:s.elapsed,done:s.correct===text.length,stopped:phase==='finished'&&s.correct<text.length};
  const opponents=mode==='solo'?[.85,1.15].map((m,i)=>({id:`cpu-${i}`,name:`Pace ${(Number(pace)*m).toFixed(0)}`,correct:rivalProgress(s.elapsed,Number(pace)*m,text.length)*text.length,done:rivalProgress(s.elapsed,Number(pace)*m,text.length)===1,elapsed:text.length/(Number(pace)*m*5)*60,errors:0,stopped:false,disconnected:false})):(round?.players??[]).filter(p=>p.id!==id.current).map(p=>({id:p.id,name:p.name,correct:raceUpdates[p.id]?.correct??0,done:raceUpdates[p.id]?.done??false,elapsed:raceUpdates[p.id]?.elapsed??180,errors:raceUpdates[p.id]?.errors??0,stopped:raceUpdates[p.id]?.stopped??false,disconnected:!roomState.players.some(v=>v.id===p.id)}));
  const rank=1+opponents.filter(p=>raceOrder(p,own)<0).length;
  async function copyInvite(){try{await navigator.clipboard.writeText(`${location.origin}${location.pathname}#race=${roomCode}`);setCopyStatus('Link copied. Send it to your friends.');}catch{setCopyStatus('Copying is blocked here. Share the code instead.');}}
  const place=(value:number)=>['First','Second','Third','Fourth'][value-1]??`${value}th`;
  const standings=<section className="sheet"><h2>How the race stands</h2><ol className="race-standings">{[{...own,name:'You',disconnected:false},...opponents].sort((a,b)=>raceOrder(a,b)).map(p=><li key={p.id} data-you={p.id===id.current}><span>{p.name}</span><strong>{p.done?`${p.elapsed.toFixed(1)} s`:p.disconnected?'Left':p.stopped?'Stopped':`${Math.floor(p.correct/text.length*100)}%`}</strong></li>)}</ol><p className="quiet">{mode==='solo'?`The other horses keep a steady ${(Number(pace)*.85).toFixed(0)} and ${(Number(pace)*1.15).toFixed(0)} words a minute.`:'This updates as the others finish. Times come from each player’s own device, so these races are just for fun.'}</p></section>;
  if(phase==='finished')return <SessionReport title={!own.done?'Race stopped':rank===1?'First past the post!':`${place(rank)} past the post`} subtitle={`Typing Grand Prix · ${modeNames[mode]} · ${settingLabel(actual)}`}
    gameData={{game:'Typing Grand Prix',configuration:{...actual,playMode:mode,rivalWpm:mode==='solo'?Number(pace):null,seed:round?.seed,raceVersion:3},text,outcome:own.done?'completed':'stopped',passed:own.done&&rank===1,score:Math.round(s.correct*10*accuracy/100),activeSeconds:s.elapsed,wpm,accuracy,timeline:s.samples,keyStats:Object.entries(s.keyAttempts).map(([key,attempts])=>({key,attempts,errors:s.mistakes[key]??0}))}}
    metrics={[{label:'Speed',value:`${Math.round(wpm)} WPM`},{label:'Accuracy',value:`${accuracy.toFixed(1)}%`},{label:'Place',value:own.done?`${rank} of ${opponents.length+1}`:'–'}]}
    details={[{label:'Time',value:`${s.elapsed.toFixed(1)} s`},{label:'Right keys',value:s.correct},{label:'Wrong keys',value:s.errors},{label:'Course',value:settingLabel(actual)},{label:'Opponents',value:modeNames[mode]}]}
    actions={<><button className="primary-button" onClick={()=>{if(mode==='solo')solo();else {setPhase('lobby');setFeedback('Say you are ready for another race.');}}}>Race again</button><button className="text-button" onClick={leave}>Change the race</button></>}>{roomState.status==='error'&&mode!=='solo'&&<p role="status" className="info-banner">{roomState.message}</p>}{standings}</SessionReport>;
  if(phase==='setup')return <section className="game">
    <div className="game-stage race-setup">
      <h2>Every right key is a stride</h2>
      <div className="race-field"><Segmented label="Opponents" value={mode} options={[{value:'solo',label:'Against the pace'},{value:'online',label:'Anyone online'},{value:'friends',label:'With friends'}]} onChange={value=>{setMode(value);setFeedback('');}}/>
      <p className="quiet">{mode==='solo'?'Two steady horses, one a little slower than your pace and one a little faster.':mode==='online'?'We look for riders who picked the same course. The race starts when two are ready, and no bots fill the field.':'Make a room and share the link. Up to four riders can join, no account needed.'}</p></div>
      <div className="race-options">{mode==='solo'&&<ThemedSelect label="Pace" value={pace} onChange={setPace} options={['15','30','50','80'].map(v=>({value:v,label:`${v} words a minute`}))}/>}<ThemedSelect label="Text" value={settings.format} onChange={v=>setSettings({...settings,format:v as RaceSettings['format']})} options={[{value:'words',label:'Words'},{value:'paragraph',label:'Sentences'},{value:'characters',label:'Single keys',description:'Without spaces'}]}/><ThemedSelect label="With" value={settings.content} onChange={v=>setSettings({...settings,content:v as RaceSettings['content']})} options={[{value:'words',label:'Letters only'},{value:'numbers',label:'Numbers'},{value:'alphanumeric',label:'Letters and numbers'},{value:'punctuation',label:'Punctuation'}]}/><ThemedSelect label="Length" value={String(settings.length)} onChange={v=>setSettings({...settings,length:Number(v)})} options={[10,25,50,100].map(n=>({value:String(n),label:`${n} ${settings.format==='characters'?'keys':'words'}`}))}/></div>
      <p className="race-preview">{text.length>150?`${text.slice(0,150).replace(/\s\S*$/,'')}…`:text}</p>
      {mode!=='solo'&&supabase&&<label className="race-name">Your name in the race<input value={alias} maxLength={24} onChange={e=>setAlias(e.target.value)} autoComplete="nickname"/></label>}
      {mode!=='solo'&&!supabase?<p className="info-banner">Online races are not switched on for this copy of TypingHorse. Racing against the pace works everywhere.</p>
        :mode==='friends'?<div className="race-room"><button className="primary-button button-large" onClick={()=>connect(true)}>Make a room</button><form onSubmit={e=>{e.preventDefault();connect();}}><label>Have a code?<input value={roomCode} maxLength={12} onChange={e=>setRoomCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))} placeholder="12 characters"/></label><button className="secondary-button">Join</button></form></div>
        :<button className="primary-button button-large" onClick={()=>mode==='solo'?solo():connect()}>{mode==='solo'?'To the start':'Find a race'}</button>}
      {feedback&&<p role="status" className="form-error">{feedback}</p>}
    </div>
  </section>;
  if(phase==='lobby'){
    const me=roomState.players.find(p=>p.id===id.current),busy=roomState.round&&Date.now()<roomState.round.startsAt+180000&&roomState.round.players.some(p=>!roomState.updates[p.id]?.done&&!roomState.updates[p.id]?.stopped&&roomState.players.some(v=>v.id===p.id));
    return <section className="game"><div className="game-stage race-lobby"><Users size={30}/><h2>{mode==='friends'?'Your race room':'Looking for riders'}</h2><p role="status">{roomState.status!=='connected'?roomState.message:roomState.players.length<2?'Waiting for one more rider.':busy?'A race is on. You are in the next one.':mode==='online'?'Starting as soon as two riders are ready.':'When everyone is ready, the host starts the race.'}</p>
      {mode==='friends'&&<div className="room-code"><code>{roomCode}</code><button className="secondary-button" onClick={copyInvite}><Copy size={17}/> Copy the link</button><small role="status">{copyStatus}</small></div>}
      <ul className="race-riders">{roomState.players.map(p=><li key={p.id} data-ready={p.ready}><span>{p.name}{p.id===id.current?' (you)':''}{mode==='friends'&&p.id===roomState.host?', host':''}</span><strong>{p.ready?'Ready':'Not ready'}</strong></li>)}</ul>
      <p className="quiet">{settingLabel(roomState.round?.settings??settings)}. Up to four riders in a race.</p>
      <div className="stage-buttons"><button className={me?.ready?'secondary-button':'primary-button'} disabled={roomState.status!=='connected'} onClick={()=>void room.current?.ready(!me?.ready)}>{me?.ready?'Not ready yet':'I am ready'}</button>{mode==='friends'&&roomState.host===id.current&&<button className="primary-button" onClick={()=>{if(!room.current?.start())setFeedback('At least two riders have to be ready, you included.');}}>Start the race</button>}<button className="text-button" onClick={leave}>Leave</button></div>{feedback&&<p role="status">{feedback}</p>}
    </div></section>;
  }
  const count=round?Math.max(1,Math.ceil((round.startsAt-clock)/1000)):0;
  const riders=[{id:id.current,name:'You',correct:s.correct,disconnected:false,wpm},...opponents.map((p,i)=>({...p,wpm:mode==='solo'?Number(pace)*[.85,1.15][i]!:p.correct/5/Math.max(.01,s.elapsed/60)}))], place3d=`You are at ${Math.round(s.correct/text.length*100)} percent, in place ${rank}.`;
  run3d.current={running:phase==='playing',riders:riders.map((p,i)=>({id:p.id,you:i===0,share:Math.min(1,p.correct/text.length),wpm:p.wpm}))};
  return <section className="game">
    <Hud items={[{label:'Place',value:phase==='countdown'?'–':`${rank} of ${opponents.length+1}`},{label:'Speed',value:`${Math.round(wpm)} WPM`},{label:'Accuracy',value:`${accuracy.toFixed(0)}%`},{label:'Time left',value:`${Math.ceil(180-s.elapsed)} s`}]}/>
    <div className="game-stage race-stage">
      <div className="race-field-view">{canDraw3D()?<><p className="visually-hidden">{place3d}</p><Stage3D make={makeWorld} world={world} running={!paused} expand={false} className="race-scene" onFrame={()=>{const run=run3d.current;if(world.current)world.current.view=run;}}>{riders.map(p=><div className="scene-label" key={p.id} data-anchor={`rider-${p.id}`} data-you={p.id===id.current}><span className="scene-rider">{p.name}{p.disconnected?' (left)':''}</span></div>)}</Stage3D></>
        :<div className="race-lanes" role="img" aria-label={place3d}>{riders.map((p,i)=><div className="race-lane" key={p.id} data-you={i===0}><span>{p.name}{p.disconnected?' (left)':''}</span><i style={{'--at':p.correct/text.length} as CSSProperties}><Horse gait={gaitFor(Math.max(p.wpm,5)).id} moving={phase==='playing'&&!paused&&p.correct>0&&p.correct<text.length} tone={i===0?'lead':'pace'}/></i></div>)}</div>}{phase==='countdown'&&<div className="race-count" role="status"><strong key={count}>{count}</strong></div>}</div>
      {paused?<PauseCover onResume={()=>setPaused(false)}/>:<div className="race-passage"><TypingPassage text={text} offset={s.correct} enabled={phase==='playing'} onKey={type} feedback={feedback} label="Race text"/></div>}
    </div>
    <GameActions paused={paused} onPause={mode==='solo'&&phase==='playing'?()=>setPaused(!paused):undefined} onEnd={()=>phase==='countdown'?leave():end(true)} end={phase==='countdown'?'Cancel':'Stop the race'}/>
  </section>;
}
