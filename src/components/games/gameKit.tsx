import { Pause, Play, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as KeyPress, type ReactNode } from 'react';
import { useGameAttempt } from '../../hooks/useGameAttempt';
import { finishLetter, readTyped, SENTINEL } from '../typing/typedText';

export type GamePhase = 'ready' | 'playing' | 'finished';

/** Pauses when the window loses focus, the tab is hidden, or a dialog opens over the game. */
export function useAutoPause(playing: boolean, pause: () => void) {
  const latest = useRef(pause); latest.current = pause;
  useEffect(() => {
    if (!playing) return;
    const blur = () => latest.current(), hidden = () => { if (document.hidden) blur(); };
    const observer = new MutationObserver(() => { if (document.querySelector('[role="dialog"]')) blur(); });
    const header = document.querySelector('.app-header');
    if (header) observer.observe(header, { childList: true, subtree: true });
    window.addEventListener('blur', blur); document.addEventListener('visibilitychange', hidden);
    return () => { observer.disconnect(); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hidden); };
  }, [playing]);
}

/** Counts only the seconds spent playing. Read it at any moment; `reset` starts it from zero. */
export function useActiveClock(active: boolean) {
  const total = useRef(0), started = useRef<number | null>(null);
  useEffect(() => {
    if (!active) return;
    started.current = performance.now();
    return () => { if (started.current !== null) total.current += performance.now() - started.current; started.current = null; };
  }, [active]);
  const seconds = useCallback(() => (total.current + (started.current === null ? 0 : performance.now() - started.current)) / 1000, []);
  const reset = useCallback(() => { total.current = 0; if (started.current !== null) started.current = performance.now(); }, []);
  return { seconds, reset };
}

/** Phase, pause and time for one game, with unfinished attempts recorded. */
export function useGame(name: string, configuration: Record<string, unknown>) {
  const [phase, setPhase] = useState<GamePhase>('ready'), [paused, setPaused] = useState(false), [run, setRun] = useState(0);
  const active = phase === 'playing' && !paused, clock = useActiveClock(active);
  useAutoPause(phase === 'playing', () => setPaused(true));
  useGameAttempt(phase, paused, name, configuration);
  const start = useCallback(() => { clock.reset(); setPaused(false); setRun(value => value + 1); setPhase('playing'); }, [clock.reset]);
  // Lets the last move play out before the results. Stopping or starting again first calls it off.
  const ending = useRef(0); useEffect(() => () => clearTimeout(ending.current), [phase, run]);
  const finishSoon = useCallback((wait: number) => { clearTimeout(ending.current); ending.current = window.setTimeout(() => setPhase('finished'), wait); }, []);
  return { phase, paused, active, run, start, finishSoon, finish: useCallback(() => setPhase('finished'), []), setup: useCallback(() => setPhase('ready'), []), togglePause: useCallback(() => setPaused(value => !value), []), resume: useCallback(() => setPaused(false), []), seconds: clock.seconds };
}

/** Runs on Enter and stops there. Otherwise the same press can also trigger whatever takes the focus next. */
export const onEnter = (run: () => void) => (event: KeyPress) => { if (event.key !== 'Enter' || event.nativeEvent.isComposing) return; event.preventDefault(); if (!event.repeat) run(); };

/** An invisible field laid over the stage. It works with real keyboards and with the ones on phones. */
export function KeyCatcher({ enabled, onKey, label, onFocusChange }: { enabled: boolean; onKey: (key: string) => void; label: string; onFocusChange?: (focused: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null), latest = useRef({ enabled, onKey, onFocusChange }); latest.current = { enabled, onKey, onFocusChange };
  const [focused, setFocused] = useState(false);
  const change = useCallback((value: boolean) => { setFocused(value); latest.current.onFocusChange?.(value); }, []);
  useEffect(() => { if (enabled && !document.querySelector('[role="dialog"]')) input.current?.focus({ preventScroll: true }); }, [enabled]);
  useEffect(() => {
    // The first key after clicking elsewhere brings the game back, unless something else wants it.
    const listen = (event: KeyboardEvent) => {
      if (!latest.current.enabled || event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
      if (document.querySelector('[role="dialog"], [data-dropdown-open="true"]')) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, [contenteditable="true"], [role="combobox"]') || (event.key === ' ' && target?.closest?.('button, a, summary'))) return;
      event.preventDefault(); input.current?.focus({ preventScroll: true }); latest.current.onKey(event.key);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
  return <>
    <input ref={input} className="key-catcher" aria-label={label} defaultValue={SENTINEL} disabled={!enabled} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
      onFocus={() => change(true)} onBlur={() => change(false)} onPaste={event => event.preventDefault()}
      onKeyDown={event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
        if (event.key.length !== 1 && event.key !== 'Backspace') return;
        event.preventDefault(); if (!event.repeat || event.key === 'Backspace') onKey(event.key);
      }}
      onInput={event => readTyped(event.currentTarget, (event.nativeEvent as InputEvent).isComposing, onKey)} onCompositionEnd={event => finishLetter(event.currentTarget, onKey)}/>
    {enabled && !focused && <span className="catcher-note" aria-hidden="true">Type or tap here to carry on</span>}
  </>;
}

export function Hud({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <dl className="game-hud">{items.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}

/** What is on the stage before a game, and while it is paused. */
export function GameCover({ title, children, action, onAction, art }: { title: string; children?: ReactNode; action: string; onAction: () => void; art?: ReactNode }) {
  return <div className="game-cover">{art}<h2>{title}</h2>{children && <p>{children}</p>}<button type="button" className="primary-button button-large" onClick={onAction}><Play size={19} fill="currentColor"/> {action}</button></div>;
}

export function PauseCover({ onResume }: { onResume: () => void }) {
  return <GameCover title="Paused" action="Carry on" onAction={onResume}>Nothing moves until you do.</GameCover>;
}

export function GameActions({ paused, onPause, onEnd, end = 'End game', children }: { paused: boolean; onPause?: () => void; onEnd: () => void; end?: string; children?: ReactNode }) {
  return <div className="game-actions">{children}{onPause && <button type="button" className="secondary-button" onClick={onPause}>{paused ? <Play size={18}/> : <Pause size={18}/>}{paused ? 'Carry on' : 'Pause'}</button>}<button type="button" className="text-button" onClick={onEnd}><Square size={15}/> {end}</button></div>;
}

/** Little marks for each round: done, missed, current. */
export function RoundMarks({ total, results, label }: { total: number; results: boolean[]; label: string }) {
  return <ol className="round-marks" aria-label={label}>{Array.from({ length: total }, (_, index) => <li key={index} data-state={index < results.length ? results[index] ? 'won' : 'lost' : index === results.length ? 'now' : 'later'}/>)}</ol>;
}

export interface ReviewItem { label: string; right: boolean; note?: string }
/** Every round, one line each, so a mistake can be looked at again. */
export function RoundReview({ title, items, children }: { title: string; items: ReviewItem[]; children?: ReactNode }) {
  if (!items.length) return null;
  return <section className="sheet"><h2>{title}</h2>{children}<ul className="round-review">{items.map((item, index) => <li key={index} data-right={item.right}><span className="visually-hidden">{item.right ? 'Right:' : 'Missed:'}</span><code>{item.label}</code>{item.note && <small>{item.note}</small>}</li>)}</ul></section>;
}
