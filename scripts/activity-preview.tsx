// Development-only fixture. Vite's production entry does not include this page.
// No auth requests, writes, or real account data are used.
import { SettingsProvider } from '../src/core/settingsStore';
import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AccountContext, type SavedSession } from '../src/hooks/useAccount';
import { ThemeProvider } from '../src/hooks/useTheme';
import ProfilePage from '../src/components/account/ProfilePage';
import { Learn } from '../src/components/learn/Learn';
import ActivityPage from '../src/components/account/ActivityPage';
import '../src/index.css';

const timeline = Array.from({ length: 1800 }, (_, second) => ({ seconds: (second + 1) / 1800 * 16, wpm: 45 + second % 20, rawWpm: 50 + second % 20, accuracy: 98, errors: Math.floor(second / 40) }));
function Fixture() {
  const [view, setView] = useState('activity');
  const [recorded, setRecorded] = useState<SavedSession[]>([]);
  const [count, setCount] = useState(84);
  const sessions = useMemo(() => Array.from({ length: count }, (_, index): SavedSession => {
    const date = new Date(); date.setDate(date.getDate() - Math.floor(index / 3));
    const game = index % 7 === 0, lesson = index % 9 === 0, practice = index % 5 === 0;
    const kind = game ? 'game' : lesson ? 'lesson' : practice ? 'practice' : 'test';
    const wpm = 40 + index % 25;
    return { id: `fixture-${index}`, occurred_at: date.toISOString(), kind, mode: game ? 'Key Garden' : lesson ? 'Lesson 1 · Find your home' : practice ? 'English 10k · 2m Practice · punctuation' : 'English 1k · 10 words', data: game ? { game: 'Key Garden', records: [{ label: 'th', seconds: 8, errors: 1, solved: true }], metrics: [{ label: 'Plants grown', value: 1 }], details: [{ label: 'Active time', value: '8s' }] } : { wpm, rawWpm: wpm + 6, accuracy: 98, consistency: 82, elapsedMs: practice ? 120000 : 16000, settings: { difficulty: 'normal' }, passed: lesson, lessonIndex: lesson ? 0 : undefined, isFailed: index % 17 === 0, correctChars: 70, incorrectChars: 2, backspaceCount: 3, totalTyped: 72, extraChars: 0, missedChars: 0, timeline, words: [{ chars: [...'typing'].map(char => ({ char, typed: char, status: 'correct' })), completed: true }] } };
  }), [count]);
  return <ThemeProvider><SettingsProvider><div style={{ maxWidth: 1100, margin: 'auto', padding: '20px' }}><header style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginBottom: 24 }}><strong>Progress with sample data</strong><button className="text-button" onClick={() => setCount(0)}>Empty history</button><button className="text-button" onClick={() => setCount(84)}>84 sessions</button><button className="text-button" onClick={() => setCount(1000)}>1,000 sessions</button><button onClick={() => setView('activity')}>Activity</button><button onClick={() => setView('profile')}>Profile</button><button onClick={() => setView('learn')}>Learn</button></header><AccountContext.Provider value={{ user: { id: 'fixture', created_at: '2026-01-05T09:00:00Z', user_metadata: { username: 'preview' } } as never, progress: { lessons: [...new Set([0, 1, 2, ...recorded.filter(s => s.kind === 'lesson' && s.data.passed && typeof s.data.lessonIndex === 'number').map(s => Number(s.data.lessonIndex))])], results: [], sessions: [...recorded, ...sessions] }, loading: false, notice: '', pending: 0, syncAttempt: 0, saveSession: session => { setRecorded(old => old.some(s => s.id === session.id) ? old : [session, ...old]); return true; }, completeLesson: () => false, retrySync: () => {}, guestSessions: 0, importGuest: () => {}, clearGuest: () => {} }}>{view === 'profile' ? <ProfilePage onActivity={() => setView('activity')} onLearn={() => setView('learn')}/> : view === 'learn' ? <Learn onNavigate={mode => setView(mode)}/> : <ActivityPage onProfile={() => setView('profile')} onPractise={() => {}}/>}</AccountContext.Provider></div></SettingsProvider></ThemeProvider>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
