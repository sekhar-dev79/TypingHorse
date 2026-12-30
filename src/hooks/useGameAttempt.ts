import { useEffect, useRef } from 'react';
import { useAccount } from './useAccount';

// Completed games are saved by SessionReport. This records starts left without a report.
export function useGameAttempt(phase: string, paused: boolean, name: string, configuration: Record<string, unknown> = {}) {
  const { user, loading, saveSession } = useAccount();
  const owner = loading ? undefined : user?.id ?? null;
  const latest = useRef({ user, saveSession, configuration, phase }); latest.current = { user, saveSession, configuration, phase };
  const run = useRef<{ id: string; owner: string | null | undefined; seconds: number; started: number | null; saved: boolean } | null>(null);
  useEffect(() => {
    if (phase === 'ready' || phase === 'finished') { run.current = null; return; }
    if (phase === 'playing' && !run.current) run.current = { id: crypto.randomUUID(), owner, seconds: 0, started: null, saved: false };
    const attempt = run.current;
    if (attempt && phase === 'playing' && !paused) attempt.started = performance.now();
    return () => { if (attempt?.started !== null && attempt?.started !== undefined) { attempt.seconds += (performance.now() - attempt.started) / 1000; attempt.started = null; } };
  }, [phase, paused]);
  useEffect(() => {
    const leave = (event?: PageTransitionEvent) => {
      if (event?.persisted) return;
      const attempt = run.current, context = latest.current;
      if (!attempt || attempt.saved || context.phase === 'finished' || (attempt.owner !== undefined && attempt.owner !== (context.user?.id ?? null))) return;
      const seconds = attempt.seconds + (attempt.started === null ? 0 : (performance.now() - attempt.started) / 1000);
      attempt.saved = context.saveSession({ id: attempt.id, kind: 'game', mode: name, occurred_at: new Date().toISOString(), data: { ...context.configuration, game: name, activeSeconds: seconds, outcome: 'abandoned', attemptTracking: 1 } });
    };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, [name]);
}
