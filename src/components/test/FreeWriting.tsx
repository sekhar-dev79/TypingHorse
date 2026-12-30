import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { speedIn, typingFont, unitLabel, useSettings } from '../../core/settingsStore';
import { playClick } from '../../core/SoundEngine';
import { useAccount } from '../../hooks/useAccount';
import { gaitFor } from '../../lib/gaits';
import { Horse } from '../brand/Horse';
import { ScreenTools } from '../typing/ScreenTools';

/** A pause longer than this is thinking, not typing, so it does not slow the horse. */
const THINKING_MS = 4000;

/** No text to copy. It measures how fast someone types when the words are their own, and keeps none of them. */
export function FreeWriting({ setup, summary }: { setup: ReactNode; summary: string }) {
  const { settings } = useSettings(), { saveSession } = useAccount();
  const [text, setText] = useState(''), [done, setDone] = useState(false), [setupOpen, setSetupOpen] = useState(false), [, tick] = useState(0);
  const run = useRef({ activeMs: 0, last: 0, keys: 0, fixes: 0 });
  const field = useRef<HTMLTextAreaElement>(null);
  const { activeMs, keys, fixes } = run.current, minutes = activeMs / 60000, words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wpm = minutes > .02 ? Math.round(text.length / 5 / minutes) : 0, running = keys > 0 && !done, gait = gaitFor(wpm);
  useEffect(() => { field.current?.focus({ preventScroll: true }); }, [done]);
  useEffect(() => { document.documentElement.dataset.typing = String(running); return () => { delete document.documentElement.dataset.typing; }; }, [running]);

  function press(key: string) {
    const now = performance.now(), state = run.current;
    if (state.last) state.activeMs += Math.min(THINKING_MS, now - state.last);
    state.last = now; state.keys++;
    if (key === 'Backspace') state.fixes++; else playClick(settings.clickSound, settings.soundVolume, key);
    tick(count => count + 1);
  }
  function finish() {
    if (!keys) return;
    setDone(true);
    if (words >= 5 && activeMs > 5000) saveSession({ id: crypto.randomUUID(), kind: 'practice', mode: 'Blank page', occurred_at: new Date().toISOString(), data: { wpm, elapsedMs: Math.round(activeMs), totalTyped: text.length, backspaceCount: fixes, outcome: 'completed', configuration: { textType: 'free writing', vocabulary: 'Your own words' } } });
  }
  function again() { run.current = { activeMs: 0, last: 0, keys: 0, fixes: 0 }; setText(''); setDone(false); }

  return <section className="run free-run" data-layout={settings.layout}>
    <div className="run-heading"><div><h1>Blank page</h1><p>Write whatever comes to mind. Your speed is measured, your words are never saved.</p></div><ScreenTools/></div>
    <div className="run-layout" data-running={running || done} data-panel="true">
      <aside className="run-side" aria-label="Choices for this run">
        {(running || done) && <dl className="live-stats" data-stats={settings.liveStatsStyle === 'hidden' ? 'mini' : settings.liveStatsStyle}>
          <div className="live-main"><dt>Speed</dt><dd>{wpm ? speedIn(wpm, settings.speedUnit) : '–'}<small> {unitLabel(settings.speedUnit)}</small></dd><span className="live-gait">{wpm ? gait.label : 'Settling in'}</span></div>
          <div><dt>Words</dt><dd>{words}</dd></div>
          <div><dt>Corrections</dt><dd>{keys ? Math.round(fixes / keys * 100) : 0}<small>%</small></dd></div>
        </dl>}
        <div className="run-choices"><button type="button" className="run-summary" aria-expanded={setupOpen} onClick={() => setSetupOpen(open => !open)}><span>{summary}</span><strong>{setupOpen ? 'Done' : 'Change'} <ChevronDown size={18}/></strong></button><div className="run-setup" data-open={setupOpen}>{setup}</div></div>
      </aside>
      <div className="run-sheet">
        {done && <div className="free-result"><Horse gait={gait.id}/><p><strong>{words} words in {minutes < 1 ? `${Math.round(activeMs / 1000)} seconds` : `${Math.round(minutes * 10) / 10} minutes`} of typing.</strong> {wpm ? `That is a ${gait.label.toLowerCase()} at ${speedIn(wpm, settings.speedUnit)} ${unitLabel(settings.speedUnit)}, with your own words. ` : ''}Pauses to think are not counted.</p></div>}
        <textarea ref={field} className="free-page" aria-label="Your page" readOnly={done} value={text} rows={9} spellCheck={false} style={{ fontFamily: typingFont(settings), fontSize: `${settings.fontSize * .85}rem`, lineHeight: settings.lineHeight }} placeholder="Start anywhere: what you did today, a story, a list…"
          onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); again(); } else if (event.key === 'Enter' && event.shiftKey) { event.preventDefault(); finish(); } else if (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Enter') press(event.key); }} onChange={event => setText(event.target.value)}/>
        <div className="run-foot">{done ? <button type="button" className="primary-button" onClick={again}>New page</button> : <><button type="button" className="secondary-button" disabled={!keys} onClick={finish}>Finish</button><p>Shift and Enter finishes, Esc clears the page.</p></>}</div>
      </div>
    </div>
  </section>;
}
