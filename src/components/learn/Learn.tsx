import { ArrowRight, Check, ChevronDown, Lock, RefreshCw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { AppMode } from '../../app/routes';
import { accuracyFor, CLASSIC_STAGE, courseKeys, courseParts, knownKeys, newKey, placedStage, type CoursePart } from '../../data/course';
import { canOpenLesson, coreLessons, curriculum, isCore, learningStages, nextLesson, stageLessons, type LearningLesson } from '../../data/curriculum';
import { useAccount } from '../../hooks/useAccount';
import { useGoals } from '../../hooks/useGoals';
import { dueReviews } from '../../lib/review';
import { supabase } from '../../lib/supabase';
import { describeKey, keyLabel } from '../../utils/fingerGuide';
import { Horse } from '../brand/Horse';
import { Keyboard } from '../keyboard/Keyboard';
import { CourseLesson } from './CourseLesson';
import './learn.css';

type Open = { index: number; review?: boolean } | { part: CoursePart };
/** Lessons anyone can take before making an account, where accounts are available. */
const freeLessons = [...stageLessons(0, true), ...stageLessons(1, true).slice(0, 5)];

export function Learn({ onNavigate }: { onNavigate: (mode: AppMode) => void }) {
  const { user, progress, loading, notice } = useAccount();
  const { goals } = useGoals();
  const [open, setOpen] = useState<Open | null>(null);
  const gated = !!supabase && !user;
  const mastered = progress.lessons;
  const placed = useMemo(() => placedStage(progress.sessions), [progress.sessions]);
  const next = nextLesson(mastered, placed);
  const blocked = gated && next !== undefined && !freeLessons.includes(next);
  const reviews = useMemo(() => dueReviews(progress.sessions).filter(row => curriculum[row.index] && !curriculum[row.index]!.question && row.index < curriculum.length).slice(0, 4), [progress.sessions]);
  const canOpen = useCallback((index: number) => canOpenLesson(index, mastered, placed) && (!gated || freeLessons.includes(index) || mastered.includes(index)), [mastered, placed, gated]);
  const go = useCallback((target: Open | null) => { setOpen(target); window.scrollTo({ top: 0, behavior: 'instant' }); }, []);

  if (open && 'part' in open) {
    const { part } = open, after = Math.max(...part.stages) + 1;
    const lesson: LearningLesson = { title: `Skip ${part.name}?`, keys: 'Check', tip: '', text: part.check!.words, stage: after - 1, speed: part.check!.wpm };
    return <CourseLesson key={part.name} lesson={lesson} index={-1} goalAccuracy={part.check!.accuracy} placement={after} onBack={() => go(null)} onNext={() => go(null)}/>;
  }
  if (open && 'index' in open && curriculum[open.index]) {
    const { index, review } = open;
    const following = review ? undefined : isCore(index) ? nextLesson([...mastered, index], placed) : undefined;
    const reachable = following !== undefined && (!gated || freeLessons.includes(following)) ? following : undefined;
    return <CourseLesson key={`${index}-${review}`} lesson={curriculum[index]!} index={index} review={review} goalAccuracy={goals.accuracy} next={reachable === undefined ? null : curriculum[reachable]!} onBack={() => go(null)} onNext={() => go(reachable === undefined ? null : { index: reachable })}/>;
  }

  const known = knownKeys(mastered, placed), done = coreLessons.filter(index => mastered.includes(index)).length;
  const upcoming = next === undefined ? null : curriculum[next]!, key = upcoming ? newKey(upcoming) : null;
  const currentStage = upcoming?.stage ?? 14;
  return <section className="learn">
    <header className="page-heading"><div><h1>Learn</h1><p>One key at a time, then words, then speed. Most lessons take a minute.</p></div></header>
    {notice && <p role="status" className="info-banner">{notice}</p>}
    <div className="learn-top">
      <section className="learn-next" aria-labelledby="next-title">
        <span className="next-key" aria-hidden="true">{key ? keyLabel(key) : upcoming ? done + 1 : <Check size={44}/>}</span>
        <div><p>{blocked ? 'The free lessons are done' : upcoming ? done ? 'Next lesson' : 'First lesson' : 'Course complete'}</p>
          <h2 id="next-title">{upcoming ? upcoming.title : 'You finished every lesson'}</h2>
          <p className="learn-next-tip">{blocked ? 'Create a free account to carry on with the rest of the course. What you have done so far can move with you.' : key ? describeKey(key) : upcoming ? upcoming.tip : 'Keep your hands sharp with drills and games.'}</p>
          {blocked ? <button type="button" className="primary-button button-large" onClick={() => document.querySelector<HTMLButtonElement>('.account-trigger')?.click()}>Create an account <ArrowRight size={20}/></button>
            : upcoming ? <button type="button" className="primary-button button-large" disabled={loading} onClick={() => go({ index: next! })}>{done ? 'Continue' : 'Start'} <ArrowRight size={20}/></button>
            : <button type="button" className="primary-button button-large" onClick={() => onNavigate('practice')}>Go to practice <ArrowRight size={20}/></button>}
        </div>
      </section>
      <section className="sheet learn-keys"><h2>{known.length ? `${known.length} of ${courseKeys.length} keys learned` : 'Your keyboard'}</h2><Keyboard label={`Keyboard showing the ${known.length} keys you have learned`} learned={known} next={key ?? undefined}/>
        <p className="learn-progress"><progress max={coreLessons.length} value={done} aria-label="Lessons done"/><span>{done} of {coreLessons.length} lessons</span></p></section>
    </div>
    {reviews.length > 0 && <section className="learn-reviews" aria-labelledby="review-title"><RefreshCw size={24} aria-hidden="true"/><div><h2 id="review-title">Quick look back</h2><p>Checking a lesson just before you forget it is what makes it stay.</p></div><div className="review-buttons">{reviews.map(row => <button type="button" className="secondary-button" key={row.index} onClick={() => go({ index: row.index, review: true })}>{curriculum[row.index]!.title}</button>)}</div></section>}
    <div className="course">{courseParts.map(part => <Part key={part.name} part={part} current={part.stages.includes(currentStage)} mastered={mastered} placed={placed} next={blocked ? undefined : next} gated={gated} canOpen={canOpen} onOpen={index => go({ index })} onCheck={() => go({ part })}/>)}
      <details className="course-part course-classic"><summary><div><h2>Classic lessons</h2><p>{learningStages[CLASSIC_STAGE]!.description}</p></div><ChevronDown size={22}/></summary><LessonKeys lessons={learningStages.length ? [...stageLessons(CLASSIC_STAGE, false)] : []} mastered={mastered} canOpen={canOpen} onOpen={index => go({ index })}/></details>
    </div>
    <p className="quiet">Lessons need {accuracyFor(curriculum[coreLessons[10]!]!, goals.accuracy)}% accuracy to begin with and more later on. Speed only counts from “30 words a minute” onwards.</p>
  </section>;
}

function Part({ part, current, mastered, placed, next, gated, canOpen, onOpen, onCheck }: { part: CoursePart; current: boolean; mastered: number[]; placed: number; next?: number; gated: boolean; canOpen: (index: number) => boolean; onOpen: (index: number) => void; onCheck: () => void }) {
  const lessons = part.stages.flatMap(stage => stageLessons(stage, true)), done = lessons.filter(index => mastered.includes(index)).length;
  const skipped = Math.max(...part.stages) < placed && done < lessons.length;
  const canCheck = part.check && !gated && done < lessons.length && !skipped && Math.min(...part.stages) <= Math.max(placed, next === undefined ? 0 : curriculum[next]!.stage);
  return <details className="course-part" open={current} data-done={done === lessons.length}>
    <summary><Horse gait={part.gait}/><div><h2>{part.name}</h2><p>{part.goal}</p></div><span className="part-count">{done === lessons.length ? <><Check size={18}/> Done</> : skipped ? 'Skipped' : `${done} of ${lessons.length}`}</span><ChevronDown size={22}/></summary>
    {canCheck && <p className="part-check">Know this already? <button type="button" className="text-button" onClick={onCheck}>Take a one-minute check and skip it</button></p>}
    {part.stages.map(stage => { const extra = stageLessons(stage, false), extraOpen = extra.some(canOpen); return <section className="course-stage" key={stage}>
      <h3>{learningStages[stage]!.name}</h3><p>{learningStages[stage]!.description}</p>
      <LessonKeys lessons={stageLessons(stage, true)} mastered={mastered} next={next} canOpen={canOpen} onOpen={onOpen}/>
      {extraOpen && <details className="stage-extra"><summary>More practice at this level</summary><LessonKeys lessons={extra} mastered={mastered} canOpen={canOpen} onOpen={onOpen}/></details>}
    </section>; })}
  </details>;
}

function LessonKeys({ lessons, mastered, next, canOpen, onOpen }: { lessons: number[]; mastered: number[]; next?: number; canOpen: (index: number) => boolean; onOpen: (index: number) => void }) {
  return <ol className="lesson-keys">{lessons.map(index => {
    const lesson = curriculum[index]!, key = newKey(lesson), done = mastered.includes(index), open = canOpen(index);
    return <li key={index}><button type="button" className="lesson-key" data-letter={key ? true : undefined} data-state={index === next ? 'next' : done ? 'done' : open ? 'open' : 'locked'} disabled={!open} onClick={() => onOpen(index)} aria-label={`${key ? `${keyLabel(key)}, ` : ''}${lesson.title}${done ? ', done' : index === next ? ', next lesson' : open ? '' : ', locked'}`} title={key ? lesson.title : undefined}>{key ? keyLabel(key) : lesson.title}{done && !key ? <Check size={16}/> : !open && !key ? <Lock size={14}/> : null}</button></li>;
  })}</ol>;
}
