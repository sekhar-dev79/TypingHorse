import { useMemo, useState } from 'react';
import { useSettings } from '../../core/settingsStore';
import type { SavedSession } from '../../hooks/useAccount';
import { drillFocus, hasFocus, pairEvidence, type DrillFocus } from '../../lib/focus';
import { fingerEvidence, keyEvidence, mixUps } from '../../lib/skillInsights';
import { fingerFor, keyLabel, keyPosition } from '../../utils/fingerGuide';
import { heatFrom, Keyboard } from '../keyboard/Keyboard';
import { HeatLegend } from '../results/ResultScreen';

const MINIMUM = 10;

/** Which keys, fingers and letter pairs to work on, from everything typed so far. */
export function KeyReport({ sessions, onPractise }: { sessions: SavedSession[]; onPractise?: (focus: DrillFocus | null) => void }) {
  const { keyLayout } = useSettings().settings;
  const evidence = useMemo(() => keyEvidence(sessions), [sessions]);
  const heat = useMemo(() => heatFrom(evidence, keyLayout), [evidence, keyLayout]);
  const fingers = useMemo(() => fingerEvidence(evidence), [evidence]);
  const pairs = useMemo(() => pairEvidence(sessions).filter(row => row.count >= 3).slice(0, 6), [sessions]);
  const mixed = useMemo(() => mixUps(sessions), [sessions]);
  const focus = useMemo(() => drillFocus(sessions), [sessions]);
  const care = useMemo(() => [...heat].map(([key, row]) => ({ key, ...row, rate: row.errors / row.attempts })).filter(row => row.attempts >= MINIMUM && row.errors > 0).sort((a, b) => b.rate - a.rate).slice(0, 6), [heat]);
  const [choice, setChoice] = useState<string | null>(null);
  const picked = choice ?? care[0]?.key ?? 'f', row = heat.get(picked), wrong = mixed.filter(item => keyPosition(item.expected) === picked && item.typed !== item.expected).slice(0, 3);
  const topRate = Math.max(1, ...fingers.map(finger => finger.rate)), topPair = Math.max(1, ...pairs.map(pair => pair.ms));

  if (!evidence.length) return <section className="sheet"><h2>No keys to show yet</h2><p>A test, a drill or a lesson fills this map in.</p>{onPractise && <div className="button-row"><button type="button" className="primary-button" onClick={() => onPractise(null)}>Start a drill</button></div>}</section>;
  return <div className="key-report">
    <section className="sheet key-map" aria-labelledby="map-title">
      <div className="sheet-head"><div><h2 id="map-title">Your key map</h2><p className="quiet">Corrected mistakes count too. Pick a key to see more.</p></div>{onPractise && hasFocus(focus) && <button type="button" className="primary-button" onClick={() => onPractise(focus)}>Practise my weak spots</button>}</div>
      <Keyboard label="Your keys, coloured by mistakes" heat={heat} layout={keyLayout} minimum={MINIMUM} picked={picked} onPick={setChoice}/>
      <HeatLegend/>
      <div className="key-facts" aria-live="polite">
        <kbd className="key">{keyLabel(picked)}</kbd>
        <div><p><strong>{!row ? 'Not typed yet' : row.errors ? `${row.errors} ${row.errors === 1 ? 'mistake' : 'mistakes'} in ${row.attempts} presses` : `No mistakes in ${row.attempts} ${row.attempts === 1 ? 'press' : 'presses'}`}</strong></p>
          <p className="quiet">{fingerFor(picked)}.{wrong.length > 0 && <> Often typed as {wrong.map((item, index) => <span key={item.expected + item.typed}>{index > 0 && ', '}<kbd className="key">{item.typed === ' ' ? 'Space' : item.typed}</kbd></span>)}</>}</p></div>
        {onPractise && /^[a-z]$/.test(picked) && <button type="button" className="secondary-button" onClick={() => onPractise({ keys: [picked], pairs: [] })}>Practise {picked.toUpperCase()}</button>}
      </div>
      {care.length > 0 && <p className="key-care"><span>Worth some care:</span>{care.map(item => <button type="button" key={item.key} className="key" aria-pressed={picked === item.key} onClick={() => setChoice(item.key)} aria-label={`${keyLabel(item.key)}, ${Math.round(item.rate * 100)}% wrong`}>{keyLabel(item.key)}</button>)}</p>}
    </section>
    <div className="progress-pair">
      <section className="sheet" aria-labelledby="finger-title"><h2 id="finger-title">Mistakes by finger</h2><p className="quiet">In every 100 presses. Shorter is better.</p>
        <ul className="bar-list" data-tone="wrong">{fingers.map(finger => <li key={finger.id} title={`${finger.name}: ${finger.errors} mistakes in ${finger.attempts} presses`}><span>{finger.name} <small>{finger.attempts} presses</small></span><strong>{finger.attempts >= 20 ? finger.rate.toFixed(1) : '–'}</strong><i style={{ width: `${finger.attempts >= 20 ? finger.rate / topRate * 100 : 0}%` }}/></li>)}</ul>
      </section>
      <section className="sheet" aria-labelledby="pair-title"><h2 id="pair-title">Your slowest letter pairs</h2><p className="quiet">{pairs.length ? 'Average time from the first letter to the second.' : 'These appear after a longer run or two.'}</p>
        {pairs.length > 0 && <ul className="bar-list">{pairs.map(pair => <li key={pair.pair} title={`${pair.pair}: ${pair.ms} ms, typed ${pair.count} times`}><span><kbd className="key">{pair.pair.replace(' ', '␣')}</kbd> <small>typed {pair.count} times</small></span><strong>{pair.ms} ms</strong><i style={{ width: `${pair.ms / topPair * 100}%` }}/></li>)}</ul>}
        {onPractise && focus.pairs.length > 0 && <button type="button" className="text-button" onClick={() => onPractise({ keys: [], pairs: focus.pairs })}>Practise {focus.pairs.slice(0, 3).join(', ')}</button>}
      </section>
    </div>
  </div>;
}
