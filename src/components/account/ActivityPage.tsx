import { useMemo, useState } from 'react';
import { Target } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';
import { activityRow } from '../../lib/activity';
import type { DrillFocus } from '../../lib/focus';
import { Horse } from '../brand/Horse';
import { KeyReport } from './KeyReport';
import { MistakeBook } from './MistakeBook';
import { Rosettes } from './Rosettes';
import { ProgressOverview } from './ProgressOverview';
import { BestRuns, RunHistory } from './RunHistory';
import './progress.css';

const views = { overview: 'Overview', mistakes: 'Mistakes', keys: 'Keys', best: 'Best runs', runs: 'All runs', rosettes: 'Rosettes' };

export default function ActivityPage({ onProfile, onPractise }: { onProfile: () => void; onPractise: (focus: DrillFocus | null) => void }) {
  const { user, progress, loading, notice, pending, retrySync } = useAccount();
  const [view, setView] = useState<keyof typeof views>('overview');
  const rows = useMemo(() => progress.sessions.map(activityRow).filter(row => Number.isFinite(row.timestamp)), [progress.sessions]);
  return <section className="progress-page">
    <header className="page-heading"><div><h1>Progress</h1><p>{user ? 'Everything you have typed, on any device.' : 'Everything you have typed in this browser.'}</p></div><button type="button" className="secondary-button" onClick={onProfile}><Target size={18}/> My goals</button></header>
    {(notice || pending > 0) && <div className="info-banner" role="status"><span>{notice || `${pending} ${pending === 1 ? 'run is' : 'runs are'} waiting to upload.`}</span><button type="button" className="text-button" onClick={retrySync}>Try again</button></div>}
    {!rows.length ? <div className="sheet progress-empty"><Horse gait="walk"/>{loading ? <p role="status">Loading your progress…</p> : <><h2>Nothing here yet</h2><p>Your first run puts a dot on the chart. A drill takes one minute.</p><button type="button" className="primary-button" onClick={() => onPractise(null)}>Start a drill</button></>}</div> : <>
      <div className="segmented progress-tabs" role="group" aria-label="Progress views">{(Object.keys(views) as (keyof typeof views)[]).map(item => <button type="button" key={item} aria-pressed={view === item} onClick={() => setView(item)}>{views[item]}</button>)}</div>
      {view === 'overview' ? <ProgressOverview rows={rows} lessons={progress.lessons}/> : view === 'mistakes' ? <MistakeBook sessions={progress.sessions} onPractise={onPractise}/> : view === 'rosettes' ? <Rosettes sessions={progress.sessions} lessons={progress.lessons}/> : view === 'keys' ? <KeyReport sessions={progress.sessions} onPractise={onPractise}/> : view === 'best' ? <BestRuns rows={rows}/> : <RunHistory rows={rows}/>}
    </>}
  </section>;
}
