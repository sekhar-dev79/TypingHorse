import { Download, Repeat, RotateCcw, Share2 } from 'lucide-react';
import { readStory } from '../../core/replay';
import { useMemo, useRef, useState } from 'react';
import type { EngineState } from '../../core/TypingEngine';
import { speedIn, unitLabel, useSettings } from '../../core/settingsStore';
import { useAccount } from '../../hooks/useAccount';
import { AppLink } from '../../app/AppLink';
import { boardForRun } from '../../data/boards';
import { adviseRun } from '../../lib/coach';
import type { DrillFocus } from '../../lib/focus';
import { gaitFor, gaits, nextGait } from '../../lib/gaits';
import { plainWord } from '../../lib/mistakes';
import { bestFor } from '../../lib/records';
import { newRosettes } from '../../lib/rosettes';
import { dailyRide } from '../../lib/daily';
import { RosettePicture } from '../account/Rosettes';
import { Horse, TypingHorseLogo } from '../brand/Horse';
import { Keyboard, heatFrom } from '../keyboard/Keyboard';
import { exactSpeed } from '../typing/TypingWorkspace';
import '../account/progress.css';
import { RideBoard } from './RideBoard';
import { RunReplay } from './RunReplay';
import { SpeedChart } from './SpeedChart';
import { TypingReview } from './TypingReview';
import { useRestartKeys } from './useRestartKeys';

const showKey = (key: string) => key.length === 1 ? key.toUpperCase() : key;

export function ResultScreen({ state, kind, modeLabel, summary, source, nextLabel, configuration, sessionId, onRestart, onRepeat, onPractise }: { state: EngineState; kind: 'test' | 'practice'; modeLabel: string; summary: string; source?: string; nextLabel?: string; configuration: Record<string, unknown>; sessionId?: string; onRestart: () => void; onRepeat: () => void; onPractise: (focus: DrillFocus) => void }) {
  const card = useRef<HTMLDivElement>(null);
  const { user, progress, notice, pending } = useAccount();
  const { settings } = useSettings();
  const won = useMemo(() => newRosettes(progress.sessions, progress.lessons, sessionId), [progress.sessions, progress.lessons, sessionId]);
  const isDaily = configuration.textType === 'daily ride', [shared, setShared] = useState('');
  const board = boardForRun(kind, modeLabel);
  // The day comes from the run itself, since midnight may have passed.
  const ridden = isDaily && sessionId ? { id: sessionId, day: modeLabel.split(' · ')[1] ?? dailyRide().day, state } : null;
  const [exporting, setExporting] = useState(false), [error, setError] = useState('');
  useRestartKeys(onRestart);
  const best = useMemo(() => bestFor(progress.sessions, kind, modeLabel, configuration, sessionId), [progress.sessions, kind, modeLabel, configuration, sessionId]);
  const gait = gaitFor(state.wpm), next = nextGait(state.wpm);
  const advice = useMemo(() => adviseRun(state), [state]);
  const heat = useMemo(() => heatFrom(state.keyStats, settings.keyLayout), [state.keyStats, settings.keyLayout]);
  const unit = unitLabel(settings.speedUnit), speed = (wpm: number) => speedIn(wpm, settings.speedUnit), shown = settings.decimals ? speedIn(exactSpeed(state), settings.speedUnit, true) : speed(state.wpm);
  const missed = state.missedWords.filter(row => plainWord(row.word).length > 1);
  const seconds = Math.max(.1, state.elapsedMs / 1000);
  const record = best !== null && state.wpm > best;
  const title = record ? 'New personal best' : best !== null && state.wpm === best ? 'You matched your best' : state.accuracy === 100 ? 'Not one mistake' : state.accuracy >= 97 ? 'Clean run' : 'Run complete';

  async function exportImage() {
    if (!card.current || exporting) return;
    setExporting(true); setError('');
    try {
      const { toPng } = await import('html-to-image');
      const url = await toPng(card.current, { pixelRatio: 2, backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--th-card-bg').trim() });
      const link = document.createElement('a'); link.href = url; link.download = `typinghorse-${state.wpm}-wpm.png`; link.click();
    } catch { setError('The picture could not be made. Please try again.'); }
    finally { setExporting(false); }
  }

  async function share() {
    const { speeds } = state.replay ? readStory(state.replay, 12) : { speeds: [] }, top = Math.max(1, ...speeds), bars = '▁▂▃▄▅▆▇█';
    const text = `TypingHorse daily ride ${dailyRide().number}\n${state.wpm} WPM, ${Math.round(state.accuracy)}% accurate\n${speeds.map(value => bars[Math.min(7, Math.floor(value / top * 7.99))]).join('')}\nhttps://typinghorse.com/test/daily`;
    try { await navigator.clipboard.writeText(text); setShared('Copied. Paste it anywhere.'); } catch { setShared('Your browser did not allow copying.'); }
  }

  return <section className="result" data-session-result aria-labelledby="result-title">
    <div className="result-card" ref={card}>
      <div className="result-main">
        <p className="result-title" id="result-title" role="status">{title}</p>
        <p className="result-speed"><strong>{shown}</strong> {unit}{record && <span className="rosette" title={`Up from ${speed(best)} ${unit}`}><i aria-hidden="true"/>+{speed(state.wpm - best)}</span>}</p>
        <p className="quiet">{summary[0]!.toUpperCase() + summary.slice(1)}{best === null ? '. First result for this setup.' : record ? `. Your best was ${speed(best)}.` : `. Your best is ${speed(best)}.`}{source ? ` From ${source}.` : ''}</p>
      </div>
      <Horse gait={gait.id} moving className="result-horse"/>
      <dl className="result-figures">
        <div><dt>Accuracy</dt><dd>{settings.decimals ? state.accuracy.toFixed(2) : Math.round(state.accuracy * 10) / 10}%</dd></div>
        <div><dt>Steadiness</dt><dd>{state.consistency}%</dd></div>
        <div><dt>Time</dt><dd>{seconds < 60 ? `${seconds.toFixed(1)} s` : `${Math.floor(Math.round(seconds) / 60)} min${Math.round(seconds) % 60 ? ` ${Math.round(seconds) % 60} s` : ''}`}</dd></div>
      </dl>
      <GaitScale wpm={state.wpm}/>
      <p className="result-next">{next ? `${gait.label}: ${gait.note.toLowerCase()}. ${speed(next.missing)} ${unit} more and you ${next.gait.label.toLowerCase()}.` : `Gallop: ${gait.note.toLowerCase()}.`}</p>
      <div className="result-brand"><TypingHorseLogo className="w-6 h-6"/> typinghorse.com</div>
    </div>
    <div className="result-actions">
      <button type="button" className="primary-button" onClick={onRestart}><RotateCcw size={18}/> {nextLabel ?? 'Next run'} <kbd>Esc</kbd></button>
      <button type="button" className="secondary-button" onClick={onRepeat}><Repeat size={18}/> Same text again</button>
      <button type="button" className="secondary-button" disabled={exporting} onClick={exportImage}><Download size={18}/> {exporting ? 'Making the picture…' : 'Save as picture'}</button>
      <span className="quiet" role="status">{error || notice || (user ? pending ? 'Saving to your account…' : 'Saved to your account.' : 'Saved in this browser.')}</span>
    </div>

    {isDaily && <div className="new-rosettes daily-share"><div><p><strong>Daily ride {dailyRide().number} done.</strong><small>Send your result to a friend. The text is the same for them today.</small></p></div><button type="button" className="secondary-button" onClick={() => void share()}><Share2 size={18}/> Copy my result</button><span role="status" className="quiet">{shared}</span></div>}
    {board && <p><AppLink className="text-button" to={`leaderboards#${board.id}/week`}>See the leaderboard for the {board.title}</AppLink></p>}
    {ridden && <RideBoard day={ridden.day} run={ridden}/>}
    {won.length > 0 && <div className="new-rosettes" role="status">{won.slice(0, 4).map(row => <div key={row.id}><RosettePicture won/><p><strong>{row.title}</strong><small>{row.how}</small></p></div>)}</div>}

    {state.replay && <RunReplay log={state.replay} autoPlay={settings.openReplay}/>}

    {(missed.length > 0 || state.slowWords.length > 0) && <section className="sheet result-words" aria-labelledby="missed-title">
      {missed.length > 0 && <div><h2 id="missed-title">Words that went wrong</h2><p className="quiet">Every word with a wrong key, even if you fixed it. Three clean goes and a word leaves your mistake book.</p>
        <ul className="missed-words">{missed.slice(0, 18).map(row => <li key={row.word}>{row.word}{row.count > 1 && <small>{row.count}×</small>}</li>)}</ul>
        <div className="button-row"><button type="button" className="primary-button" onClick={() => onPractise({ keys: [], pairs: [], words: missed.slice(0, 16).map(row => plainWord(row.word)) })}>Practise these words</button></div></div>}
      {state.slowWords.length > 0 && <div><h2 id={missed.length ? undefined : 'missed-title'}>Right, but slow</h2><p className="quiet">These took much longer than the words around them.</p>
        <ul className="missed-words">{state.slowWords.map(row => <li key={row.word}>{row.word}<small>{speed(row.wpm)} {unit}</small></li>)}</ul></div>}
    </section>}

    <section className="result-coach" aria-labelledby="coach-title"><h2 id="coach-title">What to work on next</h2><div className="coach-cards">{advice.map(item => <article className="sheet coach-card" key={item.title}><h3>{item.title}</h3><p>{item.body}</p>{(item.keys.length > 0 || item.pairs.length > 0) && <button type="button" className="text-button" onClick={() => onPractise({ keys: item.keys.filter(key => /^[a-z]$/i.test(key)).map(key => key.toLowerCase()), pairs: item.pairs })}>Practise {[...item.keys.map(showKey), ...item.pairs].slice(0, 3).join(', ')}</button>}</article>)}</div></section>

    <div className="result-columns">
      <section className="sheet"><h2>Your speed through the run</h2><SpeedChart samples={state.timeline} duration={seconds} fromZero={settings.chartFromZero}/></section>
      <section className="sheet"><h2>Where the mistakes were</h2><Keyboard label="Keyboard coloured by mistakes in this run" heat={heat} layout={settings.keyLayout}/><HeatLegend/>
        {state.confusions.length > 0 && <ul className="mixups" aria-label="Most common mix-ups">{state.confusions.slice(0, 5).map(row => <li key={row.expected + row.typed}><kbd className="key">{row.expected === ' ' ? 'Space' : row.expected}</kbd> typed as <kbd className="key">{row.typed === ' ' ? 'Space' : row.typed}</kbd><span className="quiet"> {row.count}×</span></li>)}</ul>}
      </section>
    </div>
    <TypingReview state={state}/>
    <details className="sheet result-details"><summary>All the numbers</summary><dl className="measure-list">{([
      ['Speed counting mistakes', `${speed(state.rawWpm)} ${unit}`], ['Words finished', state.words.filter(word => word.completed).length], ['Correct letters in the text', state.correctChars], ['Wrong presses', state.incorrectChars],
      ['Extra letters', state.extraChars], ['Letters skipped', state.missedChars], ['Backspaces', state.backspaceCount], ['Keys pressed', state.totalTyped], ['Usual gap between keys', state.typicalGapMs ? `${state.typicalGapMs} ms` : '–'],
      ['Rules', settings.difficulty === 'normal' ? 'Standard' : settings.difficulty === 'expert' ? 'Stop at a wrong word' : 'Stop at a wrong key'],
    ] as [string, string | number][]).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
  </section>;
}

export const HeatLegend = () => <p className="heat-legend"><span><i data-level="0"/> Accurate</span><span><i data-level="2"/> Some mistakes</span><span><i data-level="4"/> Many</span><span>Dashed: not typed enough</span></p>;

/** The four gaits on one line, with this run marked. */
export function GaitScale({ wpm }: { wpm: number | null }) {
  const top = 110;
  return <div className="gait-scale" role="img" aria-label={wpm === null ? 'Walk, trot, canter and gallop' : `${wpm} WPM is a ${gaitFor(wpm).label.toLowerCase()}`}>{gaits.map((gait, index) => <span key={gait.id} data-reached={wpm !== null && wpm >= gait.from} style={{ flexGrow: (gaits[index + 1]?.from ?? top) - gait.from }}><b>{gait.label}</b><small>{gait.from}</small></span>)}{wpm !== null && <i style={{ left: `${Math.min(100, wpm / top * 100)}%` }}/>}</div>;
}
