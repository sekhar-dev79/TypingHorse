import { useMemo, useState } from 'react';
import { useWidth } from '../../hooks/useWidth';
import { axisTicks, dayLabel, runDetail, runTitle, trailingMean, type ActivityRow } from '../../lib/activity';

const clock = (value: number) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** One dot for each run and a line for the average of the last five. Oldest run on the left. */
export function ProgressChart({ rows, metric, goal, unit }: { rows: ActivityRow[]; metric: 'speed' | 'accuracy'; goal: number | null; unit: string }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null), [open, setOpen] = useState(false);
  const plotted = useMemo(() => rows.flatMap(row => { const value = metric === 'accuracy' ? row.accuracy : row.wpm ?? row.score; return value === null ? [] : [{ row, value }]; }), [rows, metric]);
  const values = useMemo(() => plotted.map(item => item.value), [plotted]);
  const average = useMemo(() => trailingMean(values), [values]);
  if (plotted.length < 2) return <p className="quiet progress-chart-empty">Two finished runs draw the first line here.</p>;

  const low = Math.min(...values), high = Math.max(...values);
  // A goal far away from every run would squash them all into one flat line.
  const shownGoal = goal !== null && goal > low - 25 && goal < high + 25 ? goal : null;
  const ticks = axisTicks(Math.min(low, shownGoal ?? low) - (metric === 'accuracy' ? 1 : 3), Math.min(metric === 'accuracy' ? 100 : Infinity, Math.max(high, shownGoal ?? high) + 1));
  const from = ticks[0]!, to = ticks[ticks.length - 1]!;
  const height = 260, left = 46, right = 14, top = 26, bottom = 32, plotWidth = width - left - right, plotHeight = height - top - bottom, last = plotted.length - 1;
  const x = (index: number) => left + index / last * plotWidth;
  const y = (value: number) => top + plotHeight * (1 - (value - from) / (to - from));
  const chosen = Math.min(active ?? last, last), current = plotted[chosen]!;
  const show = (value: number) => metric === 'accuracy' ? `${Math.round(value * 10) / 10}%` : `${Math.round(value)} ${unit}`;
  const inspect = (event: React.PointerEvent<SVGSVGElement>) => {
    const share = (event.clientX - event.currentTarget.getBoundingClientRect().left - left) / plotWidth;
    setActive(Math.max(0, Math.min(last, Math.round(share * last))));
  };
  const step = (by: number) => setActive(value => Math.max(0, Math.min(last, (value ?? last) + by)));

  return <div className="progress-chart">
    <p className="chart-legend">
      <span><svg aria-hidden="true"><line x1="0" x2="26" y1="6" y2="6" stroke="var(--th-accent)" strokeWidth="3"/></svg>Average of five runs</span>
      <span><svg aria-hidden="true"><circle cx="13" cy="6" r="4" fill="var(--th-text-muted)"/></svg>One run</span>
    </p>
    <div ref={box}><svg className="timeline-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="slider" tabIndex={0} aria-label={metric === 'accuracy' ? 'Accuracy of each run' : 'Result of each run'}
      aria-valuemin={1} aria-valuemax={last + 1} aria-valuenow={chosen + 1} aria-valuetext={`${dayLabel(current.row.timestamp)}, ${runTitle(current.row)}: ${show(current.value)}, five-run average ${show(average[chosen]!)}`}
      onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={() => setActive(null)}
      onKeyDown={event => { const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: 10, PageDown: -10 }[event.key]; if (by) { event.preventDefault(); step(by); } }}>
      <text x="0" y="12">{metric === 'accuracy' ? 'Accuracy' : unit}</text>
      {ticks.map(tick => <g key={tick}><line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--th-divider)"/><text x={left - 9} y={y(tick) + 5} textAnchor="end">{tick}{metric === 'accuracy' ? '%' : ''}</text></g>)}
      {shownGoal !== null && <g><line x1={left} x2={width - right} y1={y(shownGoal)} y2={y(shownGoal)} stroke="var(--th-text-primary)" strokeWidth="1.5" strokeDasharray="6 5"/><text className="chart-goal" x={width - right} y={y(shownGoal) - 7} textAnchor="end">Goal {shownGoal}{metric === 'accuracy' ? '%' : ''}</text></g>}
      <text x={left} y={height - 6}>{dayLabel(plotted[0]!.row.timestamp)}</text>
      <text x={width - right} y={height - 6} textAnchor="end">{dayLabel(plotted[last]!.row.timestamp)}</text>
      {active !== null && <line x1={x(chosen)} x2={x(chosen)} y1={top} y2={top + plotHeight} stroke="var(--th-text-secondary)"/>}
      {plotted.map(({ row, value }, index) => <circle key={row.session.id} cx={x(index)} cy={y(value)} r="4" fill="var(--th-text-muted)" stroke="var(--th-card-bg)" strokeWidth="1.5"/>)}
      <polyline points={average.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ')} fill="none" stroke="var(--th-accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      {active !== null && <circle cx={x(chosen)} cy={y(current.value)} r="6.5" fill="var(--th-text-primary)" stroke="var(--th-card-bg)" strokeWidth="2.5"/>}
    </svg></div>
    <p className="timeline-readout"><strong>{dayLabel(current.row.timestamp)}, {clock(current.row.timestamp)}</strong><span>{runTitle(current.row)}</span><span>{show(current.value)}</span><span>Average {show(average[chosen]!)}</span></p>
    <details className="timeline-table" onToggle={event => setOpen(event.currentTarget.open)}><summary>See this as a table</summary>{open && <div tabIndex={0} role="region" aria-label="Runs in this chart"><table>
      <thead><tr>{['When', 'Run', metric === 'accuracy' ? 'Accuracy' : unit, 'Average of five'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{plotted.map(({ row, value }, index) => <tr key={row.session.id}><td>{dayLabel(row.timestamp)}</td><td>{runTitle(row)}{runDetail(row) ? `, ${runDetail(row)}` : ''}</td><td>{show(value)}</td><td>{show(average[index]!)}</td></tr>).reverse()}</tbody>
    </table></div>}</details>
  </div>;
}
