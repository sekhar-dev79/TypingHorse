interface Rect { left: number; top: number; width: number; height: number }

// Time-based interpolation behaves the same at 60 Hz and 120 Hz. A new key
// retargets the current position instead of restarting an easing curve.
export function advanceCaret(position: number, target: number, elapsedMs: number, duration: number) {
  if (!duration || Math.abs(target - position) < .1) return target;
  return target + (position - target) * Math.exp(-Math.max(0, elapsedMs) / (duration / 3));
}

export function typingScrollTarget(rowTop: number, firstRowTop: number, lineHeight: number, visibleLines: number) {
  const row = Math.max(0, Math.round((rowTop - firstRowTop) / lineHeight));
  return Math.max(0, row - (visibleLines > 1 ? 1 : 0)) * lineHeight;
}

export function caretMotionDuration(smoothness: 'off' | 'normal' | 'medium' | 'high', dx: number, dy: number, width: number, height: number, immediate = false) {
  // Restart, Home/End, skipped words and row wraps are relocations, not keystroke glides.
  if (immediate || Math.abs(dy) > height / 2 || Math.abs(dx) > width * 12) return 0;
  return { off: 0, normal: 70, medium: 130, high: 220 }[smoothness] ?? 0;
}

/** Where an element lies in the text, whatever has been scrolled. A twist can turn or mirror the page, so then the layout is read and not the screen. */
export function placeInText(container: HTMLElement, element: HTMLElement): Rect {
  if (container.closest('[data-look]')) {
    let left = 0, top = 0;
    for (let at: HTMLElement | null = element; at && at !== container; at = at.offsetParent as HTMLElement | null) { left += at.offsetLeft; top += at.offsetTop; }
    return { left, top, width: element.offsetWidth, height: element.offsetHeight };
  }
  const box = container.getBoundingClientRect(), own = element.getBoundingClientRect();
  return { left: own.left - box.left - container.clientLeft + container.scrollLeft, top: own.top - box.top - container.clientTop + container.scrollTop, width: own.width, height: own.height };
}

export function caretGeometry(target: Rect, fontSize: number, after: boolean) {
  const height = Math.min(target.height, fontSize * 1.15);
  return {
    x: target.left + (after ? target.width : 0),
    y: target.top + (target.height - height) / 2,
    width: target.width || fontSize * .6,
    height,
  };
}
