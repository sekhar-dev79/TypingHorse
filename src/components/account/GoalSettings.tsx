import { useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { readGoals, type LearningGoals } from '../../lib/learningGoals';
import { supabase } from '../../lib/supabase';

export function GoalSettings() {
  const { user } = useAccount();
  return user ? <Editor key={user.id} initial={readGoals(user.user_metadata.learningGoals)}/> : null;
}
function Editor({ initial }: { initial: LearningGoals }) {
  const [goals, setGoals] = useState(initial), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!supabase || busy) return;
    setBusy(true); setMessage('');
    try { const { error } = await supabase.auth.updateUser({ data: { learningGoals: readGoals(goals) } }); if (error) throw error; setMessage('Goals saved to your account. Your next lesson will use them.'); }
    catch { setMessage('Could not save goals. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  return <form className="goal-settings" onSubmit={save}><fieldset disabled={busy}><legend>What would you like to improve?</legend><div className="goal-focus">{(['accuracy', 'balanced', 'speed'] as const).map(focus => <button key={focus} type="button" aria-pressed={goals.focus === focus} onClick={() => setGoals(value => ({ ...value, focus }))}><strong>{focus === 'accuracy' ? 'Accuracy first' : focus === 'speed' ? 'Build speed' : 'Balanced progress'}</strong><small>{focus === 'accuracy' ? 'Master the movement, without a speed gate.' : focus === 'speed' ? 'Build pace while protecting accuracy.' : 'Steady speed and precise keystrokes.'}</small></button>)}</div><div className="goal-inputs"><label>Target speed <span>{goals.wpm} WPM</span><input aria-label="Target speed" type="range" min="10" max="200" step="5" value={goals.wpm} onChange={e => setGoals(value => ({ ...value, wpm: Number(e.target.value) }))}/></label><label>Target accuracy <span>{goals.accuracy}%</span><input aria-label="Target accuracy" type="range" min="95" max="100" value={goals.accuracy} onChange={e => setGoals(value => ({ ...value, accuracy: Number(e.target.value) }))}/></label><label>Daily practice <span>{goals.minutes} min</span><input aria-label="Daily practice minutes" type="range" min="3" max="60" value={goals.minutes} onChange={e => setGoals(value => ({ ...value, minutes: Number(e.target.value) }))}/></label></div><label className="goal-keyboard"><input type="checkbox" checked={goals.keyboard} onChange={e => setGoals(value => ({ ...value, keyboard: e.target.checked }))}/> Show the visual keyboard during lessons</label><p className="activity-note">Beginner lessons use smaller speed milestones on the way to your target. Accuracy-first learning has no speed requirement. Targets apply to new lesson attempts.</p><button className="primary-button" type="submit">{busy ? 'Saving…' : 'Save my goals'}</button></fieldset>{message && <p role="status" className="activity-note">{message}</p>}</form>;
}
