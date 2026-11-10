import { useMemo } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { activityRow, durationLabel, localDay, streaks } from '../../lib/activity';
import { readGoals } from '../../lib/learningGoals';
import { curriculum, learningOrder } from '../../data/curriculum';
import { GoalSettings } from './GoalSettings';
import { SkillInsights } from './SkillInsights';
import './activity.css';
import './profile.css';

export default function ProfilePage({ onActivity, onLearn }: { onActivity: () => void; onLearn: () => void }) {
  const { user, progress, loading, notice, pending } = useAccount();
  const rows = useMemo(() => progress.sessions.map(activityRow), [progress.sessions]);
  const habits = useMemo(() => streaks(rows), [rows]);
  if (!user) return <section className="activity-page activity-empty"><h1>Your personal typing space.</h1><p>Sign in above to set goals, follow your learning path, and discover your strengths.</p></section>;
  const goals = readGoals(user.user_metadata.learningGoals);
  const todaySeconds = rows.filter(row => localDay(row.timestamp) === localDay(new Date())).reduce((sum, row) => sum + (row.seconds ?? 0), 0);
  const allSeconds = rows.reduce((sum, row) => sum + (row.seconds ?? 0), 0);
  const next = learningOrder.find(index => !progress.lessons.includes(index)) ?? -1;
  const username = String(user.user_metadata.username ?? 'Typist');
  return <section className="activity-page profile-page" aria-labelledby="profile-title"><header className="profile-heading"><div className="profile-avatar" aria-hidden="true">{username.slice(0, 2).toUpperCase()}</div><div className="profile-identity"><h1 id="profile-title">{username}</h1>{user.created_at && <p>Member since {new Date(user.created_at).toLocaleDateString()}</p>}</div><button className="secondary-button" onClick={onActivity}>View activity <span aria-hidden="true">→</span></button></header><p className="activity-sync" role="status">{loading ? 'Loading your progress…' : notice || (pending ? `${pending} updates waiting to sync.` : 'Progress synced')}</p><div className="profile-summary"><div><span>Recorded practice</span><strong>{durationLabel(allSeconds)}</strong></div><div><span>Current streak</span><strong>{habits.current} <small>days</small></strong></div><div><span>Lessons mastered</span><strong>{progress.lessons.length}<small> / {curriculum.length}</small></strong></div></div><div className="profile-next"><section className="activity-card"><div className="activity-card-heading"><h2>Today</h2><span>{goals.minutes} min goal</span></div><div className="profile-goal-progress"><strong>{durationLabel(todaySeconds)}</strong><span>of daily practice</span></div><progress max={goals.minutes * 60} value={Math.min(goals.minutes * 60, todaySeconds)}/></section><section className="activity-card"><div className="activity-card-heading"><h2>Next lesson</h2></div><h3 className="profile-next-title">{next < 0 ? 'Keep your skills fresh' : curriculum[next]!.title}</h3><button className="primary-button" onClick={onLearn}>{next < 0 ? 'Revisit learning' : 'Continue learning'} <span aria-hidden="true">→</span></button></section></div><SkillInsights sessions={progress.sessions} onTrain={onLearn}/><section className="activity-card"><div className="activity-card-heading"><div><h2>Training goals</h2></div></div><GoalSettings/></section></section>;
}
