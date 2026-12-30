import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Download } from 'lucide-react';
import type { SessionKind } from '../../hooks/useAccount';
import { csvCell, dayLabel, kindLabels, outcomeLabels, recordEligible, runDetail, runTitle, timeLabel, type ActivityRow } from '../../lib/activity';
import { ThemedSelect } from '../settings/ThemedSelect';
import { download, RunDetails } from './RunDetails';

const PAGE = 15;
const number = (value: number | null) => value === null ? '–' : String(Math.round(value * 10) / 10);
const clock = (value: number) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const finished = ['Completed', 'Mastered', 'Retry', 'Recorded'];

function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages < 2) return null;
  return <nav className="pager" aria-label="Pages"><button type="button" className="secondary-button" disabled={page === 0} onClick={() => onChange(page - 1)}><ArrowLeft size={18}/> Previous</button><span>{page + 1} of {pages}</span><button type="button" className="secondary-button" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>Next <ArrowRight size={18}/></button></nav>;
}

function Figures({ row }: { row: ActivityRow }) {
  const main = row.wpm !== null && row.session.kind !== 'game' ? [number(row.wpm), 'WPM'] : row.score !== null ? [number(row.score), row.scoreUnit === 'pts' ? 'points' : 'solved'] : null;
  return <><span className="run-figure">{main && <><b>{main[0]}</b> {main[1]}</>}</span><span className="run-figure run-accuracy">{row.accuracy !== null && <><b>{number(row.accuracy)}%</b> right</>}</span></>;
}

export function RunHistory({ rows }: { rows: ActivityRow[] }) {
  const [kind, setKind] = useState('all'), [period, setPeriod] = useState('all'), [outcome, setOutcome] = useState('all'), [sort, setSort] = useState('newest');
  const [query, setQuery] = useState(''), [page, setPage] = useState(0), [selected, setSelected] = useState<string | null>(null);
  const search = useDeferredValue(query.trim().toLowerCase());
  const filtered = useMemo(() => {
    const from = new Date(); from.setHours(0, 0, 0, 0); if (period !== 'all') from.setDate(from.getDate() - Number(period) + 1);
    return rows.filter(row => (kind === 'all' || row.session.kind === kind) && (period === 'all' || row.timestamp >= from.getTime())
      && (outcome === 'all' || (outcome === 'finished' ? finished.includes(row.outcome) : outcome === 'failed' ? row.outcome === 'Failed' : ['Abandoned', 'Stopped'].includes(row.outcome)))
      && search.split(/\s+/).every(word => `${runTitle(row)} ${runDetail(row)} ${row.groupLabel} ${row.session.mode}`.toLowerCase().includes(word)));
  }, [rows, kind, period, outcome, search]);
  const ordered = useMemo(() => {
    const by = { speed: (row: ActivityRow) => row.wpm, accuracy: (row: ActivityRow) => row.accuracy, time: (row: ActivityRow) => row.seconds }[sort];
    return [...filtered].sort((a, b) => sort === 'oldest' ? a.timestamp - b.timestamp : (by ? (by(b) ?? -1) - (by(a) ?? -1) : 0) || b.timestamp - a.timestamp);
  }, [filtered, sort]);
  useEffect(() => { setPage(0); setSelected(null); }, [kind, period, outcome, search, sort]);
  const pages = Math.max(1, Math.ceil(ordered.length / PAGE)), current = Math.min(page, pages - 1);
  function exportRuns() {
    const headers = ['Date (ISO)', 'Activity', 'Mode', 'Vocabulary', 'Format', 'Text type', 'Difficulty', 'Status', 'Seconds', 'WPM', 'Raw WPM', 'Accuracy %', 'Consistency %', 'Score', 'Score unit', 'Correct characters', 'Incorrect characters', 'Extra characters', 'Missed characters', 'Backspaces', 'Typed characters'];
    const values = ordered.map(row => [row.session.occurred_at, kindLabels[row.session.kind], row.session.mode, row.vocabulary, row.format, row.textType, row.difficulty, row.outcome, row.seconds, row.wpm, row.session.data.rawWpm, row.accuracy, row.consistency, row.score, row.session.kind === 'game' ? row.scoreUnit : '', ...['correctChars', 'incorrectChars', 'extraChars', 'missedChars', 'backspaceCount', 'totalTyped'].map(key => row.session.data[key])]);
    download('\uFEFF' + [headers, ...values].map(row => row.map(csvCell).join(',')).join('\r\n'), 'typinghorse-runs.csv', 'text/csv;charset=utf-8');
  }
  const narrowed = kind !== 'all' || period !== 'all' || outcome !== 'all' || query !== '';
  return <section aria-label="All runs">
    <div className="run-filters">
      <div className="segmented" role="group" aria-label="Kind of run">{Object.entries({ all: 'Everything', ...kindLabels }).map(([value, label]) => <button type="button" key={value} aria-pressed={kind === value} onClick={() => setKind(value)}>{label}</button>)}</div>
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search runs" aria-label="Search runs"/>
      <ThemedSelect label="When" hideLabel value={period} onChange={setPeriod} options={[{ value: 'all', label: 'Any time' }, { value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]}/>
      <ThemedSelect label="Result" hideLabel value={outcome} onChange={setOutcome} options={[{ value: 'all', label: 'Any result' }, { value: 'finished', label: 'Finished' }, { value: 'failed', label: 'Failed' }, { value: 'left', label: 'Left early' }]}/>
      <ThemedSelect label="Order" hideLabel value={sort} onChange={setSort} options={[{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }, { value: 'speed', label: 'Fastest first' }, { value: 'accuracy', label: 'Most accurate first' }, { value: 'time', label: 'Longest first' }]}/>
    </div>
    <div className="run-count"><p className="quiet" role="status">{filtered.length} {filtered.length === 1 ? 'run' : 'runs'}</p>{narrowed && <button type="button" className="text-button" onClick={() => { setKind('all'); setPeriod('all'); setOutcome('all'); setQuery(''); }}>Show everything</button>}<button type="button" className="text-button" disabled={!ordered.length} onClick={exportRuns}><Download size={18}/> Download as a spreadsheet</button></div>
    {ordered.length ? <ul className="run-list">{ordered.slice(current * PAGE, (current + 1) * PAGE).map(row => { const id = row.session.id, open = selected === id; return <li key={id} data-open={open || undefined}>
      <button type="button" className="run-row" aria-expanded={open} aria-controls={open ? `run-${id}` : undefined} onClick={() => setSelected(open ? null : id)}>
        <span className="run-when"><b>{dayLabel(row.timestamp)}</b> <small>{clock(row.timestamp)}</small></span>
        <span className="run-what"><b>{runTitle(row)}</b> <small>{runDetail(row)}</small></span>
        <Figures row={row}/>
        <span className="run-time">{outcomeLabels[row.outcome] && row.outcome !== 'Mastered' ? <em>{outcomeLabels[row.outcome]}</em> : timeLabel(row.seconds)}</span>
        <ChevronDown size={20} aria-hidden="true"/>
      </button>
      {open && <RunDetails id={`run-${id}`} session={row.session}/>}
    </li>; })}</ul> : <p className="sheet">Nothing matches. Try fewer filters.</p>}
    <Pager page={current} pages={pages} onChange={value => { setPage(value); setSelected(null); }}/>
  </section>;
}

/** The best run for every length, text and rule set, so like is compared with like. */
export function BestRuns({ rows }: { rows: ActivityRow[] }) {
  const all = useMemo(() => {
    const groups = new Map<string, { best: ActivityRow; count: number }>();
    for (const row of rows) {
      if (!recordEligible(row)) continue;
      const prior = groups.get(row.group), value = row.wpm ?? row.score ?? 0;
      groups.set(row.group, { count: (prior?.count ?? 0) + 1, best: !prior || value > (prior.best.wpm ?? prior.best.score ?? 0) ? row : prior.best });
    }
    return [...groups.values()];
  }, [rows]);
  const kinds = (Object.keys(kindLabels) as SessionKind[]).filter(kind => all.some(item => item.best.session.kind === kind));
  const [choice, setChoice] = useState<SessionKind>('test'), [page, setPage] = useState(0);
  const kind = kinds.includes(choice) ? choice : kinds[0];
  const shown = all.filter(item => item.best.session.kind === kind).sort((a, b) => b.count - a.count || b.best.timestamp - a.best.timestamp);
  if (!kind) return <p className="sheet">Finish a run and your best will stand here.</p>;
  return <section aria-label="Best runs">
    <div className="run-filters"><div className="segmented" role="group" aria-label="Kind of run">{kinds.map(value => <button type="button" key={value} aria-pressed={kind === value} onClick={() => { setChoice(value); setPage(0); }}>{kindLabels[value]}</button>)}</div></div>
    <p className="quiet run-count">Each length, text and set of rules has its own best.</p>
    <ul className="run-list">{shown.slice(page * PAGE, (page + 1) * PAGE).map(({ best, count }) => <li key={best.group}><div className="run-row">
      <span className="run-what"><b>{best.session.kind === 'game' || best.session.kind === 'lesson' ? runTitle(best) : runDetail(best) || runTitle(best)}</b> <small>{[best.session.kind === 'game' ? runDetail(best) : '', `${count} ${count === 1 ? 'run' : 'runs'}`].filter(Boolean).join(', ')}</small></span>
      <Figures row={best}/>
      <span className="run-time">{dayLabel(best.timestamp)}</span>
    </div></li>)}</ul>
    <Pager page={page} pages={Math.ceil(shown.length / PAGE)} onChange={setPage}/>
  </section>;
}
