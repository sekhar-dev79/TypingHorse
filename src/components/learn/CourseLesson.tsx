import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LearningLesson } from '../../data/curriculum';
import { accuracyFor, lessonSteps, newKey, type LessonStep } from '../../data/course';
import { passages } from '../../data/passages';
import { useSettings } from '../../core/settingsStore';
import type { EngineConfig } from '../../core/TypingEngine';
import { useAccount } from '../../hooks/useAccount';
import { useAttemptRecorder } from '../../hooks/useAttemptRecorder';
import { useTypingRun } from '../../hooks/useTypingRun';
import { explainMistake, type MistakeHelp } from '../../lib/coach';
import { gaitFor } from '../../lib/gaits';
import { describeKey, keyLabel } from '../../utils/fingerGuide';
import { GaitTrack, Horse } from '../brand/Horse';
import { Hands, KeyGuide } from '../keyboard/Keyboard';
import { TypingDisplay } from '../typing/TypingDisplay';
import { PressTask } from './PressTask';

/** What to press in each of the opening lessons, by title. */
const openingTasks: Record<string, string[]> = {
  'Meet your fingers': ['f', 'j', 'f', 'j'], 'Explore the keyboard': [' ', 'Backspace', 'Enter'], 'Find home position': ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
  'Reach, press, return': ['f', 'r', 'f', 'r', 'f'], 'Build the no-look habit': ['f', 'j', 'j', 'f'], 'A comfortable start': [' '],
};

interface Props {
  lesson: LearningLesson; index: number; goalAccuracy: number;
  /** A spaced check of something learned earlier: from memory only. */
  review?: boolean;
  /** Passing this lets someone start at a later stage. */
  placement?: number;
  next?: { title: string } | null;
  onBack: () => void; onNext: () => void;
}

export function CourseLesson(props: Props) {
  return props.lesson.question ? <OpeningLesson {...props}/> : <TypedLesson {...props}/>;
}

function LessonShell({ title, note, steps, step, onBack, children }: { title: string; note?: string; steps: string[]; step: number; onBack: () => void; children: ReactNode }) {
  return <section className="lesson"><header className="lesson-head"><button type="button" className="text-button" onClick={onBack}><ArrowLeft size={18}/> All lessons</button><h1>{title}</h1>{note && <p>{note}</p>}
    {steps.length > 1 && <ol className="lesson-steps">{steps.map((label, index) => <li key={label} data-state={index < step ? 'done' : index === step ? 'now' : 'later'} aria-current={index === step ? 'step' : undefined}><span>{index < step ? <Check size={16}/> : index + 1}</span>{label}</li>)}</ol>}
  </header>{children}</section>;
}

/** Takes the focus a moment after it appears, so a key still in flight does not press it. */
function NextButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { const timer = setTimeout(() => button.current?.focus({ preventScroll: true }), 550); return () => clearTimeout(timer); }, []);
  return <button type="button" ref={button} className="primary-button button-large" onClick={onClick}>{children}</button>;
}

function OpeningLesson({ lesson, index, next, onBack, onNext }: Props) {
  const { saveSession } = useAccount();
  const [pressed, setPressed] = useState(false), [answer, setAnswer] = useState('');
  const started = useRef(Date.now()), saved = useRef(false);
  const [right] = lesson.answers!, correct = answer === right;
  // The right answer is always listed first in the data, so turn the list by a fixed amount per lesson.
  const choices = lesson.answers!.map((_, position) => lesson.answers![(position + 1 + index % 2) % 3]!);
  const finish = useCallback(() => setPressed(true), []);
  useEffect(() => {
    if (!pressed || !correct || saved.current) return;
    saved.current = saveSession({ id: crypto.randomUUID(), kind: 'lesson', mode: `Lesson · ${lesson.title}`, occurred_at: new Date().toISOString(), data: { lessonIndex: index, lessonTitle: lesson.title, passed: true, outcome: 'completed', curriculumVersion: 3, phase: 'orientation', instructionSeconds: Math.min(600, (Date.now() - started.current) / 1000), elapsedMs: 0 } });
  }, [pressed, correct, saveSession, lesson.title, index]);
  return <LessonShell title={lesson.title} note={lesson.tip} steps={['Try it', 'One question']} step={pressed ? 1 : 0} onBack={onBack}>
    <div className="run-sheet lesson-sheet">{!pressed ? <PressTask keys={openingTasks[lesson.title] ?? ['f', 'j']} onDone={finish}/> : <div className="lesson-question">
      <h2>{lesson.question}</h2>
      <div className="answer-keys" role="group" aria-label="Answers">{choices.map(choice => <button type="button" key={choice} data-result={answer === choice ? correct ? 'right' : 'wrong' : undefined} disabled={correct} onClick={() => setAnswer(choice)}>{choice}</button>)}</div>
      <p role="status">{!answer ? '' : correct ? 'Yes, exactly.' : 'Not that one. Have another look.'}</p>
      {correct && <NextButton onClick={onNext}>{next ? `Next: ${next.title}` : 'Back to the lessons'} <ArrowRight size={20}/></NextButton>}
    </div>}</div>
  </LessonShell>;
}

function TypedLesson(props: Props) {
  const { lesson, review, placement, onBack } = props;
  const all = useMemo(() => lessonSteps(lesson), [lesson]);
  const steps = review || placement ? all.slice(-1) : all;
  const [step, setStep] = useState(0), [attempt, setAttempt] = useState(0);
  const current = steps[step]!, key = newKey(lesson);
  const advance = useCallback(() => { setStep(value => value + 1); setAttempt(0); }, []);
  const again = useCallback(() => setAttempt(value => value + 1), []);
  const note = placement ? 'Pass this and you can skip ahead. If not, nothing is lost.' : review ? 'A quick look back, from memory.' : current.id === 'meet' ? describeKey(key!) : lesson.tip;
  return <LessonShell title={lesson.title} note={note} steps={steps.map(row => row.label)} step={step} onBack={onBack}>
    {current.id === 'meet'
      ? <div className="run-sheet lesson-sheet"><PressTask keys={key === ' ' ? [' ', 'f', ' ', 'j', ' '] : lesson.home && lesson.home !== key ? [key!, lesson.home, key!, lesson.home, key!] : [key!, key!, key!]} onDone={advance}/></div>
      : <LessonRun key={`${step}-${attempt}`} {...props} current={current} attempt={attempt} last={step === steps.length - 1} onAgain={again} onAdvance={advance}/>}
  </LessonShell>;
}

function LessonRun({ lesson, index, goalAccuracy, review = false, placement, next, onNext, onBack, current, attempt, last, onAgain, onAdvance }: Props & { current: LessonStep; attempt: number; last: boolean; onAgain: () => void; onAdvance: () => void }) {
  const { settings } = useSettings();
  const { user, notice } = useAccount();
  const [mistake, setMistake] = useState<MistakeHelp | null>(null), [showGuide, setShowGuide] = useState(current.guided);
  const timed = current.duration > 0, beginner = lesson.stage < 4;
  // A new key must be right before the next one, so nobody practises the mistake.
  const config = useMemo<Partial<EngineConfig>>(() => ({ difficulty: 'normal', stopOnError: beginner ? 'letter' : 'off', confidenceMode: 'off', freedomMode: false, quickEnd: true, blindMode: false, minSpeed: 0, minAccuracy: 0 }), [beginner]);
  const words = useMemo(() => {
    const own = current.text.split(' ');
    // Trying again starts at a different place, so it is typed and not remembered.
    const turn = own.length > 3 && !timed ? attempt % own.length : 0;
    return [...own.slice(turn), ...own.slice(0, turn)];
  }, [current.text, attempt, timed]);
  const more = useRef(index);
  const generate = useCallback((count: number) => {
    if (!timed) return words;
    const text = [...words];
    while (text.length < count) text.push(...passages[++more.current % passages.length]!.text.split(' '));
    return text;
  }, [timed, words]);
  const { state, processKey, repeat } = useTypingRun({ testMode: timed ? 'time' : 'words', duration: current.duration, wordCount: words.length, generate, config, resetKey: '' });

  const wanted = review ? 90 : accuracyFor(lesson, goalAccuracy);
  const target = placement ? lesson.speed : last && lesson.stage >= 9 && lesson.stage < 15 ? lesson.speed : 0;
  const good = state.isFinished && state.accuracy >= wanted && state.wpm >= target && state.missedChars === 0;
  const passed = good && last;
  const metadata = useMemo(() => ({ ...(index >= 0 ? { lessonIndex: index } : {}), lessonTitle: lesson.title, phase: current.id, curriculumVersion: 3, practicePassed: good, passed, ...(review ? { review: true } : {}), ...(placement ? { placementStage: placement } : {}), targets: { accuracy: wanted, wpm: target }, configuration: { ...config, textType: placement ? 'course check' : 'guided lesson', testMode: timed ? 'time' : 'words', duration: timed ? current.duration : null, wordCount: timed ? null : words.length } }), [index, lesson.title, current, good, passed, review, placement, wanted, target, config, timed, words.length]);
  useAttemptRecorder(state, 'lesson', `${review ? 'Review' : placement ? 'Check' : 'Lesson'} · ${lesson.title} · ${current.label}`, metadata);

  const expected = state.words[state.currentWordIndex]?.chars[state.currentCharIndex]?.char ?? ' ';
  const press = useCallback((event: KeyboardEvent) => {
    if (event.key.length === 1) setMistake(event.key === expected ? null : explainMistake(expected, event.key));
    processKey(event);
  }, [expected, processKey]);
  const look = useMemo(() => ({ ...settings, visibleLines: timed || words.length > 40 ? 4 : 3, showAllLines: false, blindMode: false, colourful: false, hideExtra: false, scrollStyle: 'lines' as const, typedEffect: 'keep' as const, indicateTypos: 'off' as const }), [settings, timed, words.length]);
  const share = state.isFinished ? 1 : timed ? state.elapsedMs / 1000 / current.duration : state.currentWordIndex / Math.max(1, state.words.length) + (state.currentCharIndex / Math.max(1, state.words[state.currentWordIndex]?.chars.length ?? 1)) / Math.max(1, state.words.length);
  const guide = showGuide || (!!mistake && lesson.stage < 8);
  const weakest = [...state.keyStats].filter(row => row.errors > 0 && row.key !== ' ').sort((a, b) => b.errors / b.attempts - a.errors / a.attempts)[0];

  if (state.isFinished) {
    const speedShort = state.accuracy >= wanted && state.wpm < target;
    return <div className="run-sheet lesson-result" data-passed={good}>
      <Horse gait={good ? gaitFor(state.wpm).id : 'walk'} moving={good}/>
      <div><h2 role="status">{!good ? 'Nearly. Once more, a little slower.' : !last ? 'Good. Now without the picture.' : placement ? 'You can skip ahead' : review ? 'It stuck' : doneTitle(lesson)}</h2>
        <p>{good ? last ? placement ? 'The earlier stages are open now, whenever you want them.' : review ? 'It will come back for another look in a while.' : 'It will come back for a quick look in a day or so, which is what makes it last.' : 'Trust your fingers. The keyboard appears again if you slip.'
          : state.missedChars > 0 ? `${state.missedChars} ${state.missedChars === 1 ? 'letter was' : 'letters were'} skipped. Finish each word before the Space.`
          : speedShort ? `That was accurate. This lesson asks for ${target} WPM.`
          : weakest ? `${keyLabel(weakest.key)} went wrong ${weakest.errors} of ${weakest.attempts} times. ${describeKey(weakest.key)}` : `Aim for ${wanted}% accuracy.`}</p>
        <dl className="lesson-figures"><div><dt>Accuracy</dt><dd>{Math.round(state.accuracy)}%<small> of {wanted}% needed</small></dd></div>{(target > 0 || lesson.stage > 4) && <div><dt>Speed</dt><dd>{state.wpm}<small> WPM{target ? `, ${target} needed` : ''}</small></dd></div>}</dl>
        <div className="button-row">{good
          ? <><NextButton onClick={last ? onNext : onAdvance}>{!last ? 'From memory' : review || placement ? 'Back to the lessons' : next ? `Next: ${next.title}` : 'Back to the lessons'} <ArrowRight size={20}/></NextButton><button type="button" className="text-button" onClick={onAgain}><RotateCcw size={17}/> Once more</button></>
          : <><NextButton onClick={onAgain}><RotateCcw size={19}/> Try again</NextButton><button type="button" className="text-button" onClick={onBack}>All lessons</button></>}</div>
        {(notice || !user) && last && good && <p className="quiet lesson-saved">{notice || 'Saved in this browser.'}</p>}
      </div>
    </div>;
  }
  return <div className="run-sheet lesson-sheet">
    <GaitTrack progress={share} gait={gaitFor(state.wpm).id} moving={state.isStarted} letter={expected.trim() || undefined} label={`${Math.round(share * 100)}% of this step`}/>
    <TypingDisplay state={state} processKey={press} onQuickRestart={repeat} settings={look}/>
    <div className="lesson-coach" data-mistake={!!mistake} role="status">{mistake ? <p><strong>{mistake.title}.</strong> {mistake.fix}</p> : <p>{timed ? `${Math.max(0, Math.ceil(current.duration - state.elapsedMs / 1000))} seconds left` : `Aim for ${wanted}% accuracy.`}{target ? ` Target: ${target} WPM.` : !timed ? ' There is no clock.' : ''}</p>}
      {!current.guided && lesson.stage < 9 && <button type="button" className="text-button" aria-pressed={showGuide} onClick={() => setShowGuide(value => !value)}>{showGuide ? 'Hide the keyboard' : 'Show the keyboard'}</button>}</div>
    {guide ? <div className="run-guide"><KeyGuide next={expected}/></div> : lesson.stage < 8 && <div className="run-guide lesson-quiet"><Hands target=""/></div>}
  </div>;
}

function doneTitle(lesson: LearningLesson) {
  const key = newKey(lesson);
  return key ? `You know ${key === ' ' ? 'the Spacebar' : keyLabel(key)}` : 'Lesson done';
}
