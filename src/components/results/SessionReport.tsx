import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { AppLink } from '../../app/AppLink';
import { boardForRun } from '../../data/boards';
import { useAccount } from '../../hooks/useAccount';
import { Horse } from '../brand/Horse';

export interface ReportMetric { label: string; value: string | number; note?: string }
/** The end of a game: how it went, what to do next, and the record of it. */
export function SessionReport({ title, subtitle, metrics, details, children, actions, gameData }: { title: string; subtitle: string; metrics: ReportMetric[]; details: ReportMetric[]; children?: ReactNode; actions?: ReactNode; gameData?: Record<string, unknown> }) {
  const { user, loading, progress, saveSession, syncAttempt } = useAccount();
  const session = useRef(gameData ? { id: crypto.randomUUID(), kind: 'game' as const, mode: subtitle, occurred_at: new Date().toISOString(), data: { ...gameData, metrics, details } } : null);
  const saved = useRef(false);
  useEffect(() => { if (!loading && session.current && !saved.current) saved.current = saveSession(session.current); }, [user, loading, saveSession, syncAttempt]);
  // Enter plays again, but not in the first moment, when the last word may still be under your fingers.
  const actionRow = useRef<HTMLDivElement>(null);
  // The report starts at its heading, wherever the game was on the page.
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, []);
  useEffect(() => { const later = setTimeout(() => { if (document.activeElement === document.body) actionRow.current?.querySelector<HTMLElement>('.primary-button')?.focus({ preventScroll: true }); }, 700); return () => clearTimeout(later); }, []);
  const score = gameData?.score;
  const best = useMemo(() => progress.sessions.reduce((top, row) => row.kind === 'game' && row.mode === subtitle && row.id !== session.current?.id && typeof row.data.score === 'number' ? Math.max(top, row.data.score) : top, 0), [progress.sessions, subtitle]);
  const record = typeof score === 'number' && best > 0 && score > best;
  const board = gameData ? boardForRun('game', subtitle) : undefined;
  const good = gameData?.outcome === 'completed' && gameData.passed !== false;
  return <section data-session-result className="result game-result">
    <div className="result-card">
      <div className="result-main"><h2 className="result-title" role="status">{title}</h2><p className="quiet">{subtitle}</p>
        <dl className="result-figures game-figures">{metrics.map(metric => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd>{metric.note && <small>{metric.note}</small>}</div>)}</dl>
        {record && <p><span className="rosette"><i aria-hidden="true"/>New best, up from {best.toLocaleString()}</span></p>}
        {!record && best > 0 && typeof score === 'number' && <p className="quiet">Your best here is {best.toLocaleString()}.</p>}
      </div>
      <Horse gait={good ? 'gallop' : 'walk'} moving={good} className="result-horse"/>
      {actions && <div className="result-actions report-actions" ref={actionRow}>{actions}</div>}
    </div>
    {board && <p><AppLink className="text-button" to={`leaderboards#${board.id}/week`}>See the leaderboard for this game</AppLink></p>}
    {children}
    <details className="sheet"><summary>All the numbers</summary><dl className="measure-list">{details.map(detail => <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}{detail.note && <small> {detail.note}</small>}</dd></div>)}</dl></details>
  </section>;
}
