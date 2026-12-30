import { curriculum } from '../data/curriculum';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { addGuestSession, clearGuestStore, readGuestLessons, readGuestSessions, writeGuestLessons, writeGuestSessions } from '../lib/guestStore';

export type SessionKind = 'test' | 'practice' | 'lesson' | 'game';
export interface SavedSession { id: string; kind: SessionKind; mode: string; occurred_at: string; data: Record<string, unknown> }
export interface SavedResult { id: string; date: string; wpm: number; accuracy: number; mode: string }
type QueueItem = { type: 'session'; session: SavedSession } | { type: 'lesson'; index: number; completedAt: string };
export interface Progress { lessons: number[]; results: SavedResult[]; sessions: SavedSession[] }
const empty: Progress = { lessons: [], results: [], sessions: [] };
const queueKey = (userId: string) => `th-sync-queue:${userId}`;
const readQueue = (userId: string): QueueItem[] => {
  try { const parsed: unknown = JSON.parse(localStorage.getItem(queueKey(userId)) || '[]'); return Array.isArray(parsed) ? parsed : []; }
  catch { return []; }
};
const queueIdentity = (item: QueueItem) => item.type === 'session' ? `session:${item.session.id}` : `lesson:${item.index}`;
// Fetch lightweight summaries at login; transcripts and timelines load only when opened.
const summaryFields = ['configuration', 'settings', 'wpm', 'rawWpm', 'accuracy', 'consistency', 'elapsedMs', 'isFailed', 'failReason', 'correctChars', 'incorrectChars', 'extraChars', 'missedChars', 'backspaceCount', 'totalTyped', 'lessonIndex', 'passed', 'game', 'mode', 'difficulty', 'tempo', 'duration', 'activeSeconds', 'seconds', 'elapsed', 'score', 'stats', 'records', 'metrics', 'details', 'keyStats', 'outcome', 'attemptTracking', 'lessonTitle', 'targets', 'phase', 'assessmentPassed', 'curriculumVersion', 'practicePassed', 'instructionSeconds', 'slowPairs', 'confusions', 'missedWords', 'clearedWords', 'slowWords', 'typicalGapMs', 'review', 'placementStage'];
const summarySelect = ['id', 'kind', 'mode', 'occurred_at', ...summaryFields.filter(field => field !== 'mode').map(field => `${field}:data->${field}`)].join(',');
const mergeSessions = (a: SavedSession[], b: SavedSession[]) => [...new Map([...a, ...b].map(item => [item.id, item])).values()].sort((x, y) => x.occurred_at.localeCompare(y.occurred_at) || x.id.localeCompare(y.id));

export const AccountContext = createContext<{
  user: User | null; loading: boolean; progress: Progress; notice: string; pending: number; syncAttempt: number;
  completeLesson: (index: number) => boolean; saveSession: (session: SavedSession) => boolean; retrySync: () => void;
  /** Runs kept in this browser while signed out, waiting to be added to an account. */
  guestSessions: number; importGuest: () => void; clearGuest: () => void;
}>({ user: null, loading: true, progress: empty, notice: '', pending: 0, syncAttempt: 0, completeLesson: () => false, saveSession: () => false, retrySync: () => {}, guestSessions: 0, importGuest: () => {}, clearGuest: () => {} });

function summarise(lessons: number[], sessions: SavedSession[]): Progress {
  const passed = sessions.filter(session => session.kind === 'lesson' && session.data.passed === true).map(session => session.data.lessonIndex);
  return {
    lessons: [...new Set([...lessons, ...passed.filter((index): index is number => typeof index === 'number' && index >= 0 && index < curriculum.length)])],
    sessions,
    results: sessions.filter(session => (session.kind === 'test' || session.kind === 'practice') && typeof session.data.wpm === 'number' && typeof session.data.accuracy === 'number').map(session => ({ id: session.id, date: session.occurred_at, wpm: session.data.wpm as number, accuracy: session.data.accuracy as number, mode: session.mode })),
  };
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [lessons, setLessons] = useState<number[]>([]);
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [guestRuns, setGuestRuns] = useState<SavedSession[]>(readGuestSessions);
  const [guestLessons, setGuestLessons] = useState<number[]>(readGuestLessons);
  const [loadNotice, setLoadNotice] = useState('');
  const [syncNotice, setSyncNotice] = useState('');
  const [storageNotice, setStorageNotice] = useState('');
  const notice = storageNotice || loadNotice || syncNotice;
  const [pending, setPending] = useState(0);
  const [retry, setRetry] = useState(0);
  const inFlight = useRef(false);
  const currentUserId = useRef<string | null>(null);
  const historyOwner = useRef<string | null>(null);
  const uid = user?.id ?? null;
  currentUserId.current = uid;

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => { if (active) setUser(session?.user ?? null); });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      if (error) setLoadNotice('Could not restore your session. Please sign in again.');
      if (!data.session) setLoading(false);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  const flush = useCallback(async () => {
    if (!uid || !supabase || inFlight.current) return;
    inFlight.current = true;
    try {
      while (currentUserId.current === uid) {
        const item = readQueue(uid)[0];
        if (!item) break;
        const request = item.type === 'session'
          ? supabase.from('typing_sessions').upsert({ ...item.session, user_id: uid }, { onConflict: 'id', ignoreDuplicates: true })
          : supabase.from('lesson_completions').upsert({ user_id: uid, lesson_index: item.index, completed_at: item.completedAt }, { onConflict: 'user_id,lesson_index', ignoreDuplicates: true });
        const { error } = await request;
        if (error) throw error;
        // Re-read before removal to retain items added while this request was in flight.
        const remaining = readQueue(uid).filter(entry => queueIdentity(entry) !== queueIdentity(item));
        localStorage.setItem(queueKey(uid), JSON.stringify(remaining));
        if (currentUserId.current === uid) setPending(remaining.length);
      }
      if (currentUserId.current === uid) setSyncNotice('');
    } catch {
      if (currentUserId.current === uid) setSyncNotice('Progress is waiting on this device. Check your connection and database setup, then retry sync.');
    } finally { inFlight.current = false; }
  }, [uid]);

  useEffect(() => {
    let active = true;
    const accountChanged = historyOwner.current !== uid;
    historyOwner.current = uid;
    if (accountChanged) { setLessons([]); setSessions([]); }
    setLoadNotice(''); setSyncNotice('');
    if (!uid) setStorageNotice('');
    if (!uid || !supabase) { setLoading(false); setPending(0); return; }
    const client = supabase;
    const queued = readQueue(uid);
    setPending(queued.length);
    const queuedLessons = queued.filter((item): item is Extract<QueueItem, { type: 'lesson' }> => item.type === 'lesson').map(item => item.index);
    const queuedSessions = queued.filter((item): item is Extract<QueueItem, { type: 'session' }> => item.type === 'session').map(item => item.session);
    setLessons(previous => accountChanged ? queuedLessons : [...new Set([...previous, ...queuedLessons])]);
    setSessions(previous => accountChanged ? queuedSessions : mergeSessions(previous, queuedSessions));
    setLoading(true);
    async function load() {
      try {
        const lessonResponse = await client.from('lesson_completions').select('lesson_index').eq('user_id', uid!);
        if (lessonResponse.error) throw lessonResponse.error;
        const fetched: SavedSession[] = [];
        const pageSize = 250;
        for (let offset = 0; ; offset += pageSize) {
          if (!active) return;
          const response = await client.from('typing_sessions').select(summarySelect).eq('user_id', uid!).order('occurred_at', { ascending: true }).order('id', { ascending: true }).range(offset, offset + pageSize - 1);
          if (response.error) throw response.error;
          for (const raw of response.data as unknown as Record<string, unknown>[]) {
            const { id, kind, mode, occurred_at, ...summary } = raw;
            fetched.push({ id: String(id), kind: kind as SessionKind, mode: String(mode), occurred_at: String(occurred_at), data: { ...summary, __summary: true } });
          }
          if (response.data.length < pageSize) break;
          // Let input/paint run between large history pages.
          await new Promise(resolve => setTimeout(resolve, 0));
        }
        if (!active) return;
        const latest = readQueue(uid!);
        setLessons(previous => [...new Set([...previous, ...lessonResponse.data.map(row => row.lesson_index), ...latest.filter((item): item is Extract<QueueItem, { type: 'lesson' }> => item.type === 'lesson').map(item => item.index)])]);
        setSessions(previous => mergeSessions(mergeSessions(fetched, previous), latest.filter((item): item is Extract<QueueItem, { type: 'session' }> => item.type === 'session').map(item => item.session)));
        setLoading(false);
        void flush();
      } catch {
        if (active) { setLoadNotice('Progress could not load. Check your connection and database setup, then retry sync.'); setLoading(false); }
      }
    }
    void load();
    return () => { active = false; };
  }, [uid, retry, flush]);

  const enqueue = useCallback((item: QueueItem) => {
    if (!uid) {
      const stored = item.type === 'session' ? addGuestSession(readGuestSessions(), item.session) : [...new Set([...readGuestLessons(), item.index])];
      const kept = item.type === 'session' ? writeGuestSessions(stored as SavedSession[]) : writeGuestLessons(stored as number[]);
      if (item.type === 'session') setGuestRuns(stored as SavedSession[]); else setGuestLessons(stored as number[]);
      setStorageNotice(kept ? '' : 'This browser would not keep your progress. It will last until you close the page.');
      return true;
    }
    try {
      const queue = readQueue(uid);
      if (!queue.some(entry => queueIdentity(entry) === queueIdentity(item))) queue.push(item);
      localStorage.setItem(queueKey(uid), JSON.stringify(queue));
      setStorageNotice('');
      setPending(queue.length);
      if (item.type === 'session') setSessions(previous => mergeSessions(previous, [item.session]));
      else setLessons(previous => [...new Set([...previous, item.index])]);
      void flush();
      return true;
    } catch { setStorageNotice('Could not save progress on this device. Check browser storage and try again.'); return false; }
  }, [uid, flush]);

  useEffect(() => {
    if (!uid) return;
    const retryPending = () => void flush();
    window.addEventListener('online', retryPending);
    const timer = window.setInterval(retryPending, 15000);
    return () => { window.removeEventListener('online', retryPending); window.clearInterval(timer); };
  }, [uid, flush]);
  const saveSession = useCallback((session: SavedSession) => enqueue({ type: 'session', session }), [enqueue]);
  const completeLesson = useCallback((index: number) => enqueue({ type: 'lesson', index, completedAt: new Date().toISOString() }), [enqueue]);
  const retrySync = useCallback(() => { setRetry(value => value + 1); void flush(); }, [flush]);
  const importGuest = useCallback(() => {
    if (!uid) return;
    const runs = readGuestSessions(), finished = readGuestLessons();
    if ([...runs.map(session => enqueue({ type: 'session', session })), ...finished.map(index => enqueue({ type: 'lesson', index, completedAt: new Date().toISOString() }))].every(Boolean)) {
      clearGuestStore(); setGuestRuns([]); setGuestLessons([]);
    }
  }, [uid, enqueue]);
  const clearGuest = useCallback(() => { clearGuestStore(); setGuestRuns([]); setGuestLessons([]); }, []);
  const progress = useMemo<Progress>(() => summarise(lessons, sessions), [lessons, sessions]);
  const guestProgress = useMemo<Progress>(() => summarise(guestLessons, guestRuns), [guestLessons, guestRuns]);
  return <AccountContext.Provider value={{ user, loading, progress: !uid ? guestProgress : historyOwner.current === uid ? progress : empty, notice, pending, syncAttempt: retry, completeLesson, saveSession, retrySync, guestSessions: guestRuns.length + guestLessons.length, importGuest, clearGuest }}>{children}</AccountContext.Provider>;
}
export const useAccount = () => useContext(AccountContext);
