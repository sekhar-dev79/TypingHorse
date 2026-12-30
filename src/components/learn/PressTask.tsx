import { Check } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { explainMistake } from '../../lib/coach';
import { fingerFor, keyLabel, keyPosition } from '../../utils/fingerGuide';
import { Hands, Keyboard } from '../keyboard/Keyboard';

/** Asks for a few keys one after another. The pictures show which finger, and the keys on screen can be tapped too. */
export function PressTask({ keys, onDone }: { keys: string[]; onDone: () => void }) {
  const [at, setAt] = useState(0), [wrong, setWrong] = useState('');
  const next = keys[at], done = at >= keys.length;
  const press = useCallback((key: string) => {
    if (next === undefined) return;
    if (key === next || (key.length === 1 && key.toLowerCase() === next)) { setWrong(''); setAt(value => value + 1); }
    else if (key.length === 1 || ['Backspace', 'Enter', 'Tab', 'CapsLock'].includes(key)) setWrong(key);
  }, [next]);
  useEffect(() => { if (done) onDone(); }, [done, onDone]);
  useEffect(() => {
    if (done) return;
    const listen = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || document.querySelector('[role="dialog"], [data-dropdown-open="true"]')) return;
      const target = event.target as HTMLElement | null;
      // Tab still moves around the page, and Enter still presses a link in the menu.
      if (event.key === 'Tab' || event.key === 'Shift' || target?.closest?.('.app-header, input, textarea, select')) return;
      if (event.key === ' ' || event.key === 'Enter' || event.key === 'Backspace' || event.key === "'" || event.key === '/') event.preventDefault();
      press(event.key);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [done, press]);
  const help = wrong && next ? wrong.length === 1 && next.length === 1 ? explainMistake(next, wrong) : { title: `That was ${keyLabel(wrong)}`, fix: `Look for ${keyLabel(next)} in the picture.` } : null;
  return <div className="press-task">
    <ol className="press-keys" aria-label="Keys to press">{keys.map((key, index) => <li key={index} data-state={index < at ? 'done' : index === at ? 'now' : 'later'} aria-current={index === at ? 'step' : undefined}><span>{index < at ? <Check size={22} aria-label={`${keyLabel(key)}, done`}/> : keyLabel(key)}</span></li>)}</ol>
    <p className="press-cue" role="status">{done ? 'That is it.' : help ? <><strong>{help.title}.</strong> {help.fix}</> : <>Press <strong>{keyLabel(next!)}</strong> with your {fingerFor(next!).toLowerCase().replace('either thumb', 'thumb')}.</>}</p>
    <Hands target={next ?? ''}/>
    <Keyboard label={next ? `Keyboard. Press ${keyLabel(next)}` : 'Keyboard'} next={next} echo onPick={press} picked={wrong ? keyPosition(wrong) : undefined}/>
  </div>;
}
