import { CourseLesson } from './CourseLesson';
import { useMemo, useState } from 'react';
import { ArrowRight, Check, Keyboard, Sparkles, Target } from 'lucide-react';
import { useAccount } from '../../hooks/useAccount';
import { curriculum, canOpenLesson, learningOrder, learningStages, type LearningLesson } from '../../data/curriculum';
import { readGoals } from '../../lib/learningGoals';
import { keyEvidence } from '../../lib/skillInsights';
import { WORD_LIST } from '../../data/words';
import './learn.css';

export function Learn({ onProfile }: { onProfile: () => void }) {
  const { user, progress, loading, notice } = useAccount();
  const [selected, setSelected] = useState<number | null>(null), [stage, setStage] = useState(0);
  const guestFreeLessons = useMemo(() => [
    ...learningOrder.filter(index => curriculum[index]?.stage === 0).slice(0, 6),
    ...learningOrder.filter(index => curriculum[index]?.stage === 1).slice(0, 5),
  ], []);
  const [guestCompleted, setGuestCompleted] = useState<number[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('th-guest-lessons') ?? '[]');
      return Array.isArray(stored) ? stored.filter((id): id is number => Number.isInteger(id)) : [];
    } catch { return []; }
  });
  const guestNext = guestFreeLessons.find(index => !guestCompleted.includes(index)) ?? -1;
  const next = learningOrder.find(index => !progress.lessons.includes(index)) ?? -1;
  const previewIndex = guestNext >= 0 ? guestNext : guestFreeLessons[0] ?? 0;
  const goals = readGoals(user?.user_metadata.learningGoals);
  const allowed = curriculum[next]?.allowed ?? (curriculum[next]?.stage === 0 ? 'fj' : 'abcdefghijklmnopqrstuvwxyz ');
  const weak = useMemo(() => keyEvidence([...progress.sessions].sort((a,b)=>a.occurred_at.localeCompare(b.occurred_at)).slice(-30)).filter(row => row.attempts >= 10 && row.errors > 0 && allowed.includes(row.key)).slice(0, 3).map(row => row.key), [progress.sessions, allowed]);
  const drill = useMemo<LearningLesson>(() => {
    const keys = weak.length ? weak : [...allowed.split(' ').join('')].slice(0, 2);
    const words = WORD_LIST.filter(word => [...word].every(key => allowed.includes(key)) && keys.some(key => word.includes(key.toLowerCase()))).slice(0, 16);
    return { title: weak.length ? 'Your focus drill' : 'A steady home row', keys: keys.join(' · '), tip: 'Slow down on the tricky transitions. Build a reliable movement before trying to go faster.', text: [...keys.map(key => `${key}${key}${key}${key}`), ...words].join(allowed.includes(' ') ? ' ' : ''), stage: 0, speed: 15 };
  }, [weak.join(''), allowed]);
  const reviews = useMemo(() => progress.lessons.map(index => { const attempts = progress.sessions.filter(s => s.kind==='lesson' && s.data.lessonIndex===index).sort((a,b)=>b.occurred_at.localeCompare(a.occurred_at)); const latest=attempts[0]; const days=latest?(Date.now()-Date.parse(latest.occurred_at))/86400000:0; return {index,days}; }).filter(row=>row.days>=3 && curriculum[row.index]?.stage!==0).sort((a,b)=>b.days-a.days).slice(0,3),[progress.lessons,progress.sessions]);
  const choose = (index: number) => {
    const guestPreview = !user && guestFreeLessons.includes(index);
    const guestUnlocked = guestPreview && (guestCompleted.includes(index) || index === guestNext);
    if (index >= 0 && (user ? !canOpenLesson(index, progress.lessons) : !guestUnlocked)) { setSelected(null); return; }
    setSelected(index);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  if (selected !== null && (user || guestFreeLessons.includes(selected))) return <CourseLesson key={`${user?.id ?? 'guest'}-${selected}`} lesson={selected === -1 ? drill : curriculum[selected]!} index={selected} goals={goals} preview={!user} onBack={() => setSelected(null)} onNext={() => {
    if (!user) {
      const completed = [...new Set([...guestCompleted, selected])];
      setGuestCompleted(completed);
      localStorage.setItem('th-guest-lessons', JSON.stringify(completed));
      const nextGuest = guestFreeLessons.find(index => !completed.includes(index));
      if (nextGuest !== undefined) setSelected(nextGuest);
      else setSelected(null);
      return;
    }
    const orderIndex = learningOrder.indexOf(selected);
    if (selected >= 0 && orderIndex < learningOrder.length - 1) choose(learningOrder[orderIndex + 1]!);
    else setSelected(null);
  }}/>;
  return <section className="learning-path"><header className="learning-heading"><h1>Learning path</h1><button className="secondary-button" onClick={onProfile}><Target size={15}/> My goals</button></header>
    <div className="learning-progress"><span>{user ? `${progress.lessons.length} / ${curriculum.length} mastered` : `${guestCompleted.length} / ${guestFreeLessons.length} free lessons complete`}</span><progress max={user ? curriculum.length : guestFreeLessons.length} value={user ? progress.lessons.length : guestCompleted.length}/><span>{goals.accuracy}% accuracy · {goals.focus === 'accuracy' ? 'accuracy first' : `${goals.wpm} WPM target`}</span></div>
    {notice && <p role="status" className="info-banner">{notice}</p>}
    <div className="learning-launch"><div><Sparkles size={22}/><div><small>{!user ? 'FREE GUEST PATH' : 'RECOMMENDED NEXT'}</small><h2>{!user ? guestNext >= 0 ? curriculum[previewIndex]!.title : 'Free lessons complete' : next === -1 ? 'Revisit a favorite lesson' : curriculum[next]!.title}</h2></div><button className="primary-button" disabled={loading || (!user && guestNext < 0)} onClick={() => choose(!user ? previewIndex : next === -1 ? 0 : next)}>{!user ? guestNext >= 0 ? guestCompleted.length ? 'Continue' : 'Start learning' : 'Create account to continue' : 'Continue'} <ArrowRight size={15}/></button></div><div className="learning-drill"><Keyboard size={21}/><div><small>PERSONAL PRACTICE</small><h2>{weak.length ? `Give ${weak.join(', ')} a little care` : 'Warm up your hands'}</h2></div><button className="secondary-button" disabled={!user || loading} onClick={() => choose(-1)}>Start drill</button></div></div>
    {reviews.length>0 && <section className="activity-card"><h2>A short refresher</h2><div className="button-row">{reviews.map(row=><button className="secondary-button" key={row.index} onClick={()=>choose(row.index)}>{curriculum[row.index]!.title} · {Math.floor(row.days)} days</button>)}</div></section>}
    <div className="curriculum-layout"><nav className="learning-stages" aria-label="Learning stages">{learningStages.map((item, index) => { const stageLessons = learningOrder.filter(lessonIndex => curriculum[lessonIndex]?.stage === index); const count = user ? stageLessons.filter(lessonIndex => progress.lessons.includes(lessonIndex)).length : stageLessons.filter(lessonIndex => guestCompleted.includes(lessonIndex)).length; const freeCount = guestFreeLessons.filter(lessonIndex => curriculum[lessonIndex]?.stage === index).length; return <button key={item.name} aria-current={stage === index ? 'step' : undefined} onClick={() => setStage(index)}><span>{count === stageLessons.length && stageLessons.length > 0 ? <Check size={16}/> : String(index + 1).padStart(2, '0')}</span><strong>{item.name}<small>{user ? `${count} / ${stageLessons.length} mastered` : `${count} complete${freeCount ? ` · ${freeCount} free` : ''}`}</small></strong></button>; })}</nav><section className="stage-lessons"><div className="stage-heading"><h2>{learningStages[stage]!.name}</h2>{!user&&stage===0&&<p>Try all 6 starter lessons for free.</p>}{!user&&stage===1&&<p>Start with 5 home row lessons. Your progress stays on this device.</p>}</div><div className="path-lesson-grid">{learningOrder.map(index => { const lesson = curriculum[index]!; const guestFree = !user && guestFreeLessons.includes(index); const guestUnlocked = guestFree && (guestCompleted.includes(index) || index === guestNext); const locked = !canOpenLesson(index, progress.lessons); const completed = user ? progress.lessons.includes(index) : guestCompleted.includes(index); return lesson.stage === stage && <button key={index} disabled={loading || (!user && !guestUnlocked) || (!!user && locked)} className="path-lesson" data-mastered={completed} onClick={() => choose(index)}><div><span>LESSON {learningOrder.indexOf(index) + 1}</span>{completed ? <Check size={17}/> : <ArrowRight size={17}/>}</div><h3>{lesson.title}</h3><small>{lesson.keys}</small><footer>{completed ? 'Review lesson' : guestFree ? guestUnlocked ? 'Start free lesson' : 'Free lesson · complete above first' : user ? locked ? 'Complete earlier lessons first' : lesson.question ? 'Understand & try' : 'Learn & practice' : 'Sign in to unlock'}<span>{lesson.question ? 'Quick activity' : `${lesson.text.split(' ').length} words`}</span></footer></button>; })}</div><p className="learning-note">Complete lessons in order. Mastery requires two successful independent assessments.</p></section></div>
  </section>;
}
