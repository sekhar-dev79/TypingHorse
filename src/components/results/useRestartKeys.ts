import { useEffect } from 'react';

/** Escape or Tab starts the next run, unless a dialog, menu or form field needs those keys. */
export function useRestartKeys(onRestart: () => void) {
  useEffect(() => {
    // Keys still in flight when a run ends should not skip its result.
    const openedAt = performance.now();
    const listen = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !['Escape', 'Tab'].includes(event.key) || performance.now() - openedAt < 400) return;
      if (document.querySelector('[role="dialog"], [data-dropdown-open="true"]')) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, .app-header') || (event.key === 'Tab' && target !== document.body)) return;
      event.preventDefault(); onRestart();
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [onRestart]);
}
