import '../account/activity.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TypingEngine } from '../../core/TypingEngine';
import { useSettings } from '../../core/settingsStore';
import { useAccount } from '../../hooks/useAccount';
import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { TypingDisplay } from '../typing/TypingDisplay';
import { VisualKeyboard, fingerFor } from './VisualKeyboard';
import type { LearningLesson } from '../../data/curriculum';
import type { LearningGoals } from '../../lib/learningGoals';
import { SpeedChart } from '../results/SpeedChart';
import { Check, Circle } from 'lucide-react';

export function CourseLesson({lesson,index,goals,onBack,onNext,preview=false}: {lesson:LearningLesson;index:number;goals:LearningGoals;onBack:()=>void;onNext:()=>void;preview?:boolean}) {
 const {progress,user,saveSession,notice}=useAccount();
 const [phase,setPhase]=useState(-1),[round,setRound]=useState(0),[answer,setAnswer]=useState(''),[placed,setPlaced]=useState(false),[saved,setSaved]=useState(progress.lessons.includes(index));
 const resumePhase = Math.min(2, Math.max(-1,...progress.sessions.filter(s=>s.kind==='lesson'&&s.data.lessonIndex===index&&s.data.practicePassed===true&&typeof s.data.phase==='number').map(s=>Number(s.data.phase)))+1);
 const [demo,setDemo]=useState(-1);
 const id=useRef(crypto.randomUUID());
 const started=useRef(Date.now());
 useEffect(()=>{if(demo<0)return;const t=setTimeout(()=>setDemo(n=>n>=3?-1:n+1),1000);return()=>clearTimeout(t)},[demo]);
 const count=progress.sessions.filter(s=>s.kind==='lesson'&&s.data.lessonIndex===index&&s.data.assessmentPassed===true&&s.data.outcome==='completed').length;
 const title=['Guided repetition','Combine & recall','Independent assessment'][phase];
 const first=lesson.keys.length===1?lesson.keys:lesson.text[0]??'f';
 if(phase>=0)return <Exercise key={`${phase}-${round}`} lesson={lesson} index={index} goals={goals} phase={phase} round={round} prior={count} preview={preview} onBack={()=>setPhase(-1)} onRetry={()=>setRound(r=>r+1)} onContinue={()=>{if(phase<2){setPhase(p=>p+1);setRound(0)}else onNext()}} title={title!}/>;
 const correct=answer===lesson.answers?.[0];
 async function completeOrientation(){if(!correct||!placed||saved)return;if(preview){setSaved(true);return;}if(!user)return;setSaved(saveSession({id:id.current,kind:'lesson',mode:`Orientation · ${lesson.title}`,occurred_at:new Date().toISOString(),data:{lessonIndex:index,lessonTitle:lesson.title,passed:true,outcome:'completed',curriculumVersion:2,phase:'orientation',instructionSeconds:(Date.now()-started.current)/1000,elapsedMs:0}}));}
 return <section className="lesson-studio"><button className="text-button" onClick={onBack}>← Learning path</button>{preview&&<p className="info-banner" role="status">Free lesson preview · Your practice here is not saved. Sign in to keep progress and continue the full course.</p>}<h1>{lesson.title}</h1><div className="lesson-stepper" aria-label="Lesson steps"><span aria-current="step">1 <small>Learn</small></span><i/><span>2 <small>Try</small></span><i/><span>3 <small>Master</small></span></div><section className="activity-card"><h2>Try this</h2><div className="lesson-tip-list">{lesson.tip.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0,3).map((step,i)=><div key={i}><span>{i+1}</span><p>{step}</p></div>)}</div>
 {lesson.question ? <><VisualKeyboard expected={lesson.title==='Explore the keyboard'?' ':lesson.title==='Find home position'?'j':lesson.title==='Reach, press, return'?'r':'f'} active={true} interactive/><h3>{lesson.question}</h3><div className="button-row">{[...lesson.answers!.slice(1),lesson.answers![0]!].map(value=><button key={value} className="secondary-button" aria-pressed={answer===value} onClick={()=>setAnswer(value)}>{value}</button>)}</div>{answer&&<p role="status" className="learning-note">{correct?'Correct! Now try the small activity.':'Not quite. Look at the keyboard and try again.'}</p>}<button className="lesson-confirm" type="button" aria-pressed={placed} onClick={()=>setPlaced(value=>!value)}><span>{placed?<Check size={15}/>:<Circle size={15}/>}</span><span>{placed?'Done — I tried it':'I tried the activity'}</span></button><div className="button-row"><button className="primary-button" disabled={!correct||!placed||saved} onClick={completeOrientation}>{saved?(preview?'Preview step complete':'Understanding recorded'):'Continue'}</button>{saved&&<button className="secondary-button" onClick={onNext}>{preview?'Finish preview':'Next lesson →'}</button>}</div>{notice&&!preview&&<p role="status">{notice}</p>}</> : <><h3>Your finger coach · US QWERTY</h3><button className="text-button" onClick={()=>setDemo(0)}>Show me the movement</button><p role="status" className="learning-note">{demo<0?'Start with the highlighted key.':[`Rest at ${lesson.home?.toUpperCase()??'home position'}.`,`Move ${fingerFor(first).toLowerCase()} to ${first.toUpperCase()}.`,'Press lightly.', 'Return toward home and relax.'][demo]}</p><VisualKeyboard key={demo} expected={demo===0||demo===3?lesson.home??first:first} active={true} interactive/><p className="learning-note">Use the on-screen keyboard as a guide. Practice slowly first. Two successful tries without hints complete mastery.</p><button className="primary-button" onClick={()=>setPhase(resumePhase)}>{resumePhase ? 'Continue practice →' : 'Start practice →'}</button></>}
 </section></section>;
}
function Exercise({lesson,index,goals,phase,round,prior,preview=false,onBack,onRetry,onContinue,title}:{lesson:LearningLesson;index:number;goals:LearningGoals;phase:number;round:number;prior:number;preview?:boolean;onBack:()=>void;onRetry:()=>void;onContinue:()=>void;title:string}){
 const {settings}=useSettings();const {notice,pending}=useAccount();
 const [baseline]=useState(prior);
 const [hints,setHints]=useState(phase===0),[assisted,setAssisted]=useState(phase===0);
 const duration=phase===2?lesson.duration??0:0;
 const text=useMemo(()=>{const base=lesson.practice?.[Math.min(phase,lesson.practice.length-1)]??lesson.text;const words=base.split(' ');if(round===0)return base;const cut=round%words.length;return [...words.slice(cut),...words.slice(0,cut)].join(' ')},[lesson,phase,round]);
 const engine=useMemo(()=>{const e=new TypingEngine(duration,text.split(' ').length);e.loadText(text);if(duration)e.setTextSource(()=>text);return e},[duration,text]);
 const [state,setState]=useState(()=>engine.getState());
 useEffect(()=>engine.subscribe(setState),[engine]);
 useEffect(()=>{if(!state.isStarted||state.isFinished)return;const t=setInterval(()=>engine.tick(),200);return()=>clearInterval(t)},[engine,state.isStarted,state.isFinished]);
 const accuracy=lesson.stage<5?95:lesson.stage===5?96:lesson.stage<8?97:Math.max(98,goals.accuracy);
 const speed=phase===2&&lesson.stage>=9&&lesson.stage<15?lesson.speed:0;
 const qualified=state.isFinished&&!state.isFailed&&state.accuracy>=accuracy&&state.wpm>=speed&&state.missedChars===0;
 const assessmentPassed=phase===2&&qualified&&!assisted;
 const passed=assessmentPassed&&(baseline>=1||preview);
 useAttemptRecorder(state,'lesson',`${lesson.title} · ${title}${duration?` · ${duration}s`:''}`,{lessonIndex:index>=0?index:undefined,lessonTitle:lesson.title,phase,curriculumVersion:2,practicePassed:qualified,assessmentPassed,passed,targets:{accuracy,wpm:speed},configuration:{...engine.getConfig(),textType:'guided lesson',testMode:duration?'time':'words',duration:duration||null,wordCount:duration?null:text.split(' ').length,assisted}});
 const word=state.words[state.currentWordIndex];const expected=word?.chars[state.currentCharIndex]?.char??' ';
 const errors=state.keyStats.filter(k=>k.errors>0).sort((a,b)=>b.errors-a.errors).slice(0,3);
 return <section className="lesson-studio"><header className="studio-header"><button className="text-button" onClick={onBack}>← Explanation & finger coach</button><span>{title}</span><button className="text-button" disabled={state.isFinished} onClick={()=>{setHints(!hints);if(!hints)setAssisted(true)}}>{hints?'Hide':'Show'} guidance</button></header><h2>{lesson.title}</h2><div className="lesson-targets"><span>Accuracy: {accuracy}%</span><span>{speed?`${speed} WPM benchmark`:'No speed requirement'}</span><span>{duration?`${duration}s`:'Untimed'}</span><span>Independent passes: {Math.min(2,baseline+(assessmentPassed?1:0))}/2</span></div>
 {state.isFinished?<div className="lesson-finish"><h2>{preview&&passed?'Preview complete.':passed?'Skill mastered.':assessmentPassed?'One successful assessment.':qualified?'Practice complete.':'Practise a little more.'}</h2><p>{state.wpm} WPM · {state.accuracy}% accuracy · {state.missedChars} skipped letters</p><p>{preview&&passed?'You completed the beginner preview. Sign in to save learning history and unlock the next lesson.':assisted&&phase===2?'Guidance was used. Repeat independently for mastery.':qualified?phase<2?'Ready to reduce the guidance.':passed?'Carry this skill into the next lesson.':'Repeat successfully once more to confirm this skill.':'Slow down. Correct mistakes and finish every character before increasing speed.'}</p>{errors.length>0&&<p>Focus next: {errors.map(k=>`${k.key.toUpperCase()} (${k.errors} errors, ${fingerFor(k.key)})`).join(' · ')}</p>}<div className="button-row"><button className="secondary-button" onClick={onRetry}>{assessmentPassed&&!passed?'Confirm with another assessment':preview?'Try again':'Retry this exercise'}</button>{qualified&&(phase<2||passed)&&<button className="primary-button" onClick={onContinue}>{preview&&passed?'Back to learning path':phase<2?'Next practice step':'Continue learning'} →</button>}<button className="text-button" onClick={onBack}>Review movement</button></div>{!preview&&<p role="status">{notice||(pending?'Waiting to sync.':'Attempt recorded.')}</p>}<SpeedChart samples={state.timeline} duration={state.elapsedMs/1000}/></div>:<><TypingDisplay state={state} processKey={event=>engine.processKey(event)} onQuickRestart={onRetry} settings={{...settings,blindMode:false,flipTestColors:false}}/><div className="lesson-live"><span>{state.isStarted?`${state.wpm} WPM · ${state.accuracy}%`:'Begin slowly. There is no need to race.'}</span><button className="text-button" onClick={onRetry}>Restart</button></div>{hints&&<VisualKeyboard expected={expected} active={true}/>}</>}
 <p className="learning-note">Corrected mistakes remain in accuracy. Skipped letters prevent mastery. Guidance helps practice; independent assessments keep it hidden. A short burst never establishes sustained-speed ability.</p></section>;
}
