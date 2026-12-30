import { remapKey, sameHandShift } from '../../core/layouts';
import type { Settings } from '../../core/settings';

let shift: 'ShiftLeft' | 'ShiftRight' | null = null;
/** Remembers which Shift is down. A key event alone does not say. */
export function watchShift(event: KeyboardEvent) {
  if (event.code !== 'ShiftLeft' && event.code !== 'ShiftRight') return;
  if (event.type === 'keydown') shift = event.code; else if (shift === event.code) shift = null;
}

/** Applies the rules about keyboards: another layout on the same keys, and Shift held by the other hand. */
export function adaptKey(event: KeyboardEvent, settings: Pick<Settings, 'remap' | 'keyLayout' | 'oppositeShift'>): KeyboardEvent {
  if (event.key.length !== 1 || !event.code || event.ctrlKey || event.metaKey || event.altKey) return event;
  let key = event.key;
  const upper = event.shiftKey !== (event.getModifierState('CapsLock') && /^Key/.test(event.code));
  if (settings.remap) key = remapKey(event.code, upper, settings.keyLayout) ?? key;
  // The wrong Shift types the plain letter, which then counts as a mistake.
  if (settings.oppositeShift && event.shiftKey && shift && sameHandShift(event.code, shift)) key = (settings.remap ? remapKey(event.code, false, settings.keyLayout) : remapKey(event.code, false, 'qwerty')) ?? key.toLowerCase();
  return key === event.key ? event : new KeyboardEvent('keydown', { key, code: event.code, shiftKey: event.shiftKey, bubbles: true });
}

/** True when this key press should start the run again. */
export function restarts(event: KeyboardEvent, key: Settings['restartKey'], started: boolean): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key === 'Escape') return key === 'both' || key === 'esc';
  // Before a run, Tab moves the focus and Enter presses buttons, as everywhere else on the web.
  if (!started || event.shiftKey) return false;
  return (event.key === 'Tab' && (key === 'both' || key === 'tab')) || (event.key === 'Enter' && key === 'enter');
}
export const restartKeyLabel: Record<Settings['restartKey'], string> = { both: 'Esc', esc: 'Esc', tab: 'Tab', enter: 'Enter', off: '' };
