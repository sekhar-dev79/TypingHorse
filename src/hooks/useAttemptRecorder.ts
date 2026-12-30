import { useEffect, useRef } from 'react';
import type { EngineState } from '../core/TypingEngine';
import { object } from '../lib/activity';
import { typingSessionData } from '../lib/sessionData';
import { useAccount, type SessionKind } from './useAccount';

// A record is written once, on completion or when an active attempt is left/restarted.
// No storage or network work happens on individual keystrokes.
export function useAttemptRecorder(state: EngineState, kind: SessionKind, mode: string, metadata: Record<string, unknown>, book?: ReadonlySet<string>) {
  const watched = useRef(book); watched.current = book;
  const { user, loading, saveSession, syncAttempt } = useAccount();
  const owner = loading ? undefined : user?.id ?? null;
  const attempt = useRef<{ start: number; id: string; userId: string | null | undefined; saved: boolean; state: EngineState; mode: string; metadata: Record<string, unknown> } | null>(null);
  const account = useRef({ user, saveSession }); account.current = { user, saveSession };
  function persist(abandoned = false) {
    const current = attempt.current;
    if (!current || current.saved || current.userId !== (account.current.user?.id ?? null)) return;
    const outcome = abandoned && !current.state.isFinished ? 'abandoned' : current.state.isFailed ? 'failed' : 'completed';
    current.saved = account.current.saveSession({ id: current.id, kind, mode: current.mode, occurred_at: new Date().toISOString(), data: { ...typingSessionData(current.state, !String(object(current.metadata.configuration).textType).startsWith('custom text'), watched.current), ...current.metadata, outcome, attemptTracking: 1 } });
  }
  const persistRef = useRef(persist); persistRef.current = persist;
  useEffect(() => {
    if (attempt.current && attempt.current.start !== state.startTime) { persistRef.current(true); attempt.current = null; }
    if (!state.isStarted || state.startTime === null) return;
    if (!attempt.current) attempt.current = { start: state.startTime, id: crypto.randomUUID(), userId: owner, saved: false, state, mode, metadata };
    // A run started before the account finished loading belongs to whoever turns out to be signed in.
    if (attempt.current.userId === undefined) attempt.current.userId = owner;
    attempt.current.state = state; attempt.current.mode = mode; attempt.current.metadata = metadata;
    if (state.isFinished) persistRef.current();
  }, [state, mode, metadata, owner, syncAttempt]);
  useEffect(() => {
    const leave = (event?: PageTransitionEvent) => { if (!event?.persisted) persistRef.current(true); };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, []);
  return attempt.current?.id;
}
