import type { TestMode } from '../../hooks/useTypingEngine';
import type { TextType } from '../../utils/wordGenerator';

const textTypes: {value:TextType;label:string}[] = [{value:'words',label:'Words'},{value:'numbers',label:'Numbers'},{value:'alphanumeric',label:'Letters + numbers'},{value:'punctuation',label:'Punctuation'}];
interface Props {
  testMode:TestMode; duration:number; wordCount:number; textType:TextType;
  onTestModeChange:(mode:TestMode)=>void; onDurationChange:(n:number)=>void;
  onWordCountChange:(n:number)=>void; onTextTypeChange:(type:TextType)=>void; disabled:boolean;
}
function Choice({active,onClick,children}:{active:boolean;onClick:()=>void;children:React.ReactNode}) {
  return <button type="button" aria-pressed={active} onClick={onClick}>{children}</button>;
}
export function ModeBar(props:Props) {
  return <fieldset disabled={props.disabled} className="session-controls" aria-label="Test configuration">
    <div className="session-control-group"><span>Mode</span><div><Choice active={props.testMode==='time'} onClick={()=>props.onTestModeChange('time')}>Time</Choice><Choice active={props.testMode==='words'} onClick={()=>props.onTestModeChange('words')}>Words</Choice></div></div>
    <div className="session-control-group"><span>{props.testMode==='time'?'Duration':'Length'}</span><div>{(props.testMode==='time'?[15,30,60,120]:[10,25,50,100]).map(n=><Choice key={n} active={(props.testMode==='time'?props.duration:props.wordCount)===n} onClick={()=>props.testMode==='time'?props.onDurationChange(n):props.onWordCountChange(n)}>{n}{props.testMode==='time'?'s':''}</Choice>)}</div></div>
    <TextChoices value={props.textType} onChange={props.onTextTypeChange}/>
  </fieldset>;
}
function TextChoices({value,onChange}:{value:TextType;onChange:(type:TextType)=>void}) {
  return <div className="session-control-group"><span>Content</span><div>{textTypes.map(t=><Choice key={t.value} active={value===t.value} onClick={()=>onChange(t.value)}>{t.label}</Choice>)}</div></div>;
}
export function PracticeControls({duration,textType,disabled,onDurationChange,onTextTypeChange}:{duration:number;textType:TextType;disabled:boolean;onDurationChange:(n:number)=>void;onTextTypeChange:(type:TextType)=>void}) {
  return <fieldset className="session-controls practice-controls" disabled={disabled} aria-label="Practice configuration"><div className="session-control-group"><span>Duration</span><div>{[60,120,300,600,1200,1800].map(n=><Choice key={n} active={duration===n} onClick={()=>onDurationChange(n)}>{n/60}m</Choice>)}</div></div><TextChoices value={textType} onChange={onTextTypeChange}/></fieldset>;
}
export function SessionContext({vocabulary,format,textType,practice=false}:{vocabulary:string;format:string;textType:string;practice?:boolean}) {
  return <div className="session-context"><p><strong>{vocabulary}</strong><span>·</span>{format}<span>·</span>{textType==='alphanumeric'?'Letters + numbers':textType}</p><small>{practice?'Relax your hands. Build a steady rhythm.':'Accuracy first. Speed follows.'}</small></div>;
}
