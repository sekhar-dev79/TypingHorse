import { useId, useMemo, useState } from 'react';
import type { TypingSample } from '../../core/TypingEngine';

export function SpeedChart({samples, duration}: {samples: TypingSample[]; duration:number}) {
  const [raw,setRaw] = useState(true);
  const [errors,setErrors] = useState(true);
  const [active,setActive] = useState<number|null>(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [tablePage, setTablePage] = useState(0);
  const gradient = useId();
  const peak = useMemo(() => samples.reduce((value, sample) => Math.max(value, sample.wpm), 0), [samples]);
  const max = useMemo(() => Math.max(20, Math.ceil(samples.reduce((value, sample) => Math.max(value, sample.wpm, raw ? sample.rawWpm : 0), 0)/20)*20), [samples, raw]);
  const plotted = useMemo(() => samples.filter((_, index) => index % Math.max(1, Math.ceil(samples.length / 300)) === 0 || index === samples.length - 1), [samples]);
  const width=760, height=220, left=42, right=18, top=16, bottom=30;
  const plotW=width-left-right, plotH=height-top-bottom;
  const x=(seconds:number) => left+seconds/Math.max(.1,duration)*plotW;
  const y=(wpm:number) => top+plotH*(1-wpm/max);
  const points=(field:'wpm'|'rawWpm') => plotted.map(sample=>`${x(sample.seconds)},${y(sample[field])}`).join(' ');
  const last=samples[samples.length-1];
  const current=samples[active ?? samples.length-1];
  const errorEvents = plotted.map((sample,index)=>({sample,count:sample.errors-(plotted[index-1]?.errors ?? 0)})).filter(event=>event.count>0);
  function inspect(clientX:number, rect:DOMRect) {
    const time=Math.max(0,Math.min(duration,((clientX-rect.left)/rect.width*width-left)/plotW*duration));
    let closest=0;
    samples.forEach((sample,index)=>{if (Math.abs(sample.seconds-time)<Math.abs(samples[closest]!.seconds-time)) closest=index;});
    setActive(closest);
  }
  return <section className="speed-chart" aria-label="Typing performance graph">
    <div className="chart-heading"><div><h2>Session timeline</h2><p>Your pace and mistakes, as they happened.</p></div><div className="chart-legend"><span><i/>WPM</span><label><input type="checkbox" checked={raw} onChange={e=>setRaw(e.target.checked)}/>Raw speed</label><label><input type="checkbox" checked={errors} onChange={e=>setErrors(e.target.checked)}/>Errors</label></div></div>
    <svg className="timeline-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Speed over ${duration.toFixed(1)} seconds. Peak ${peak} WPM.`} onPointerMove={e=>inspect(e.clientX,e.currentTarget.getBoundingClientRect())} onPointerLeave={()=>setActive(null)}>
      <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--th-accent)" stopOpacity=".16"/><stop offset="1" stopColor="var(--th-accent)" stopOpacity="0"/></linearGradient></defs>
      {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={width-right} y1={y(max*i/4)} y2={y(max*i/4)} stroke="var(--th-divider)" strokeDasharray="3 5"/><text x={left-10} y={y(max*i/4)+4} textAnchor="end">{Math.round(max*i/4)}</text><text x={x(duration*i/4)} y={height-6} textAnchor="middle">{(duration*i/4).toFixed(duration<10 ? 1:0)}s</text></g>)}
      <text x={left} y={10}>WPM</text>
      {last && <polygon fill={`url(#${gradient})`} points={`${x(samples[0]!.seconds)},${top+plotH} ${points('wpm')} ${x(last.seconds)},${top+plotH}`}/>}
      {raw && <polyline points={points('rawWpm')} fill="none" stroke="var(--th-text-secondary)" strokeDasharray="5 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>}
      <polyline points={points('wpm')} fill="none" stroke="var(--th-accent)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      {errors && errorEvents.map(({sample,count},index)=><g key={index}><line x1={x(sample.seconds)} x2={x(sample.seconds)} y1={top+plotH} y2={top+plotH-Math.min(50,count*7)} stroke="var(--th-incorrect)" strokeWidth="4" opacity=".65"/><title>{count} errors at {sample.seconds.toFixed(1)} seconds</title></g>)}
      {current && <g><line x1={x(current.seconds)} x2={x(current.seconds)} y1={top} y2={top+plotH} stroke="var(--th-text-muted)" strokeDasharray="3 4"/><circle cx={x(current.seconds)} cy={y(current.wpm)} r="4" fill="var(--th-background)" stroke="var(--th-accent)" strokeWidth="2"/></g>}
    </svg>
    <div className="timeline-readout" aria-live="off">{current ? <><strong>{current.seconds.toFixed(1)}s</strong><span><b>{current.wpm}</b> WPM</span><span><b>{current.rawWpm}</b> raw</span><span><b>{current.accuracy}%</b> accuracy</span><span><b>{current.errors}</b> errors so far</span></> : <span>No timeline data recorded.</span>}</div>
    {samples.length>1 && <input className="timeline-scrubber" type="range" aria-label="Inspect timeline sample" min={0} max={samples.length-1} value={active ?? samples.length-1} onChange={e=>setActive(Number(e.target.value))}/>}
    <p className="chart-footnote">Hover, tap, or use the slider to inspect every sample. Speeds are cumulative averages. Long graphs are sampled for display; error bars aggregate mistakes between plotted points.</p>
    <details className="timeline-table" onToggle={event => setTableOpen(event.currentTarget.open)}><summary>View sampled data · {samples.length} samples</summary>{tableOpen && <><div><table><thead><tr><th>Time</th><th>WPM</th><th>Raw</th><th>Accuracy</th><th>Errors</th></tr></thead><tbody>{samples.slice(tablePage*100,tablePage*100+100).map((sample,index)=><tr key={index}><td>{sample.seconds.toFixed(1)}s</td><td>{sample.wpm}</td><td>{sample.rawWpm}</td><td>{sample.accuracy}%</td><td>{sample.errors}</td></tr>)}</tbody></table></div>{samples.length > 100 && <div className="button-row"><button className="text-button" disabled={!tablePage} onClick={() => setTablePage(value => value-1)}>Previous samples</button><span>{tablePage+1} / {Math.ceil(samples.length/100)}</span><button className="text-button" disabled={(tablePage+1)*100 >= samples.length} onClick={() => setTablePage(value => value+1)}>Next samples</button></div>}</>}</details>
  </section>;
}
