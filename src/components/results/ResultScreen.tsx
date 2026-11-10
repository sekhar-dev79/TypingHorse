import { TypingReview } from './TypingReview';
import { SpeedChart } from './SpeedChart';
import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { EngineState } from '../../core/TypingEngine';
import { useAccount } from '../../hooks/useAccount';
import { useSettings } from '../../core/settingsStore';
import { SessionReport } from './SessionReport';
import { typingSessionData } from '../../lib/sessionData';
import { activityRow } from '../../lib/activity';

export function ResultScreen({state, modeLabel, onRestart, kind = 'test', configuration, managed = false, sessionId}: {state: EngineState; modeLabel: string; onRestart: () => void; kind?: 'test' | 'practice'; configuration?: Record<string, unknown>; managed?: boolean; sessionId?: string}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const {user, progress, saveSession, notice, pending, syncAttempt} = useAccount();
  const {settings} = useSettings();
  const id = useRef(sessionId ?? crypto.randomUUID());
  const saved = useRef(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const restartFromKeyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !['Escape','Tab'].includes(event.key)) return;
      if (document.querySelector('[role="dialog"], [data-dropdown-open="true"]')) return;
      if ((event.target as HTMLElement)?.closest('input, textarea, select, a, summary, .app-header')) return;
      event.preventDefault(); onRestart();
    };
    window.addEventListener('keydown', restartFromKeyboard);
    return () => window.removeEventListener('keydown', restartFromKeyboard);
  }, [onRestart]);
  const best = useMemo(() => {
    const group = activityRow({ id: id.current, kind, mode: modeLabel, occurred_at: '', data: { configuration, settings } }).group;
    return progress.sessions.reduce<number | null>((best, session) => {
      if (session.id === id.current || session.kind !== kind || session.data.isFailed === true || ['abandoned', 'stopped'].includes(String(session.data.outcome)) || typeof session.data.wpm !== 'number' || activityRow(session).group !== group) return best;
      return best === null ? session.data.wpm : Math.max(best, session.data.wpm);
    }, null);
  }, [progress.sessions, kind, modeLabel, configuration, settings]);
  useEffect(() => {
    if (!managed && user && !saved.current) {
      saved.current = saveSession({id:id.current, occurred_at:new Date().toISOString(), kind, mode:modeLabel, data:{...typingSessionData(state), settings, configuration}});
    }
  }, [user,saveSession,state,modeLabel,kind,settings,configuration,syncAttempt,managed]);
  async function exportImage() {
    if (!cardRef.current || exporting) return;
    setExporting(true); setError('');
    try {
      const { toPng } = await import('html-to-image');
      const url = await toPng(cardRef.current, {pixelRatio:2, backgroundColor:getComputedStyle(document.documentElement).getPropertyValue('--th-background')});
      const link = document.createElement('a'); link.href=url; link.download=`typinghorse-${Date.now()}.png`; link.click();
    } catch { setError('Unable to export this result. Please try again.'); }
    finally {setExporting(false);}
  }
  const seconds = Math.max(.1,state.elapsedMs / 1000);
  const words = state.words.filter(word => word.completed).length;
  const errors = state.incorrectChars + state.extraChars + state.missedChars;
  const newBest = best !== null && state.wpm > best;
  return <SessionReport reportRef={cardRef} title={newBest ? 'A new personal best.' : state.accuracy === 100 ? 'Perfectly accurate.' : 'Every session is progress.'} subtitle={modeLabel}
    metrics={[{label:'Typing speed',value:state.wpm,note:'words per minute'},{label:'Accuracy',value:`${state.accuracy}%`,note:'correct keystrokes'},{label:'Consistency',value:`${state.consistency}%`,note:'speed stability'}]}
    details={[
      {label:'Duration',value:`${seconds.toFixed(1)} seconds`},{label:'Completed words',value:words},{label:'Raw speed',value:`${state.rawWpm} WPM`},
      {label:'Correct characters',value:state.correctChars},{label:'Incorrect characters',value:state.incorrectChars},{label:'Extra characters',value:state.extraChars},
      {label:'Missed characters',value:state.missedChars},{label:'Backspaces',value:state.backspaceCount},{label:'Typed characters',value:state.totalTyped},
      {label:'Difficulty',value:settings.difficulty},{label:'Previous best',value:best === null ? 'No previous record' : `${best} WPM`},{label:'Speed difference',value:best === null ? '—' : `${state.wpm-best >= 0 ? '+' : ''}${state.wpm-best} WPM`},
    ]}
    actions={<><button className="secondary-button" onClick={onRestart}><RotateCcw size={15}/> Try again</button><button className="primary-button" disabled={exporting} onClick={exportImage}><Download size={15}/>{exporting ? 'Exporting…' : 'Save image'}</button>{error && <p role="alert">{error}</p>}</>}>
      <SpeedChart samples={state.timeline} duration={seconds}/>
      <div className="result-insights"><div><span>Characters</span><strong>{state.correctChars}<small> correct</small> / {errors}<small> errors & missed</small></strong></div><div><span>Corrections</span><strong>{state.backspaceCount}<small> backspaces</small></strong></div><div><span>Best pace</span><strong>{Math.max(state.wpm,...state.wpmSamples)}<small> WPM</small></strong></div></div>
      <TypingReview state={state}/>      <div className="report-coaching"><h2>{newBest ? `You improved by ${state.wpm - best!} WPM.` : 'Your next step'}</h2><p>{state.accuracy < 95 ? 'Slow down slightly and aim for 95% accuracy before building speed.' : state.consistency < 70 ? 'Keep your pace steady. A short daily practice can help build a more consistent rhythm.' : 'Try a broader vocabulary or a longer session to build fluency.'}</p><p>{errors} character errors · {notice || (user ? pending ? 'Waiting to sync to your account.' : 'Saved to your account.' : 'Sign in to track your progress.')}</p></div>
    </SessionReport>;
}


