import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { typingFont, useSettings } from '../../core/settingsStore';
import { typingScrollTarget } from '../../utils/caretGeometry';
import { KeyGuide } from '../keyboard/Keyboard';
import { Caret } from '../typing/Caret';
import { KeyCatcher } from './gameKit';

/** Text where only the right key moves you on. Used by the race and the kingdom. */
export function TypingPassage({ text, offset, enabled, onKey, feedback = '', label = 'Race passage', guide = false }: { text: string; offset: number; enabled: boolean; onKey: (key: string) => void; feedback?: string; label?: string; guide?: boolean }) {
  const { settings } = useSettings();
  const passage = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false), [hints, setHints] = useState(() => guide && !window.matchMedia('(pointer: coarse)').matches);
  const reposition = useRef(() => {}), scrollTarget = useRef(-1);
  useEffect(() => {
    const observer = new ResizeObserver(() => reposition.current());
    if (passage.current) observer.observe(passage.current);
    const reflow = () => reposition.current(); document.fonts.addEventListener('loadingdone', reflow);
    return () => { observer.disconnect(); document.fonts.removeEventListener('loadingdone', reflow); };
  }, []);
  reposition.current = () => {
    const box = passage.current, target = box?.querySelector<HTMLElement>('[data-current="true"]'), first = box?.querySelector<HTMLElement>('[data-passage-char="0"]');
    if (!box || !target || !first) return;
    const next = typingScrollTarget(target.getBoundingClientRect().top, first.getBoundingClientRect().top, parseFloat(getComputedStyle(box).lineHeight), settings.visibleLines);
    if (Math.abs(scrollTarget.current - next) > .5) { scrollTarget.current = next; box.scrollTo({ top: next, behavior: settings.smoothLineScroll && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }); }
  };
  useLayoutEffect(() => { reposition.current(); }, [offset, text, settings.fontSize, settings.lineHeight, settings.visibleLines, settings.fontFamily, settings.smoothLineScroll]);
  // Split at the spaces so that words stay whole at the end of a line.
  let position = 0;
  const words = text.split(/(?<= )/).map(word => { const start = position; position += word.length; return { word, start }; });
  return <div className="typing-passage" data-enabled={enabled}>
    <div className="passage-surface">
      <div className="typing-area" ref={passage} data-typing-area role="region" aria-label={label} style={{ fontSize: `clamp(1.15rem, 4.4vw, ${settings.fontSize}rem)`, lineHeight: settings.lineHeight, fontFamily: typingFont(settings.fontFamily), maxHeight: `calc(${settings.lineHeight * settings.visibleLines}em + 16px)` }}>
        <div data-typing-content className="typing-content">{words.map(({ word, start }) => <span className="word" key={start}>{[...word].map((char, index) => { const at = start + index; return <span key={at} className="char" data-passage-char={at} data-current={at === offset} data-status={at < offset ? 'correct' : at === offset && feedback ? 'incorrect' : 'pending'}>{char}</span>; })}</span>)}</div>
        <Caret targetSelector={`[data-passage-char="${offset}"]`} isActive={enabled && focused && !feedback} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness}/>
      </div>
      <KeyCatcher enabled={enabled} onKey={key => { if (key.length === 1) onKey(key); }} label="Type the text shown. Only the right key moves you on." onFocusChange={setFocused}/>
    </div>
    <div className="passage-foot"><p role="status">{feedback || (enabled ? 'Only the right key moves you on.' : 'Read ahead while you wait.')}</p><button type="button" className="text-button" aria-pressed={hints} onClick={() => setHints(value => !value)}>{hints ? 'Hide the keyboard' : 'Show the keyboard'}</button></div>
    {hints && <div className="run-guide"><KeyGuide next={text[offset] ?? ' '}/></div>}
  </div>;
}
