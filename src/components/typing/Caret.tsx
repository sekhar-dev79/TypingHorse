import { useLayoutEffect, useRef } from 'react';
import { advanceCaret, caretGeometry, caretMotionDuration } from '../../utils/caretGeometry';
import type { CaretSmoothness, CaretStyle } from '../../core/settingsStore';

interface CaretProps {
  targetSelector: string;
  isActive: boolean;
  isAfterChar?: boolean;
  caretStyle?: CaretStyle;
  caretSmoothness?: CaretSmoothness;
  /** The second cursor, which keeps the pace. */
  tone?: 'own' | 'pace';
}

// One frame loop follows the latest target across every typing surface.
export function Caret({ targetSelector, isActive, isAfterChar = false, caretStyle = 'line', caretSmoothness = 'medium', tone = 'own' }: CaretProps) {
  const element = useRef<HTMLDivElement>(null);
  const config = useRef({ targetSelector, isActive, isAfterChar, caretSmoothness });
  config.current = { targetSelector, isActive, isAfterChar, caretSmoothness };
  const measure = useRef<(snap?: boolean) => void>(() => {});
  useLayoutEffect(() => {
    const caret = element.current!;
    const container = caret.closest<HTMLElement>('[data-typing-area]')!;
    let disposed = false;
    let visible = false;
    let destination = { x: NaN, y: NaN };
    let position = { x: 0, y: 0 };
    let frame = 0;
    let lastFrame = 0;
    let duration = 0;
    let glideStarted = 0;
    let previousSmoothness = config.current.caretSmoothness;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const paint = () => { caret.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`; };
    const animate = (now: number) => {
      frame = 0;
      if (disposed) return;
      position = { x: advanceCaret(position.x, destination.x, Math.max(0, now - lastFrame), duration), y: advanceCaret(position.y, destination.y, now - lastFrame, duration) };
      if (now - glideStarted >= duration) position = { ...destination };
      lastFrame = now;
      paint();
      if (position.x !== destination.x || position.y !== destination.y) frame = requestAnimationFrame(animate);
    };
    measure.current = (snap = false) => {
      if (disposed) return;
      const { targetSelector, isActive, isAfterChar, caretSmoothness } = config.current;
      const target = container.querySelector<HTMLElement>(targetSelector);
      if (!target || !isActive) { caret.style.opacity = '0'; visible = false; cancelAnimationFrame(frame); frame = 0; return; }
      const box = container.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const { x, y, width, height } = caretGeometry(box, rect, container.scrollLeft, container.scrollTop, container.clientLeft, container.clientTop, parseFloat(getComputedStyle(target).fontSize), isAfterChar);
      if (![x,y,width,height].every(Number.isFinite)) return;
      caret.style.setProperty('--caret-width', `${width}px`);
      caret.style.setProperty('--caret-height', `${height}px`);
      caret.style.opacity = '1';
      const moved = Math.abs(destination.x - x) > .05 || Math.abs(destination.y - y) > .05;
      // Scroll/timer notifications with the same destination must not cancel a glide.
      if (visible && !moved && previousSmoothness === caretSmoothness && !snap) return;
      duration = caretMotionDuration(caretSmoothness, x - destination.x, y - destination.y, width, height, reduced.matches || snap || !visible);
      previousSmoothness = caretSmoothness;
      destination = { x, y };
      glideStarted = performance.now();
      caret.dataset.motionDuration = String(duration);
      if (!duration) {
        cancelAnimationFrame(frame); frame = 0;
        position = { x, y }; paint();
      } else if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(animate);
      }
      visible = true;
    };
    // Observe layout, not each word's changing width. Input and content edits
    // already measure synchronously after React commits.
    const resize = new ResizeObserver(() => measure.current(true));
    resize.observe(container);
    const reflow = () => measure.current(true);
    const scroll = () => measure.current();
    container.addEventListener('scroll', scroll, { passive: true, capture: true });
    window.addEventListener('resize', reflow);
    reduced.addEventListener('change', reflow);
    document.fonts.addEventListener('loadingdone', reflow);
    void document.fonts.ready.then(() => { if (!disposed) reflow(); });
    measure.current(true);
    return () => {
      disposed = true; resize.disconnect(); cancelAnimationFrame(frame);
      container.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', reflow);
      reduced.removeEventListener('change', reflow);
      document.fonts.removeEventListener('loadingdone', reflow);
    };
  }, []);
  useLayoutEffect(() => { measure.current(); });
  return <div ref={element} data-caret data-tone={tone} data-target={targetSelector} data-style={caretStyle} data-smoothness={caretSmoothness} className="typing-caret" aria-hidden="true" />;
}
