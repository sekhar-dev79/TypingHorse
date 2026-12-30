import { useMemo, useState } from 'react';
import { speedIn, unitLabel, useSettings } from '../../core/settingsStore';
import type { TypingSample } from '../../core/TypingEngine';
import { useWidth } from '../../hooks/useWidth';

/** Speed over one run. Every value is also in the readout and the table below the chart. */
export function SpeedChart({ samples, duration, fromZero = true }: { samples: TypingSample[]; duration: number; fromZero?: boolean }) {
  const { settings } = useSettings(), unit = unitLabel(settings.speedUnit), speed = (wpm: number) => speedIn(wpm, settings.speedUnit);
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false), [tablePage, setTablePage] = useState(0);
  // The first second swings wildly, so it does not get to set the scale.
  const steady = useMemo(() => { const later = samples.filter(sample => sample.seconds > 1.5); return later.length > 1 ? later : samples; }, [samples]);
  const max = useMemo(() => Math.max(20, Math.ceil(steady.reduce((value, sample) => Math.max(value, sample.wpm, sample.rawWpm), 0) * 1.08 / 20) * 20), [steady]);
  const min = useMemo(() => fromZero ? 0 : Math.max(0, Math.floor(steady.reduce((value, sample) => Math.min(value, sample.wpm), max) * .92 / 10) * 10), [steady, max, fromZero]);
  const plotted = useMemo(() => samples.filter((_, index) => index % Math.max(1, Math.ceil(samples.length / 300)) === 0 || index === samples.length - 1), [samples]);
  const height = 230, left = 38, right = 10, top = 22, bottom = 30, plotWidth = width - left - right, plotHeight = height - top - bottom;
  const x = (seconds: number) => left + seconds / Math.max(.1, duration) * plotWidth;
  const y = (wpm: number) => top + plotHeight * (1 - (Math.max(min, Math.min(wpm, max)) - min) / (max - min));
  const line = (field: 'wpm' | 'rawWpm') => plotted.map(sample => `${x(sample.seconds).toFixed(1)},${y(sample[field]).toFixed(1)}`).join(' ');
  const mistakes = plotted.map((sample, index) => ({ sample, count: sample.errors - (plotted[index - 1]?.errors ?? 0) })).filter(event => event.count > 0);
  const last = samples.length - 1, current = samples[active ?? last];
  const ticks = width < 420 ? [0, .5, 1] : [0, .25, .5, .75, 1];
  function inspect(clientX: number, rect: DOMRect) {
    const time = (clientX - rect.left - left) / plotWidth * duration;
    let closest = 0;
    samples.forEach((sample, index) => { if (Math.abs(sample.seconds - time) < Math.abs(samples[closest]!.seconds - time)) closest = index; });
    setActive(closest);
  }
  function step(by: number) { setActive(value => Math.max(0, Math.min(last, (value ?? last) + by))); }
  if (!samples.length || !current) return <p className="quiet">This run was too short to draw a chart.</p>;
  return <div className="speed-chart">
    <p className="chart-legend">
      <span><svg aria-hidden="true"><line x1="0" x2="26" y1="6" y2="6" stroke="var(--th-accent)" strokeWidth="3"/></svg>Speed</span>
      <span><svg aria-hidden="true"><line x1="0" x2="26" y1="6" y2="6" stroke="var(--th-text-muted)" strokeWidth="2" strokeDasharray="4 4"/></svg>Speed counting mistakes</span>
      {mistakes.length > 0 && <span><svg aria-hidden="true"><rect x="10" width="5" height="12" rx="2" fill="var(--th-incorrect)"/></svg>Mistakes</span>}
    </p>
    <div ref={box}><svg className="timeline-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="slider" tabIndex={0} aria-label="Speed through the run" aria-valuemin={0} aria-valuemax={last} aria-valuenow={active ?? last} aria-valuetext={`${current.seconds.toFixed(0)} seconds: ${speed(current.wpm)} ${unit}, ${Math.round(current.accuracy * 10) / 10}% accuracy`}
      onPointerMove={event => inspect(event.clientX, event.currentTarget.getBoundingClientRect())} onPointerDown={event => inspect(event.clientX, event.currentTarget.getBoundingClientRect())} onPointerLeave={() => setActive(null)}
      onKeyDown={event => { const by = { ArrowLeft: -1, ArrowRight: 1, PageUp: 10, PageDown: -10 }[event.key]; if (by) { event.preventDefault(); step(by); } }}>
      <text x="0" y="11">{unit}</text>
      {[0, .5, 1].map(share => min + (max - min) * share).map(level => <g key={level}><line x1={left} x2={width - right} y1={y(level)} y2={y(level)} stroke="var(--th-divider)"/><text x={left - 8} y={y(level) + 5} textAnchor="end">{speed(level)}</text></g>)}
      {ticks.map(share => <text key={share} x={x(duration * share)} y={height - 6} textAnchor={share === 0 ? 'start' : share === 1 ? 'end' : 'middle'}>{(duration * share).toFixed(duration < 10 ? 1 : 0)}s</text>)}
      {mistakes.map(({ sample, count }) => <rect key={sample.seconds} x={x(sample.seconds) - 2} width="4" rx="2" y={top + plotHeight - Math.min(48, 8 + count * 6)} height={Math.min(48, 8 + count * 6)} fill="var(--th-incorrect)"/>)}
      <polyline points={line('rawWpm')} fill="none" stroke="var(--th-text-muted)" strokeWidth="2" strokeDasharray="4 5"/>
      <polyline points={line('wpm')} fill="none" stroke="var(--th-accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
      <g pointerEvents="none">{active !== null && <line x1={x(current.seconds)} x2={x(current.seconds)} y1={top} y2={top + plotHeight} stroke="var(--th-text-secondary)"/>}<circle cx={x(current.seconds)} cy={y(current.wpm)} r="6" fill="var(--th-accent)" stroke="var(--th-card-bg)" strokeWidth="2.5"/></g>
    </svg></div>
    <p className="timeline-readout"><strong>{current.seconds.toFixed(1)} s</strong><span>{speed(current.wpm)} {unit} on average so far</span><span>{Math.round(current.accuracy * 10) / 10}% accurate</span><span>{current.errors} {current.errors === 1 ? 'mistake' : 'mistakes'}</span></p>
    <details className="timeline-table" onToggle={event => setTableOpen(event.currentTarget.open)}><summary>See this as a table</summary>{tableOpen && <><div tabIndex={0} role="region" aria-label="Speed table"><table><thead><tr>{['Time', unit, 'With mistakes', 'Accuracy', 'Mistakes'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{samples.slice(tablePage * 100, tablePage * 100 + 100).map((sample, index) => <tr key={index}><td>{sample.seconds.toFixed(1)} s</td><td>{speed(sample.wpm)}</td><td>{speed(sample.rawWpm)}</td><td>{Math.round(sample.accuracy * 10) / 10}%</td><td>{sample.errors}</td></tr>)}</tbody></table></div>{samples.length > 100 && <div className="button-row"><button type="button" className="text-button" disabled={!tablePage} onClick={() => setTablePage(value => value - 1)}>Earlier</button><span>{tablePage + 1} of {Math.ceil(samples.length / 100)}</span><button type="button" className="text-button" disabled={(tablePage + 1) * 100 >= samples.length} onClick={() => setTablePage(value => value + 1)}>Later</button></div>}</>}</details>
  </div>;
}
