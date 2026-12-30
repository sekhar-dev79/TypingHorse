export type Platform = 'mac' | 'windows';
export interface Shortcut { id: string; task: string; key: string; shift?: boolean; group: 'Everyday' | 'Writing' | 'Moving around' }
/** Only combinations that a web page may handle itself, so a try never closes the tab or prints the page. */
export const shortcuts: Shortcut[] = [
  { id: 'copy', task: 'Copy the selected text', key: 'c', group: 'Everyday' },
  { id: 'paste', task: 'Paste it somewhere else', key: 'v', group: 'Everyday' },
  { id: 'cut', task: 'Cut the selected text', key: 'x', group: 'Everyday' },
  { id: 'undo', task: 'Undo what you just did', key: 'z', group: 'Everyday' },
  { id: 'redo', task: 'Do it again after undoing', key: 'z', shift: true, group: 'Everyday' },
  { id: 'all', task: 'Select everything', key: 'a', group: 'Everyday' },
  { id: 'save', task: 'Save your work', key: 's', group: 'Everyday' },
  { id: 'find', task: 'Find a word on the page', key: 'f', group: 'Everyday' },
  { id: 'print', task: 'Print the page', key: 'p', group: 'Everyday' },
  { id: 'bold', task: 'Make the text bold', key: 'b', group: 'Writing' },
  { id: 'italic', task: 'Make the text italic', key: 'i', group: 'Writing' },
  { id: 'underline', task: 'Underline the text', key: 'u', group: 'Writing' },
  { id: 'link', task: 'Add a link', key: 'k', group: 'Writing' },
  { id: 'open', task: 'Open a file', key: 'o', group: 'Everyday' },
  { id: 'start', task: 'Jump to the very start', key: 'start', group: 'Moving around' },
  { id: 'end', task: 'Jump to the very end', key: 'end', group: 'Moving around' },
];
export const SCHOOL_ROUNDS = 12;
const jumpKeys: Record<string, Record<Platform, string>> = { start: { mac: 'ArrowUp', windows: 'Home' }, end: { mac: 'ArrowDown', windows: 'End' } };
const wantedKey = (shortcut: Shortcut, platform: Platform) => jumpKeys[shortcut.key]?.[platform] ?? shortcut.key;
const names: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓' };
export function shortcutKeys(shortcut: Shortcut, platform: Platform): string[] {
  const key = wantedKey(shortcut, platform);
  return [platform === 'mac' ? '⌘' : 'Ctrl', ...(shortcut.shift ? ['Shift'] : []), names[key] ?? (key.length === 1 ? key.toUpperCase() : key)];
}
export interface Combo { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }
export function matchesShortcut(event: Combo, shortcut: Shortcut, platform: Platform): boolean {
  const main = platform === 'mac' ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  // Ctrl+Y is the older way to redo on Windows, and just as right.
  if (shortcut.id === 'redo' && platform === 'windows' && main && !event.shiftKey && event.key.toLowerCase() === 'y') return true;
  return main && !event.altKey && event.shiftKey === !!shortcut.shift && event.key.toLowerCase() === wantedKey(shortcut, platform).toLowerCase();
}
/** Missed shortcuts come back two questions later. Everything else is asked once. */
export function nextShortcut(queue: readonly string[], right: boolean): string[] {
  const [current, ...rest] = queue;
  if (!current || right) return rest;
  return [...rest.slice(0, 2), current, ...rest.slice(2)];
}
export function shortcutLesson(random = Math.random): string[] {
  const pool = shortcuts.map(shortcut => shortcut.id);
  for (let index = pool.length - 1; index > 0; index--) { const other = Math.floor(random() * (index + 1)); [pool[index], pool[other]] = [pool[other]!, pool[index]!]; }
  return pool.slice(0, SCHOOL_ROUNDS);
}
