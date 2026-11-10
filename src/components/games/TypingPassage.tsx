import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../../core/settingsStore';
import { Caret } from '../typing/Caret';
import { fingerFor, keyLabel, keyPosition } from '../../utils/fingerGuide';
import { typingScrollTarget } from '../../utils/caretGeometry';

// The same visible, focusable input is used on desktop, touch and external keyboards.
export function TypingPassage({text,offset,enabled,onKey,feedback='',label='Race passage',guide=false}:{text:string;offset:number;enabled:boolean;onKey:(key:string)=>void;feedback?:string;label?:string;guide?:boolean}) {
  const {settings}=useSettings();
  const input=useRef<HTMLInputElement>(null), passage=useRef<HTMLDivElement>(null);
  const [focused,setFocused]=useState(false);
  const [hints,setHints]=useState(guide);
  const latest=useRef({enabled,onKey});latest.current={enabled,onKey};
  const reposition=useRef(()=>{});
  const scrollTarget=useRef(-1);
  useEffect(()=>{if(enabled&&!document.querySelector('[role="dialog"]'))input.current?.focus({preventScroll:true});},[enabled]);
  // Resume with the first typed character, without intercepting UI controls.
  useEffect(()=>{
    const resume=(event:KeyboardEvent)=>{
      if(!latest.current.enabled||event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1)return;
      if(document.querySelector('[role="dialog"], [data-dropdown-open="true"], details[open]'))return;
      if((event.target as HTMLElement)?.closest('input, textarea, select, button, a, summary, [contenteditable="true"], [role="combobox"]'))return;
      event.preventDefault();input.current?.focus({preventScroll:true});latest.current.onKey(event.key);
    };
    window.addEventListener('keydown',resume);
    const observer=new ResizeObserver(()=>reposition.current());
    if(passage.current)observer.observe(passage.current);
    const reflow=()=>reposition.current();document.fonts.addEventListener('loadingdone',reflow);
    return()=>{window.removeEventListener('keydown',resume);observer.disconnect();document.fonts.removeEventListener('loadingdone',reflow);};
  },[]);
  reposition.current=()=>{
    const box=passage.current,target=box?.querySelector<HTMLElement>('[data-current="true"]'),first=box?.querySelector<HTMLElement>('[data-passage-char="0"]');
    if(!box||!target||!first)return;
    const lineHeight=parseFloat(getComputedStyle(box).lineHeight);
    const next=typingScrollTarget(target.getBoundingClientRect().top,first.getBoundingClientRect().top,lineHeight,settings.visibleLines);
    if(Math.abs(scrollTarget.current-next)>.5){scrollTarget.current=next;box.scrollTo({top:next,behavior:settings.smoothLineScroll&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});}
  };
  useLayoutEffect(()=>{reposition.current();},[offset,text,settings.fontSize,settings.lineHeight,settings.visibleLines,settings.fontFamily,settings.smoothLineScroll]);
  const next=text[offset]??'';
  return <div className="typing-passage" data-enabled={enabled}>
    <div className="passage-heading"><strong>{label}</strong><span>{offset} / {text.length} characters</span></div>
    <div className="passage-surface" data-focused={focused} data-error={!!feedback} onClick={()=>enabled&&input.current?.focus({preventScroll:true})}>
    <div className="passage-text" ref={passage} data-typing-area role="region" aria-label={label} style={{fontSize:`${settings.fontSize*1.05}rem`,lineHeight:settings.lineHeight,fontFamily:settings.fontFamily==='mono'?"'JetBrains Mono',monospace":'Inter,system-ui,sans-serif',maxHeight:`calc(${settings.lineHeight*settings.visibleLines}em + 16px)`}}>
      <div data-typing-content style={{paddingBottom:`${settings.lineHeight*Math.max(0,settings.visibleLines-2)}em`}}>{[...text].map((char,i)=><span key={i} data-passage-char={i} data-current={i===offset} className={i<offset?'typed':i===offset?'next':''}>{char===' '?<>{' '}<span className="space-cue" aria-hidden="true">·</span></>:char}</span>)}</div>
      <Caret targetSelector={`[data-passage-char="${offset}"]`} isActive={enabled&&focused} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness}/>
    </div>
    <input ref={input} className="passage-input" aria-label="Typing input" aria-description="Type the displayed passage. Correct keys advance; incorrect keys stay in place." value="" disabled={!enabled} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onPaste={e=>e.preventDefault()} onKeyDown={e=>{
      if(e.repeat){e.preventDefault();return;}if(e.ctrlKey||e.metaKey||e.altKey||e.nativeEvent.isComposing)return;
      if(e.key.length===1){e.preventDefault();onKey(e.key);}
    }} onChange={e=>{if(e.target.value.length===1)onKey(e.target.value);}} placeholder={enabled?'Tap here to type…':'Get ready…'}/>
    </div>
    <div className="passage-footer"><p className="passage-cue">{feedback||(!enabled?'Read ahead. Typing starts after the countdown.':!focused?'Click the text or start typing to focus.':hints?`${keyLabel(next)} · ${fingerFor(next)}${next!==keyPosition(next)?' + opposite-hand Shift':''}`:'Follow the caret. Include spaces.')}</p><button className="text-button passage-hints" aria-pressed={hints} onClick={()=>{setHints(!hints);input.current?.focus({preventScroll:true});}}>Finger hints {hints?'on':'off'}</button></div>
    <span className="sr-only" role="status">{feedback}</span>
  </div>;
}
