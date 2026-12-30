import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { typingFont, type Settings } from '../../core/settingsStore';
import { playClick, playError } from '../../core/SoundEngine';
import { isShortcut, type EngineState } from '../../core/TypingEngine';
import type { Twist } from '../../data/twists';
import { placeInText, typingScrollTarget } from '../../utils/caretGeometry';
import { Caret } from './Caret';
import { adaptKey, restarts, watchShift } from './keyInput';
import { finishLetter, onTouch, readTyped, SENTINEL } from './typedText';
import { useSpokenWords } from './useSpokenWords';
import { Word } from './Word';

interface TypingDisplayProps {
  state: EngineState;
  processKey: (event: KeyboardEvent) => void;
  onQuickRestart: () => void;
  settings: Settings;
  label?: string;
  twists?: readonly Twist[];
  language?: string;
  /** Where the pace horse is in the text. */
  pace?: { word: number; char: number } | null;
  onCapsLock?: (on: boolean) => void;
}

// Phone keyboards report Backspace only when there is something to delete.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const selectorFor = (word: number, char: number, length: number) => length && char < length ? `[data-word-index="${word}"] > span:nth-child(${char + 1})` : `[data-word-index="${word}"]${length ? ' > span:last-child' : ''}`;

export function TypingDisplay({ state, processKey, onQuickRestart, settings, label = 'Type the text shown. Escape starts again.', twists = [], language = 'en', pace = null, onCapsLock }: TypingDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const scrollTarget = useRef(0);
  const slide = useRef({ target: 0, frame: 0, at: 0 });
  const [windowStart, setWindowStart] = useState(0);
  const rebase = useRef<{ index: number; top: number; scroll: number } | null>(null);
  const updateViewport = useRef<() => void>(() => {});
  const renderStart = state.isStarted ? Math.max(Math.min(windowStart, state.currentWordIndex), state.currentWordIndex - 120) : 0;
  const renderEnd = Math.min(state.words.length, Math.max(renderStart + 160, state.currentWordIndex + 80));
  const [isFocused, setIsFocused] = useState(true);
  const activate = useCallback(() => setIsFocused(true), []);
  const deactivate = useCallback(() => setIsFocused(false), []);
  const tape = settings.scrollStyle !== 'lines', ended = state.isFinished || state.isFailed;
  const everyLine = settings.showAllLines && !tape && state.words.length <= 220;
  useSpokenWords(state, twists.some(twist => twist.kind === 'voice'), language, settings.soundVolume);
  const focusTyping = useCallback(() => {
    fieldRef.current?.focus({ preventScroll: true });
    activate();
  }, [activate]);

  useEffect(() => {
    const update = () => updateViewport.current();
    const observer = new ResizeObserver(update), moving = slide.current;
    if (containerRef.current) observer.observe(containerRef.current);
    document.fonts.addEventListener('loadingdone', update);
    return () => { observer.disconnect(); cancelAnimationFrame(moving.frame); document.fonts.removeEventListener('loadingdone', update); };
  }, []);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    activate();
    onCapsLock?.(event.getModifierState?.('CapsLock') ?? false);
    if (restarts(event, settings.restartKey, state.isStarted)) {
      event.preventDefault();
      onQuickRestart();
      return;
    }
    if (ended || event.isComposing) return;
    if (event.key !== 'Backspace' && (event.key.length !== 1 || isShortcut(event))) return;
    // Space scrolls the page, and Firefox opens its search box on ' and /.
    if (event.key === ' ' || event.key === "'" || event.key === '/' || event.key === 'Backspace') event.preventDefault();
    if (event.key.length === 1) playClick(settings.clickSound, settings.soundVolume, event.key);
    processKey(adaptKey(event, settings));
  }, [processKey, onQuickRestart, state.isStarted, ended, settings, activate, onCapsLock]);

  useEffect(() => {
    const resumeFromKeyboard = (event: KeyboardEvent) => {
      watchShift(event);
      if (event.defaultPrevented || event.isComposing || isShortcut(event)) return;
      const again = restarts(event, settings.restartKey, state.isStarted);
      if (event.key === 'Tab' && !again) return;
      const target = event.target as HTMLElement | null;
      if (containerRef.current?.contains(target) || target === fieldRef.current) return;
      // Typing never steals keys from menus, settings, links, or editable fields.
      if (document.querySelector('[role="dialog"], [data-dropdown-open="true"]')) return;
      if (again) {
        if (target?.closest('input, textarea, select, a, summary, [contenteditable="true"], [role="combobox"], .app-header')) return;
        focusTyping(); handleKeyDown(event); return;
      }
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')) return;
      // A letter typed after choosing an option starts the run; Space and Enter still press the button.
      if (target?.closest('button, a, summary') && (event.key === ' ' || event.key.length > 1)) return;
      if (event.key.length > 1 && event.key !== 'Backspace' && event.key !== 'Dead') return;
      focusTyping();
      if (event.key === 'Dead') return;
      // The first key counts once: here, and not again in the field that now has the focus.
      event.preventDefault();
      handleKeyDown(event);
    };
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && target !== fieldRef.current) deactivate();
    };
    window.addEventListener('keydown', resumeFromKeyboard);
    window.addEventListener('keyup', watchShift);
    window.addEventListener('pointerdown', outside);
    window.addEventListener('blur', deactivate);
    return () => {
      window.removeEventListener('keydown', resumeFromKeyboard);
      window.removeEventListener('keyup', watchShift);
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('blur', deactivate);
    };
  }, [focusTyping, handleKeyDown, deactivate, state.isStarted, settings.restartKey]);

  useEffect(() => {
    if (state.isStarted && !state.lastKeyCorrect) playError(settings.errorSound, settings.soundVolume);
  }, [state.totalTyped, state.lastKeyCorrect, settings.errorSound, settings.soundVolume, state.isStarted]);

  useEffect(() => {
    // On a phone the keyboard waits for a tap.
    (onTouch() ? containerRef : fieldRef).current?.focus({ preventScroll: true });
    activate();
  }, [activate]);

  /** One line that runs past a still cursor. */
  function moveTape(container: HTMLElement, jump: boolean) {
    const word = container.querySelector<HTMLElement>(`[data-word-index="${state.currentWordIndex}"]`), moving = slide.current;
    if (!word) return;
    const letter = settings.scrollStyle === 'letter' ? word.children[state.currentCharIndex] ?? word.lastElementChild ?? word : word, box = placeInText(container, letter as HTMLElement);
    const past = settings.scrollStyle === 'letter' && state.currentCharIndex >= word.children.length ? box.width : 0;
    moving.target = Math.max(0, box.left + past - container.clientWidth * settings.scrollMargin / 100);
    if (jump || !settings.smoothLineScroll || calm()) { cancelAnimationFrame(moving.frame); moving.frame = 0; container.scrollLeft = moving.target; return; }
    if (moving.frame) return;
    let position = container.scrollLeft;
    moving.at = performance.now();
    const step = (now: number) => {
      position += (moving.target - position) * (1 - Math.exp(-(now - moving.at) / 55)); moving.at = now;
      const near = Math.abs(moving.target - position) < .6;
      container.scrollLeft = near ? moving.target : position;
      moving.frame = near ? 0 : requestAnimationFrame(step);
    };
    moving.frame = requestAnimationFrame(step);
  }

  updateViewport.current = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!state.isStarted) {
      cancelAnimationFrame(slide.current.frame); slide.current.frame = 0;
      container.scrollTo({ top: 0, left: 0, behavior: 'instant' }); scrollTarget.current = 0;
      rebase.current = null;
      if (windowStart) setWindowStart(0);
      return;
    }
    if (tape) {
      const jump = !!rebase.current;
      rebase.current = null;
      container.scrollTop = 0;
      moveTape(container, jump);
      if (state.currentWordIndex - renderStart > 96 || (windowStart > 0 && state.currentWordIndex - renderStart < 10)) {
        rebase.current = { index: 0, top: 0, scroll: 0 };
        setWindowStart(Math.max(0, state.currentWordIndex - 40));
      }
      return;
    }
    const word = container.querySelector<HTMLElement>(`[data-word-index="${state.currentWordIndex}"]`);
    if (!word) return;
    const lineHeight = parseFloat(getComputedStyle(container).lineHeight);
    const contentTop = (element: HTMLElement) => placeInText(container, element).top;
    if (rebase.current) {
      const anchor = container.querySelector<HTMLElement>(`[data-word-index="${rebase.current.index}"]`);
      const delta = anchor ? contentTop(anchor) - rebase.current.top : 0;
      container.scrollTo({ top: Math.max(0, rebase.current.scroll + delta), behavior: 'instant' });
      scrollTarget.current = -1;
      rebase.current = null;
    }
    const first = container.querySelector<HTMLElement>('[data-word-index]')!;
    const next = everyLine ? 0 : typingScrollTarget(contentTop(word), contentTop(first), lineHeight, settings.visibleLines);
    if (Math.abs(scrollTarget.current - next) > .5) {
      scrollTarget.current = next;
      container.scrollTo({ top: next, behavior: settings.smoothLineScroll && !calm() ? 'smooth' : 'instant' });
    }
    if (everyLine) return;
    // Keep only a small text window mounted, even in a 30-minute practice.
    // Trim at a measured row boundary so wrapping and visible text stay fixed.
    if (windowStart > 0 && state.currentWordIndex - renderStart < 10) {
      rebase.current = { index: state.currentWordIndex, top: contentTop(word), scroll: container.scrollTop };
      setWindowStart(Math.max(0, renderStart - 80));
    } else if (state.currentWordIndex - renderStart > 96) {
      const earlier = container.querySelector<HTMLElement>(`[data-word-index="${state.currentWordIndex - 40}"]`);
      if (earlier) {
        const rowTop = contentTop(earlier);
        const rowStart = Array.from(container.querySelectorAll<HTMLElement>('[data-word-index]')).find(item => Math.abs(contentTop(item) - rowTop) < 1);
        if (rowStart) {
          rebase.current = { index: state.currentWordIndex, top: contentTop(word), scroll: container.scrollTop };
          setWindowStart(Number(rowStart.dataset.wordIndex));
        }
      }
    }
  };
  useLayoutEffect(() => { updateViewport.current(); }, [state.revision, state.currentWordIndex, state.currentCharIndex, state.isStarted, renderStart, tape, everyLine, settings.scrollStyle, settings.scrollMargin, settings.visibleLines, settings.lineHeight, settings.fontSize, settings.fontFamily, settings.textWidth, settings.smoothLineScroll]);

  const letters = state.words[state.currentWordIndex]?.chars, count = settings.hideExtra ? letters?.filter(char => char.status !== 'extra').length ?? 0 : letters?.length ?? 0;
  const at = Math.min(state.currentCharIndex, count);
  const paceLength = pace ? state.words[pace.word]?.chars.length ?? 0 : 0;
  const area = {
    maxHeight: everyLine ? undefined : tape ? `${settings.lineHeight}em` : `calc(${settings.lineHeight * settings.visibleLines}em + 8px)`,
    fontSize: `clamp(${Math.min(1.2, settings.fontSize)}rem, ${settings.fontSize * .72}rem + 1.1cqw, ${settings.fontSize * 1.18}rem)`,
    lineHeight: settings.lineHeight,
    maxWidth: settings.textWidth && !tape ? `${settings.textWidth}ch` : undefined,
    fontFamily: typingFont(settings),
  };
  // What arrives through the hidden field: phone keyboards, and letters made with an accent key.
  const typed = (key: string) => {
    if (ended) return;
    if (key.length === 1 && key !== '\n') playClick(settings.clickSound, settings.soundVolume, key);
    processKey(new KeyboardEvent('keydown', { key }));
  };
  const sight = twists.find(twist => twist.kind === 'sight')?.id ?? (twists.some(twist => twist.id === 'dictate') ? 'dictate' : undefined);
  return (
    <div className="typing-frame" data-look={twists.find(twist => twist.kind === 'look')?.id} data-paused={settings.focusHint && !isFocused && !ended}>
      {settings.focusHint && !isFocused && !ended && (
        <button type="button" tabIndex={-1} className="focus-overlay" onClick={focusTyping}><span>Type or tap here to ride on</span></button>
      )}
      <input ref={fieldRef} className="mobile-typing-input" aria-label={label} onFocus={activate} onBlur={deactivate} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="next" defaultValue={SENTINEL}
        onPaste={event => event.preventDefault()}
        onKeyDown={event => {
          const { key, nativeEvent } = event;
          watchShift(nativeEvent);
          if (key === 'Backspace' || key === 'Escape' || key === 'Tab' || key === 'Enter') { if (key !== 'Tab' || restarts(nativeEvent, settings.restartKey, state.isStarted)) event.preventDefault(); handleKeyDown(nativeEvent); return; }
          onCapsLock?.(event.getModifierState('CapsLock'));
          if (onTouch() || key.length !== 1 || nativeEvent.isComposing || isShortcut(nativeEvent)) return;
          event.preventDefault(); handleKeyDown(nativeEvent);
        }}
        onInput={event => { activate(); readTyped(event.currentTarget, (event.nativeEvent as InputEvent).isComposing, typed); }}
        onCompositionEnd={event => finishLetter(event.currentTarget, typed)} />
      <div ref={containerRef} tabIndex={-1} role="group" aria-label="The text to type" className="typing-area" style={area}
        onKeyDown={event => { watchShift(event.nativeEvent); handleKeyDown(event.nativeEvent); }} onFocus={activate} onClick={focusTyping} onBlur={deactivate}
        data-typing-area data-tape={tape || undefined} data-running={state.isStarted || undefined} data-sight={sight} data-blind={settings.blindMode || undefined} data-typed={settings.typedEffect} data-colourful={settings.colourful || undefined} data-hide-extra={settings.hideExtra || undefined} data-highlight={settings.highlightWord || undefined} data-look-ahead={settings.lookAhead}>
        {settings.caretStyle !== 'none' && <Caret key={state.revision}
          targetSelector={selectorFor(state.currentWordIndex, at, count)}
          isActive={isFocused && !ended}
          isAfterChar={count > 0 && at >= count}
          caretStyle={settings.caretStyle}
          caretSmoothness={settings.caretSmoothness}
        />}
        {pace && <Caret key={`pace-${state.revision}`} tone="pace" targetSelector={selectorFor(pace.word, pace.char, paceLength)} isActive={state.isStarted && !ended} isAfterChar={paceLength > 0 && pace.char >= paceLength} caretStyle="line" caretSmoothness="high"/>}
        <div data-typing-content className="typing-content" style={tape ? { paddingInline: `${settings.scrollMargin}cqw 100cqw` } : { paddingBottom: everyLine ? undefined : `${settings.lineHeight * Math.max(0, settings.visibleLines - 2)}em` }}>
          {state.words.slice(renderStart, renderEnd).map((word, offset) => { const index = renderStart + offset, ahead = index - state.currentWordIndex; return (
            <span key={index} className="word-slot">
              <Word word={word} wordIndex={index} current={ahead === 0} ahead={ahead > 0 && ahead < 4 ? ahead : 0} done={ahead < 0} indicateTypos={settings.indicateTypos}/>
              {index < state.words.length - 1 && <span className="gap"> </span>}
            </span>
          ); })}
        </div>
      </div>
    </div>
  );
}
