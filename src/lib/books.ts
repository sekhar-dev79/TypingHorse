import type { SavedSession } from '../hooks/useAccount';
import { object } from './activity';

export interface BookText { chapters: { title: string; pages: string[] }[] }
export const books = [
  { id: 'alice', title: 'Alice’s Adventures in Wonderland', author: 'Lewis Carroll', part: '' },
  { id: 'moby', title: 'Moby Dick', author: 'Herman Melville', part: 'three chapters' },
] as const;
export type BookId = typeof books[number]['id'];

/** Pages are counted through the whole book, so a place is a single number. */
export const pageCount = (book: BookText) => book.chapters.reduce((sum, chapter) => sum + chapter.pages.length, 0);
export function openAt(book: BookText, place: number) {
  let left = Math.max(0, Math.min(pageCount(book) - 1, place));
  for (const [index, chapter] of book.chapters.entries()) { if (left < chapter.pages.length) return { chapter: index, title: chapter.title, page: left + 1, pages: chapter.pages.length, text: chapter.pages[left]! }; left -= chapter.pages.length; }
  throw new Error('This book has no pages.');
}
export const chapterStart = (book: BookText, chapter: number) => book.chapters.slice(0, chapter).reduce((sum, row) => sum + row.pages.length, 0);

const KEY = 'th-bookmarks';
const marks = (): Record<string, unknown> => { try { return object(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return {}; } };
/** The bookmark in this browser, or the page after the last one an account has on record. */
export function bookmark(id: BookId, sessions: readonly SavedSession[]): number {
  const own = marks()[id]; if (typeof own === 'number' && Number.isInteger(own) && own >= 0) return own;
  let latest = -1, at = 0;
  for (const row of sessions) { const config = object(row.data.configuration), when = Date.parse(row.occurred_at); if (config.book === id && typeof config.page === 'number' && row.data.outcome === 'completed' && when > at) { at = when; latest = config.page; } }
  return latest + 1;
}
export function setBookmark(id: BookId, place: number) { try { localStorage.setItem(KEY, JSON.stringify({ ...marks(), [id]: place })); } catch { /* The place is kept for this visit. */ } }
/** How many different pages have been typed to the end. */
export function pagesTyped(id: BookId, sessions: readonly SavedSession[]): number {
  return new Set(sessions.flatMap(row => { const config = object(row.data.configuration); return config.book === id && typeof config.page === 'number' && row.data.outcome === 'completed' ? [config.page] : []; })).size;
}
