import { useEffect, useMemo, useRef, useState } from 'react';
import { coreLessons } from '../../data/curriculum';
import type { SavedSession } from '../../hooks/useAccount';
import { useGoals } from '../../hooks/useGoals';
import { compareGroup, dailyActivity, dayLabel, kindLabels, recordEligible, runDetail, runTitle, streaks, timeLabel, type ActivityRow } from '../../lib/activity';
import { ThemedSelect } from '../settings/ThemedSelect';
import { ProgressChart } from './ProgressChart';

const SHOWN = 60;

export function ProgressOverview({ rows, lessons }: { rows: ActivityRow[]; lessons: number[] }) {
  const seconds = rows.reduce((sum, row) => sum + (row.seconds ?? 0), 0);
  const habit = useMemo(() => streaks(rows), [rows]);
  const typing = useMemo(() => rows.filter(row => ['test', 'practice'].includes(row.session.kind) && row.wpm !== null && recordEligible(row)), [rows]);
  const best = typing.reduce<number | null>((top, row) => Math.max(top ?? 0, row.wpm!), null);
  const passed = coreLessons.filter(index => lessons.includes(index)).length;
  const figures: [string, string, string][] = [
    ['Time typed', timeLabel(seconds), `${rows.length} ${rows.length === 1 ? 'run' : 'runs'}`],
    ['Days in a row', String(habit.current), `Longest: ${habit.longest}`],
    ['Best speed', best === null ? '–' : `${Math.round(best)} WPM`, best === null ? 'Take a test to set it' : 'Tests and practice'],
    ['Lessons passed', String(lessons.length), `${passed} of ${coreLessons.length} in the course`],
  ];
  return <div className="progress-overview">
    <dl className="progress-figures">{figures.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd>{value}<small>{note}</small></dd></div>)}</dl>
    <Direction rows={rows} typing={typing}/>
    <div className="progress-pair"><Days rows={rows} typedOn={habit.days}/><TimeSpent rows={rows} seconds={seconds}/></div>
  </div>;
}

function Direction({ rows, typing }: { rows: ActivityRow[]; typing: ActivityRow[] }) {
  const { goals } = useGoals();
  const [choice, setChoice] = useState('all'), [metric, setMetric] = useState<'speed' | 'accuracy'>('speed');
  const groups = useMemo(() => {
    const map = new Map<string, ActivityRow[]>();
    for (const row of rows) if (recordEligible(row)) map.set(row.group, [...map.get(row.group) ?? [], row]);
    return [...map].filter(([, items]) => items.length > 1).sort((a, b) => b[1].length - a[1].length);
  }, [rows]);
  const picked = groups.find(([key]) => key === choice)?.[1];
  // With nothing typed outside the games, the busiest game is a better start than an empty chart.
  const source = picked ?? (typing.length > 1 || !groups.length ? typing : groups[0]![1]);
  const shown = useMemo(() => [...source].sort((a, b) => a.timestamp - b.timestamp).slice(-SHOWN), [source]);
  const isGame = source[0]?.session.kind === 'game', hasAccuracy = shown.filter(row => row.accuracy !== null).length > 1;
  const view = metric === 'accuracy' && hasAccuracy ? 'accuracy' : 'speed';
  const unit = isGame ? source[0]!.scoreUnit === 'pts' ? 'points' : 'solved' : 'WPM';
  const change = useMemo(() => compareGroup(source), [source]);
  const before = view === 'accuracy' ? change.previousAccuracy : change.previous, now = view === 'accuracy' ? change.recentAccuracy : change.recent;
  const options = [...(typing.length > 1 ? [{ value: 'all', label: 'All tests and practice' }] : []), ...groups.map(([value, items]) => ({ value, label: runTitle(items[0]!), description: [runDetail(items[0]!), `${items.length} runs`].filter(Boolean).join(', ') }))];
  return <section className="sheet" aria-labelledby="direction-title">
    <div className="sheet-head"><div><h2 id="direction-title">Where you are heading</h2><p className="quiet">{verdict(before, now, view === 'accuracy' ? '%' : ` ${unit}`, change.size, view)}</p></div>
      <div className="sheet-controls">{options.length > 1 && <ThemedSelect label="Runs" hideLabel value={picked ? choice : options[0]!.value} onChange={setChoice} options={options}/>}
        {hasAccuracy && <div className="segmented" role="group" aria-label="Measure"><button type="button" aria-pressed={view === 'speed'} onClick={() => setMetric('speed')}>{isGame ? 'Score' : 'Speed'}</button><button type="button" aria-pressed={view === 'accuracy'} onClick={() => setMetric('accuracy')}>Accuracy</button></div>}</div></div>
    <ProgressChart rows={shown} metric={view} goal={isGame ? null : view === 'accuracy' ? goals.accuracy : goals.wpm} unit={unit}/>
  </section>;
}

function verdict(before: number | null, now: number | null, unit: string, size: number, metric: 'speed' | 'accuracy') {
  if (before === null || now === null) return 'A few more finished runs will show which way you are going.';
  const difference = Math.round((now - before) * 10) / 10, runs = size === 1 ? 'Your last run' : `Your last ${size} runs`, average = size === 1 ? 'was' : 'averaged';
  const lead = `${runs} ${average} ${Math.round(now * 10) / 10}${unit}`;
  if (Math.abs(difference) < (metric === 'accuracy' ? .3 : 1)) return `${lead}, level with the ${size === 1 ? 'one' : size} before.`;
  return `${lead}, ${Math.abs(difference)}${unit === '%' ? ' points' : unit} ${difference > 0 ? 'higher' : 'lower'} than the ${size === 1 ? 'one' : size} before.`;
}

/** Five weeks of keys, or a whole year of small ones, darker for more typing. Weeks start on Monday. */
function Days({ rows, typedOn }: { rows: ActivityRow[]; typedOn: number }) {
  const { goals } = useGoals();
  const [active, setActive] = useState<string | null>(null), [span, setSpan] = useState<'weeks' | 'year'>('weeks'), year = span === 'year';
  const days = useMemo(() => dailyActivity(rows, new Date(), (year ? 364 : 28) + (new Date().getDay() + 6) % 7 + 1), [rows, year]);
  // A year is wider than a phone. It opens at today.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => { if (year && strip.current) strip.current.scrollLeft = strip.current.scrollWidth; }, [year]);
  // Each month is named over the first week that starts in it.
  const months = useMemo(() => days.filter((_, index) => index % 7 === 0).map((day, week, all) => day.day.slice(5, 7) !== all[week - 1]?.day.slice(5, 7) && week < all.length - 2 ? new Date(`${day.day}T12:00:00`).toLocaleDateString(undefined, { month: 'short' }) : '').map((month, week, all) => week === 0 && (all[1] || all[2]) ? '' : month), [days]);
  const level = (day: typeof days[number]) => !day.count ? 0 : day.seconds >= goals.minutes * 60 ? 3 : day.seconds >= goals.minutes * 30 ? 2 : 1;
  const current = days.find(day => day.day === active) ?? days[days.length - 1]!;
  const typed = days.filter(day => day.count).length;
  const name = (day: string) => dayLabel(Date.parse(`${day}T12:00:00`));
  return <section className="sheet days-sheet" data-span={span} aria-labelledby="days-title"><div className="sheet-head"><div><h2 id="days-title">Days you typed</h2>
      <p className="quiet">{typedOn} {typedOn === 1 ? 'day' : 'days'} so far. Short and often beats long and rare.</p></div>
      <div className="segmented" role="group" aria-label="How far back">{([['weeks', '5 weeks'], ['year', 'Year']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={span === value} onClick={() => { setSpan(value); setActive(null); }}>{label}</button>)}</div></div>
    {year ? <div className="year-strip" ref={strip} tabIndex={0} role="img" aria-label={`You typed on ${typed} of the last ${days.length} days`} onPointerLeave={() => setActive(null)}><div className="year-keys">
      {months.map((month, week) => <b key={week} style={{ gridColumn: week + 1 }}>{month}</b>)}
      {days.map((day, index) => <span key={day.day} style={{ gridColumn: Math.floor(index / 7) + 1, gridRow: index % 7 + 2 }} data-level={level(day)} data-active={day === current && active !== null || undefined} onPointerEnter={() => setActive(day.day)} onPointerDown={() => setActive(day.day)}/>)}
    </div></div> : <div className="day-keys" role="img" aria-label={`You typed on ${typed} of the last ${days.length} days`} onPointerLeave={() => setActive(null)}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, index) => <b key={index}>{letter}</b>)}
      {days.map(day => <span key={day.day} data-level={level(day)} data-active={day === current && active !== null || undefined} onPointerEnter={() => setActive(day.day)} onPointerDown={() => setActive(day.day)}>{Number(day.day.slice(-2))}</span>)}
    </div>}
    <p className="timeline-readout"><strong>{name(current.day)}</strong><span>{current.count ? `${timeLabel(current.seconds)} in ${current.count} ${current.count === 1 ? 'run' : 'runs'}` : 'No typing'}</span></p>
    <p className="heat-legend day-legend"><span><i data-level="1"/> Some</span><span><i data-level="2"/> Half your goal</span><span><i data-level="3"/> {goals.minutes} minutes or more</span></p>
  </section>;
}

function TimeSpent({ rows, seconds }: { rows: ActivityRow[]; seconds: number }) {
  const parts = (Object.entries(kindLabels) as [SavedSession['kind'], string][]).map(([kind, label]) => { const own = rows.filter(row => row.session.kind === kind); return { kind, label, runs: own.length, seconds: own.reduce((sum, row) => sum + (row.seconds ?? 0), 0) }; });
  const top = Math.max(1, ...parts.map(part => part.seconds)), unfinished = rows.filter(row => ['Abandoned', 'Stopped'].includes(row.outcome)).length;
  return <section className="sheet" aria-labelledby="time-title"><h2 id="time-title">Where the time goes</h2>
    <p className="quiet">{seconds ? 'All your typing, by kind.' : 'Your typing time will add up here.'}</p>
    <ul className="bar-list">{parts.map(part => <li key={part.kind} title={`${part.label}: ${part.runs} runs, ${timeLabel(part.seconds)}`}><span>{part.label} <small>{part.runs} {part.runs === 1 ? 'run' : 'runs'}</small></span><strong>{timeLabel(part.seconds)}</strong><i style={{ width: `${part.seconds / top * 100}%` }}/></li>)}</ul>
    {unfinished > 0 && <p className="quiet">{unfinished} {unfinished === 1 ? 'run was' : 'runs were'} left before the end. The time still counts.</p>}
  </section>;
}
