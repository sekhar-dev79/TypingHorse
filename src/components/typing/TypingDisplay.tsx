import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Settings } from '../../core/settingsStore';
import { playClickSound, playErrorSound } from '../../core/SoundEngine';
import type { EngineState } from '../../core/TypingEngine';
import { Caret } from './Caret';
import { Word } from './Word';
import { typingScrollTarget } from '../../utils/caretGeometry';

interface TypingDisplayProps {
  state: EngineState;
  processKey: (event: KeyboardEvent) => void;
  onQuickRestart: () => void;
  settings: Settings;
}

export function TypingDisplay({ state, processKey, onQuickRestart, settings }: TypingDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>();
  const scrollTarget = useRef(0);
  const [windowStart, setWindowStart] = useState(0);
  const rebase = useRef<{ index: number; top: number; scroll: number } | null>(null);
  const updateViewport = useRef<() => void>(() => {});
  const renderStart = state.isStarted ? Math.max(Math.min(windowStart, state.currentWordIndex), state.currentWordIndex - 120) : 0;
  const renderEnd = Math.min(state.words.length, Math.max(renderStart + 160, state.currentWordIndex + 80));
  const [isFocused, setIsFocused] = useState(true);
  const activate = useCallback(() => {
    setIsFocused(true);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIsFocused(false), 15000);
  }, []);
  const deactivate = useCallback(() => { clearTimeout(idleTimer.current); setIsFocused(false); }, []);
  const focusTyping = useCallback(() => {
    const target = window.matchMedia('(pointer: coarse)').matches ? mobileRef.current : containerRef.current;
    target?.focus({ preventScroll: true });
    activate();
  }, [activate]);

  useEffect(() => {
    const update = () => updateViewport.current();
    const observer = new ResizeObserver(update);
    if (containerRef.current) observer.observe(containerRef.current);
    document.fonts.addEventListener('loadingdone', update);
    return () => { observer.disconnect(); document.fonts.removeEventListener('loadingdone', update); };
  }, []);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    activate();
    if (event.key === 'Escape' || (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey)) {
      event.preventDefault();
      onQuickRestart();
      return;
    }
    if (event.key === 'Enter' && (state.isFinished || state.isFailed)) {
      event.preventDefault();
      onQuickRestart();
      return;
    }
    if (state.isFinished || state.isFailed || event.isComposing) return;
    if (event.key !== 'Backspace' && (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)) return;
    if ((event.ctrlKey || event.metaKey) && event.key === 'v') {
      event.preventDefault();
      return;
    }
    if (event.key === ' ') event.preventDefault();

    if (settings.soundOnClick && event.key.length === 1) {
      playClickSound(settings.soundVolume);
    }
    processKey(event);
  }, [processKey, onQuickRestart, state.isFinished, state.isFailed, settings.soundOnClick, settings.soundVolume, activate]);

  useEffect(() => {
    const resumeFromKeyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || (event.key === 'Tab' && event.shiftKey)) return;
      const target = event.target as HTMLElement | null;
      if (containerRef.current?.contains(target) || target === mobileRef.current) return;
      // Typing never steals keys from menus, settings, links, or editable fields.
      if (document.querySelector('[role="dialog"], [data-dropdown-open="true"], details[open]')) return;
      if (event.key === 'Escape' || event.key === 'Tab') {
        if (target?.closest('input, textarea, select, a, summary, [contenteditable="true"], [role="combobox"], .app-header')) return;
        focusTyping(); handleKeyDown(event); return;
      }
      if (target?.closest('input, textarea, select, button, a, summary, [contenteditable="true"], [role="combobox"]')) return;
      focusTyping();
      handleKeyDown(event); // Preserve the first character used to resume.
    };
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && target !== mobileRef.current) deactivate();
    };
    window.addEventListener('keydown', resumeFromKeyboard);
    window.addEventListener('pointerdown', outside);
    window.addEventListener('blur', deactivate);
    return () => {
      window.removeEventListener('keydown', resumeFromKeyboard);
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('blur', deactivate);
    };
  }, [focusTyping, handleKeyDown, deactivate]);

  useEffect(() => {
    if (settings.soundOnError && state.isStarted && !state.lastKeyCorrect) {
      playErrorSound(settings.soundVolume);
    }
  }, [state.totalTyped, state.lastKeyCorrect, settings.soundOnError, settings.soundVolume, state.isStarted]);

  useEffect(() => {
    const el = containerRef.current;
    el?.focus({ preventScroll: true });
    activate();
    return () => clearTimeout(idleTimer.current);
  }, [activate]);

  const fontSizeRem = settings.fontSize * 1.05;
  const lineHeightMultiplier = settings.lineHeight;
  updateViewport.current = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!state.isStarted) {
      container.scrollTo({ top: 0, behavior: 'instant' }); scrollTarget.current = 0;
      rebase.current = null;
      if (windowStart) setWindowStart(0);
      return;
    }
    const word = container.querySelector<HTMLElement>(`[data-word-index="${state.currentWordIndex}"]`);
    if (!word) return;
    const lineHeight = parseFloat(getComputedStyle(container).lineHeight);
    const contentTop = (element: HTMLElement) => element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    if (rebase.current) {
      const anchor = container.querySelector<HTMLElement>(`[data-word-index="${rebase.current.index}"]`);
      const delta = anchor ? contentTop(anchor) - rebase.current.top : 0;
      container.scrollTo({ top: Math.max(0, rebase.current.scroll + delta), behavior: 'instant' });
      scrollTarget.current = -1;
      rebase.current = null;
    }
    const first = container.querySelector<HTMLElement>('[data-word-index]')!;
    const next = typingScrollTarget(contentTop(word), contentTop(first), lineHeight, settings.visibleLines);
    if (Math.abs(scrollTarget.current - next) > .5) {
      scrollTarget.current = next;
      container.scrollTo({ top: next, behavior: settings.smoothLineScroll && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    }
    // Keep only a small text window mounted, even in a 30-minute practice.
    // Trim at a measured row boundary so wrapping and visible text stay fixed.
    if (windowStart > 0 && state.currentWordIndex - renderStart < 10) {
      rebase.current = { index: state.currentWordIndex, top: contentTop(word), scroll: container.scrollTop };
      setWindowStart(Math.max(0, renderStart - 80));
    } else if (state.currentWordIndex - renderStart > 96) {
      const earlier = container.querySelector<HTMLElement>(`[data-word-index="${state.currentWordIndex - 40}"]`);
      if (earlier) {
        const rowTop = earlier.getBoundingClientRect().top;
        const rowStart = Array.from(container.querySelectorAll<HTMLElement>('[data-word-index]')).find(item => Math.abs(item.getBoundingClientRect().top - rowTop) < 1);
        if (rowStart) {
          rebase.current = { index: state.currentWordIndex, top: contentTop(word), scroll: container.scrollTop };
          setWindowStart(Number(rowStart.dataset.wordIndex));
        }
      }
    }
  };
  useLayoutEffect(() => { updateViewport.current(); }, [state.revision, state.currentWordIndex, state.currentCharIndex, state.isStarted, renderStart, settings.visibleLines, settings.lineHeight, settings.fontSize, settings.fontFamily, settings.smoothLineScroll]);

  const currentWord = state.words[state.currentWordIndex];
  const charCount = currentWord?.chars.length ?? 0;
  const caretTargetIndex = Math.min(state.currentCharIndex, charCount);

  let caretSelector: string;
  let isAfterChar = false;

  if (caretTargetIndex < charCount) {
    caretSelector = `[data-word-index="${state.currentWordIndex}"] > span:nth-child(${caretTargetIndex + 1})`;
  } else if (charCount > 0) {
    caretSelector = `[data-word-index="${state.currentWordIndex}"] > span:last-child`;
    isAfterChar = true;
  } else {
    caretSelector = `[data-word-index="${state.currentWordIndex}"]`;
  }

  return (
    <div className="relative w-full max-w-5xl mx-auto group">
      {settings.focusHint && !isFocused && !state.isFinished && !state.isFailed && (
        <div 
          className="focus-overlay absolute inset-0 z-10 flex items-center justify-center bg-(--th-background)/30 backdrop-blur-[2px] cursor-pointer rounded-xl animate-fade-in"
          onClick={focusTyping}
        >
          <span className="text-xs font-medium text-(--th-text-primary) bg-(--th-surface) px-4 py-3 rounded-lg border border-(--th-divider)">
            Type any key or click to focus
          </span>
        </div>
      )}

      <input ref={mobileRef} className="mobile-typing-input" aria-label="Mobile typing input" onFocus={activate} onBlur={deactivate} placeholder="Tap here to type on mobile" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        onKeyDown={e => { if (e.key === 'Backspace' || e.key === 'Escape' || e.key === 'Tab') handleKeyDown(e.nativeEvent); }}
        onChange={e => { activate(); for (const key of e.target.value) processKey(new KeyboardEvent('keydown', { key })); e.target.value = ''; }} />
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing test. Type the displayed words. Escape or Tab restarts."
        aria-multiline="true"
        onKeyDown={e => handleKeyDown(e.nativeEvent)}
        onFocus={activate}
        onClick={activate}
        onBlur={deactivate}
        className="relative outline-none cursor-text select-none overflow-hidden transition-opacity duration-300 py-1"
        style={{
          maxHeight: `calc(${lineHeightMultiplier * settings.visibleLines}em + 8px)`,
          overflowAnchor: 'none',
          fontSize: `${fontSizeRem}rem`,
          lineHeight: lineHeightMultiplier,
          opacity: isFocused ? 1 : 0.4,
        }}
        data-typing-area
      >
        <Caret key={state.revision}
          targetSelector={caretSelector}
          isActive={isFocused && !state.isFinished && !state.isFailed}
          isAfterChar={isAfterChar}
          caretStyle={settings.caretStyle}
          caretSmoothness={settings.caretSmoothness}
        />
        
        <div
          data-typing-content
          className="font-mono tracking-[0.02em]"
          style={{ paddingBottom: `${lineHeightMultiplier * Math.max(0, settings.visibleLines - 2)}em`, fontFamily: settings.fontFamily === "mono" ? "'JetBrains Mono', monospace" : "Inter, system-ui, sans-serif" }}
        >
          {state.words.slice(renderStart, renderEnd).map((word, offset) => { const i = renderStart + offset; return (
            <span key={i} className={`inline-block ${settings.highlightWord && i === state.currentWordIndex ? "active-word-highlight" : ""}`}>
              <Word
                word={word} wordIndex={i}
                isActive={i === state.currentWordIndex}
                activeCharIndex={i === state.currentWordIndex ? state.currentCharIndex : -1}
                blindMode={settings.blindMode} flipColors={settings.flipTestColors}
                indicateTypos={settings.indicateTypos}
              />
              {i < state.words.length - 1 && (
                <span className="inline-block opacity-0" style={{ width: '0.6em' }}>_</span>
              )}
            </span>
          ); })}
        </div>
      </div>
    </div>
  );
}
