import { useEffect, useMemo, useRef, useState } from 'react';
import { ChartNoAxesColumn } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';
import { useGoals } from '../../hooks/useGoals';
import { gaitFor, nextGait } from '../../lib/gaits';
import type { LearningGoals } from '../../lib/learningGoals';
import { dayPlan } from '../../lib/plan';
import { GaitScale } from '../results/ResultScreen';
import './progress.css';

const same = (a: LearningGoals, b: LearningGoals) => a.wpm === b.wpm && a.accuracy === b.accuracy && a.minutes === b.minutes;

/** Three goals, each beside where the person stands now. */
export default function ProfilePage({ onActivity, onLearn }: { onActivity: () => void; onLearn: () => void }) {
  const { user, progress } = useAccount();
  const { goals, saveGoals } = useGoals();
  const [draft, setDraft] = useState(goals), [status, setStatus] = useState<'' | 'saving' | 'saved' | 'failed'>('');
  const stored = useRef(goals);
  // Goals can arrive after the page, once the account has loaded.
  useEffect(() => { if (!same(stored.current, goals)) { setDraft(value => same(value, stored.current) ? goals : value); stored.current = goals; } }, [goals]);
  const plan = useMemo(() => dayPlan(progress.sessions, progress.lessons), [progress.sessions, progress.lessons]);
  const set = (key: keyof LearningGoals, value: number) => { setDraft(old => ({ ...old, [key]: value })); setStatus(''); };
  async function save(event: React.FormEvent) {
    event.preventDefault(); setStatus('saving');
    try { await saveGoals(draft); setStatus('saved'); } catch { setStatus('failed'); }
  }
  const minutes = plan.secondsToday / 60, speed = plan.speed, accuracy = plan.accuracy;
  const suggestion = speed === null ? null : Math.min(200, Math.ceil((speed + 4) / 5) * 5);
  const changed = !same(draft, goals);
  return <section className="goals-page">
    <header className="page-heading"><div><h1>Goals</h1><p>{user ? `${user.user_metadata.username ?? 'Your'} account, since ${new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}. ` : ''}Small goals you reach beat big ones you do not.</p></div><button type="button" className="secondary-button" onClick={onActivity}><ChartNoAxesColumn size={18}/> See my progress</button></header>
    <form className="goal-cards" onSubmit={save}>
      <Goal title="Every day" value={draft.minutes} unit={draft.minutes === 1 ? 'minute' : 'minutes'} min={3} max={60} onChange={value => set('minutes', value)} label="Minutes a day" now={`${minutes ? minutes < 10 ? Math.round(minutes * 10) / 10 : Math.round(minutes) : 'No'} minutes today`} share={minutes / draft.minutes} note="Ten minutes on most days does more than an hour on Sunday."/>
      <Goal title="Accuracy" value={draft.accuracy} unit="%" min={95} max={100} onChange={value => set('accuracy', value)} label="Accuracy goal in percent" now={accuracy === null ? 'No runs yet' : `${Math.round(accuracy * 10) / 10}% lately`} share={accuracy === null ? 0 : Math.max(0, 1 - Math.max(0, draft.accuracy - accuracy) / 10)} note="Lessons ask for this much too, easing you in at the start."/>
      <Goal title="Speed" value={draft.wpm} unit="WPM" min={10} max={200} step={5} onChange={value => set('wpm', value)} label="Speed goal in words a minute" now={speed === null ? 'No runs yet' : `${speed} WPM lately, a ${gaitFor(speed).label.toLowerCase()}`} share={speed === null ? 0 : speed / draft.wpm} note="It is the dashed line on your progress chart. Speed follows accuracy.">
        {suggestion !== null && suggestion !== draft.wpm && speed! < 200 && <button type="button" className="text-button" onClick={() => set('wpm', suggestion)}>Try {suggestion} WPM next</button>}
      </Goal>
      <div className="goal-save"><button type="submit" className="primary-button" disabled={!changed || status === 'saving'}>{status === 'saving' ? 'Saving…' : 'Save my goals'}</button><p role="status" className={status === 'failed' ? 'form-error' : 'quiet'}>{status === 'failed' ? 'Your goals could not be saved. Check your connection and try again.' : status === 'saved' && !changed ? user ? 'Saved to your account.' : 'Saved in this browser.' : changed ? 'Not saved yet.' : ''}</p></div>
    </form>
    <section className="sheet goal-gaits"><h2>{speed === null ? 'Four gaits' : `You type at a ${gaitFor(speed).label.toLowerCase()}`}</h2><p className="quiet">{speed === null ? 'Take a short test or lesson to see which one is yours.' : nextGait(speed) ? `${nextGait(speed)!.missing} WPM more makes it a ${nextGait(speed)!.gait.label.toLowerCase()}.` : 'There is no faster gait. Now make it effortless.'}</p><GaitScale wpm={speed}/>{speed === null && <div className="button-row"><button type="button" className="secondary-button" onClick={onLearn}>Open the course</button></div>}</section>
  </section>;
}

function Goal({ title, value, unit, min, max, step = 1, onChange, label, now, share, note, children }: { title: string; value: number; unit: string; min: number; max: number; step?: number; onChange: (value: number) => void; label: string; now: string; share: number; note: string; children?: React.ReactNode }) {
  return <section className="sheet goal-card"><h2>{title}</h2>
    <p className="goal-value"><strong>{value}</strong>{unit === '%' ? '%' : ` ${unit}`}</p>
    <input type="range" aria-label={label} aria-valuetext={`${value}${unit === '%' ? '%' : ` ${unit}`}`} min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))}/>
    <div className="goal-now"><p><strong>{now}</strong>{share >= 1 && <span className="rosette"><i/> Reached</span>}</p><progress max={1} value={Math.max(0, Math.min(1, share))} aria-label={`${title}: how close you are`}/></div>
    <p className="quiet">{note}</p>{children}
  </section>;
}
