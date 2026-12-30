import type { SavedSession } from '../hooks/useAccount';

/** Progress for people without an account. It never leaves the browser unless they add it to one. */
const SESSIONS = 'th-guest-sessions', LESSONS = 'th-guest-lessons', GOALS = 'th-guest-goals';
export const GUEST_LIMIT = 200;
// Full transcripts are large. Everything the charts and drills need is kept.
const heavy = ['words', 'timeline', 'wpmSamples', 'settings', 'startTime', 'endTime', 'revision'];
/** Recordings are kept for the latest runs only. */
export const GUEST_REPLAYS = 30;

export function compactSession(session: SavedSession): SavedSession {
  return { ...session, data: Object.fromEntries(Object.entries(session.data).filter(([key]) => !heavy.includes(key) || (key === 'settings' && !session.data.configuration))) };
}
const validSession = (value: unknown): value is SavedSession => {
  const row = value as SavedSession | null;
  return !!row && typeof row.id === 'string' && ['test', 'practice', 'lesson', 'game'].includes(row.kind) && typeof row.mode === 'string' && Number.isFinite(Date.parse(row.occurred_at)) && !!row.data && typeof row.data === 'object';
};
export function addGuestSession(list: SavedSession[], session: SavedSession): SavedSession[] {
  const all = [...list.filter(row => row.id !== session.id), compactSession(session)].slice(-GUEST_LIMIT);
  return all.map((row, index) => row.data.replay && index < all.length - GUEST_REPLAYS ? { ...row, data: { ...row.data, replay: null } } : row);
}

function read(key: string): unknown { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } }
function write(key: string, value: unknown): boolean { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }

export const readGuestSessions = (): SavedSession[] => { const saved = read(SESSIONS); return Array.isArray(saved) ? saved.filter(validSession) : []; };
export const readGuestLessons = (): number[] => { const saved = read(LESSONS); return Array.isArray(saved) ? saved.filter((value): value is number => Number.isInteger(value)) : []; };
export function writeGuestSessions(list: SavedSession[]): boolean {
  // When the browser is short of room, the oldest runs go first.
  for (let kept = list; ; kept = kept.slice(Math.ceil(kept.length / 2))) { if (write(SESSIONS, kept)) return true; if (kept.length <= 1) return false; }
}
export const writeGuestLessons = (list: number[]) => write(LESSONS, list);
export const readGuestGoals = () => read(GOALS);
export const writeGuestGoals = (goals: unknown) => write(GOALS, goals);
export function clearGuestStore() { for (const key of [SESSIONS, LESSONS]) try { localStorage.removeItem(key); } catch { /* Nothing was stored. */ } }
