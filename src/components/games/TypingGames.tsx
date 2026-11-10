import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, Flag, Map, Crosshair, KeyRound, Music2, PackageCheck, Play, ScanText, Sprout } from 'lucide-react';
import { Car, KingdomScene } from './GameVisuals';
import './arcade.css';

const RacingGame = lazy(() => import('./RacingGame').then(module => ({ default: module.RacingGame })));
const JourneyGame = lazy(() => import('./JourneyGame').then(module => ({ default: module.JourneyGame })));
const SkillChallenge = lazy(() => import('./SkillChallenge').then(module => ({ default: module.SkillChallenge })));
const RhythmTrail = lazy(() => import('./RhythmTrail').then(module => ({ default: module.RhythmTrail })));
const OrbitArena = lazy(() => import('./OrbitArena').then(module => ({ default: module.OrbitArena })));
const KeyGarden = lazy(() => import('./TrainingGames').then(module => ({ default: module.KeyGarden })));
const DispatchDesk = lazy(() => import('./TrainingGames').then(module => ({ default: module.DispatchDesk })));

const skillLabels:Record<string,string>={reflex:'Key recognition · reaction',race:'Accuracy · sustained fluency',kingdom:'Row mastery · progression',rhythm:'Even keystrokes · timing',proofreader:'Editing · error detection',vault:'Symbols · Shift control',garden:'Finger transitions · recall',dispatch:'Real-world entry · navigation'};
const games=[
  {id:'reflex',title:'Keyboard Defender',icon:Crosshair,category:'Reflex',tag:'FEATURED MISSION',description:'Train key recognition and word accuracy. Protect your station from incoming ships and signals.',modes:'3 missions',duration:'60 seconds',tip:'Look for the closest target. Its first letter locks your aim; finish the word to clear it.'},
  {id:'race',title:'Typing Grand Prix',icon:Flag,category:'Fluency',tag:'RACE YOUR OWN PROGRESS',description:'Build a course from words, characters or paragraphs. Race computer rivals, online guests, or friends.',modes:'Solo · Online · Friends',duration:'Up to 3 minutes',tip:'Choose the text and content filters. Online racers share the same course and start time. Anyone with a friend room code can join.'},
  {id:'kingdom',title:'Kingdom Trail',icon:Map,category:'Focus',tag:'A JOURNEY THROUGH YOUR KEYBOARD',description:'Restore five worlds, from home-row keys to precise sentences. Accuracy unlocks the path ahead.',modes:'5 worlds · 20 missions',duration:'At your pace',tip:'Complete four missions at 95% accuracy to unlock the next world. There is no countdown; enjoy the journey.'},
  {id:'rhythm',title:'Rhythm Trail',icon:Music2,category:'Focus',tag:'FOLLOW THE BEAT',description:'Four phrases. One steady pulse. Keep every keystroke in time.',modes:'3 tempos',duration:'24 keys',tip:'The first key sets your pace. Keep even gaps between keys; racing ahead lowers your timing score.'},
  {id:'proofreader',title:'Proofreader',icon:ScanText,category:'Precision',tag:'FIND. FIX. FINISH.',description:'Spot the tiny mistakes. Turn a broken sentence into a perfect one.',modes:'8 repairs',duration:'At your pace',tip:'Use arrows, Home, End, and Backspace to make small edits. Press Enter to check your repair.'},
  {id:'vault',title:'Symbol Vault',icon:KeyRound,category:'Precision',tag:'CRACK THE CODE',description:'Eight locks stand between you and the vault. Every symbol is part of the key.',modes:'3 difficulties',duration:'8 locks',tip:'Match uppercase letters, spaces, brackets, and punctuation. An exact first attempt earns 100 points.'},
  {id:'garden',title:'Key Garden',icon:Sprout,category:'Focus',tag:'GROW YOUR MUSCLE MEMORY',description:'Grow a plant with every letter pair. Tricky transitions return for a little extra care.',modes:'Adaptive pairs',duration:'8 plants',tip:'Type each pair and its reverse, including spaces. Incorrect keys stay in place. Difficult pairs return in later beds.'},
  {id:'dispatch',title:'Dispatch Desk',icon:PackageCheck,category:'Precision',tag:'READY FOR THE REAL WORLD',description:'Route four deliveries with exact names, parcel IDs, and destinations. Keep your hands on the keyboard.',modes:'Multi-field fluency',duration:'4 deliveries',tip:'Copy the reference label. Tab or Enter moves between fields. Verify all three fields before dispatching.'},
];
function GameArt({id}: {id:string}) {
  return <div className={`game-art art-${id}`} aria-hidden="true">
    {id==='race'?<><Car/><span>Accuracy moves you forward</span></>:id==='kingdom'?<KingdomScene progress={.3}/>:id==='garden'?<div className="art-garden">{[0,1,2,3].map(i=><Sprout key={i} size={24+i*8}/>)}<kbd>th · ht</kbd></div>:id==='dispatch'?<div className="art-dispatch"><PackageCheck size={30}/><span>NORTH / BAY 4</span><kbd>PK-2048</kbd></div>:
    id==='reflex'?<><div className="art-orbit"><i/><i/><Crosshair size={34}/></div><kbd className="satellite one">orbit</kbd><kbd className="satellite two">shift</kbd><kbd className="satellite three">flow</kbd></>:id==='rhythm'?<><div className="art-bars">{[24,46,65,38,80,55,32,62,40].map((height,i)=><i key={i} style={{height:`${height}%`,animationDelay:`${i*.12}s`}}/>)}</div><div className="art-keys"><kbd>f</kbd><kbd>j</kbd><kbd>d</kbd><kbd>k</kbd></div></>:id==='proofreader'?<div className="art-paper"><span>Small details.</span><span>Big <s>diffrence</s></span><strong>difference<span className="art-caret"/></strong><ScanText size={20}/></div>:<div className="art-vault"><KeyRound size={30}/><span>•••• <b>_#</b></span><div>{[0,1,2,3].map(i=><i key={i}/>)}</div></div>}
  </div>;
}
export function TypingGames({activeGame,onGameSelect,onLibrary}:{activeGame:string|null;onGameSelect:(id:string)=>void;onLibrary:()=>void}) {
  const [category,setCategory]=useState('All games');
  const game=games.find(item=>item.id===activeGame);
  const visible=category==='All games'?games:games.filter(item=>item.category===category);
  return <section className="arcade-page arcade-v3 arcade-calm">
    {game?<><div className="arcade-breadcrumb"><button className="text-button" onClick={onLibrary}><ArrowLeft size={16}/> Arcade</button><span>/</span><strong>{game.title}</strong><details className="game-help"><summary>How to play</summary><p>{game.tip}</p></details></div>
      <div className="game-layout"><div className="arcade-playfield"><Suspense fallback={<p role="status" className="game-loading">Loading game…</p>}>{activeGame==='reflex'?<OrbitArena/>:activeGame==='race'?<RacingGame/>:activeGame==='kingdom'?<JourneyGame/>:activeGame==='rhythm'?<RhythmTrail/>:activeGame==='garden'?<KeyGarden/>:activeGame==='dispatch'?<DispatchDesk/>:<SkillChallenge key={activeGame} kind={activeGame==='vault'?'vault':'proofreader'}/>}</Suspense></div></div>
    </>:<><header className="arcade-heading"><div><h1>Typing games</h1><p>A little play. A little progress. Choose your next skill.</p></div></header>
      <div className="arcade-filters" role="group" aria-label="Game category">{['All games','Fluency','Reflex','Focus','Precision'].map(item=><button key={item} aria-pressed={category===item} onClick={()=>setCategory(item)}>{item}{item==='All games'&&<small>{games.length}</small>}</button>)}</div>
      <div className="game-library">{visible.map(({id,title,icon:Icon,description,duration})=><button key={id} className={`game-tile tile-${id}`} onClick={()=>onGameSelect(id)}><GameArt id={id}/><div className="game-tile-copy"><h2><Icon size={19}/>{title}</h2><p>{description}</p><div className="game-learning-tag">{skillLabels[id]}</div><footer><span>{duration}</span><span className="tile-play"><Play size={13} fill="currentColor"/> Play</span></footer></div></button>)}</div>

    </>}
  </section>;
}

