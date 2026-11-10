import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { TypingHorseLogo } from '../layout/Layout';
import { ChevronDown } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';

export interface ReportMetric { label: string; value: string | number; note?: string }
export function SessionReport({ title, subtitle, metrics, details, children, actions, reportRef, gameData }: {
  title: string; subtitle: string; metrics: ReportMetric[]; details: ReportMetric[];
  children?: ReactNode; actions?: ReactNode; reportRef?: RefObject<HTMLDivElement>; gameData?: Record<string, unknown>;
}) {
  const { user, saveSession, syncAttempt } = useAccount();
  const gameSession = useRef(gameData ? { id: crypto.randomUUID(), kind: 'game' as const, mode: subtitle, occurred_at: new Date().toISOString(), data: { ...gameData, metrics, details } } : null);
  const saved = useRef(false);
  useEffect(() => {
    if (user && gameSession.current && !saved.current) saved.current = saveSession(gameSession.current);
  }, [user, saveSession, syncAttempt]);
  return <section data-session-result className="session-result">
    <div ref={reportRef} className="session-report">
      <header className="report-heading"><p className="eyebrow">SESSION SUMMARY</p><h1>{title}</h1><p>{subtitle}</p></header>
      <dl className="report-metrics" style={{gridTemplateColumns:`repeat(${metrics.length}, minmax(0,1fr))`}}>{metrics.map(metric => <div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value}</dd>{metric.note && <small>{metric.note}</small>}</div>)}</dl>
      {children}
      <details className="report-detail-panel"><summary>Session details <span>{details.length} measurements <ChevronDown size={15}/></span></summary><dl className="report-details">{details.map(detail => <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}</dd>{detail.note && <small>{detail.note}</small>}</div>)}</dl></details>
      <div className="report-brand"><TypingHorseLogo className="w-5 h-5" /><span>typinghorse</span></div>
    </div>
    {actions && <div className="report-actions">{actions}</div>}
  </section>;
}
