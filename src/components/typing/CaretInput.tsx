import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { useSettings } from '../../core/settingsStore';
import { Caret } from './Caret';

export const CaretInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function CaretInput(props, ref) {
  const { settings } = useSettings();
  const native = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [scroll, setScroll] = useState(0);
  useImperativeHandle(ref, () => native.current!);
  const value = String(props.value ?? '');
  const sync = () => {
    const input = native.current;
    if (!input) return;
    const start = input.selectionStart ?? value.length, end = input.selectionEnd ?? start;
    setSelection(previous => previous.start === start && previous.end === end ? previous : { start, end });
    setScroll(input.scrollLeft);
  };
  useLayoutEffect(sync, [value]);
  const index = Math.min(selection.start, value.length);
  return <div className="caret-input" data-typing-area style={{fontFamily: settings.fontFamily === 'mono' ? "'JetBrains Mono', monospace" : 'Inter, sans-serif'}}>
    <div data-typing-content aria-hidden="true" className="caret-input-text" style={{transform:`translateX(${-scroll}px)`}}>{value.split('').map((char, index) => <span key={index} data-input-char={index} className={focused && index >= selection.start && index < selection.end ? 'input-selected' : undefined}>{char}</span>)}<span data-input-char={value.length}>{'\u00a0'}</span></div>
    {!value && !focused && <span className="caret-input-placeholder" aria-hidden="true">{props.placeholder}</span>}
    <Caret targetSelector={`[data-input-char="${index}"]`} isActive={focused && !props.disabled && selection.start === selection.end} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness} />
    <input {...props} ref={native} placeholder="" className="caret-input-native" onFocus={event => { setFocused(true); sync(); props.onFocus?.(event); }} onBlur={event => {setFocused(false); props.onBlur?.(event);}} onScroll={event => {sync(); props.onScroll?.(event);}} onSelect={event => {sync(); props.onSelect?.(event);}} onChange={event => {sync(); props.onChange?.(event);}} />
  </div>;
});
