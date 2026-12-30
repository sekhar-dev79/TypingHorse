/** Kept in the hidden field, so that a phone keyboard always has something to delete. */
export const SENTINEL = '\u200b';
export const onTouch = () => window.matchMedia('(pointer: coarse)').matches;

/**
 * Hands over what landed in the hidden field, one key at a time: phone keyboards, and letters built from two presses
 * such as an accent and an e. A computer shows the accent alone at first, so there it waits for the whole letter.
 */
export function readTyped(field: HTMLInputElement, composing: boolean, onKey: (key: string) => void) {
  if (composing && !onTouch()) return;
  const value = field.value;
  field.value = SENTINEL;
  if (!value) onKey('Backspace'); else for (const key of value.replace(SENTINEL, '')) onKey(key);
}

/** The accent and its letter have become one. Phones have already handed theirs over. */
export const finishLetter = (field: HTMLInputElement, onKey: (key: string) => void) => { if (!onTouch()) readTyped(field, false, onKey); };
