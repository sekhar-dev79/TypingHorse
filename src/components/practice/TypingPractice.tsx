import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { useVocabulary } from '../../hooks/useVocabulary';
import { drillFocus, hasFocus, type DrillFocus } from '../../lib/focus';
import { books, chapterStart } from '../../lib/books';
import { LETTER_ACCURACY, letterPath } from '../../lib/letters';
import { mistakeFocus } from '../../lib/mistakes';
import { generateByType, type TextType } from '../../utils/wordGenerator';
import { emptyOwnText, useOwnText } from '../typing/OwnText';
import { ThemedSelect } from '../settings/ThemedSelect';
import { Segmented } from '../ui/Segmented';
import { SetupGroup, TextChoices, VocabularyChoice, type TextChoice } from '../typing/RunSetup';
import { TypingWorkspace } from '../typing/TypingWorkspace';
import { lengthName, readChoice } from '../test/TypingTest';
import { LetterRow } from './LetterRow';
import { useBook } from './useBook';

const durations = [60, 120, 300, 600, 1200, 1800] as const, letterGoals = [15, 25, 35, 50] as const;
const drills: Record<string, { heading: string; summary: string; tip: string }> = {
  smart: { heading: 'Smart drill', summary: 'your weak spots', tip: 'Go slowly enough to get the tricky keys right every time.' },
  mistakes: { heading: 'My mistakes', summary: 'words you got wrong', tip: 'Say the word in your head, then type it slowly. Three clean goes and it is done.' },
  letters: { heading: 'Letter by letter', summary: 'your open letters', tip: 'Aim for clean first. The speed of each letter follows by itself.' },
  book: { heading: 'Type a book', summary: 'a book', tip: 'Read ahead by a few words, and let your hands follow the story.' },
  words: { heading: 'Everyday words', summary: 'everyday words', tip: 'Read the next word while your fingers finish this one.' },
  sentences: { heading: 'Real paragraphs', summary: 'real paragraphs', tip: 'Type in phrases, not letters. Breathe at the full stops.' },
  punctuation: { heading: 'Punctuation and capitals', summary: 'punctuation and capitals', tip: 'Hold Shift with one hand while the other presses the key.' },
  numbers: { heading: 'Numbers and dates', summary: 'numbers and dates', tip: 'Reach up from the home row, then come straight back.' },
  code: { heading: 'Code and symbols', summary: 'code and symbols', tip: 'Brackets come in pairs. Slow down for the closing one.' },
  custom: { heading: 'Your own text', summary: 'your own text', tip: 'Capitals and punctuation count exactly as you pasted them.' },
};
const show = (key: string) => key.length === 1 ? key.toUpperCase() : key;

export function TypingPractice({ focus: requested, onPractise }: { focus: DrillFocus | null; onPractise: (focus: DrillFocus) => void }) {
  const { progress } = useAccount();
  const vocabulary = useVocabulary('th-practice-vocabulary');
  const [drill, setDrill] = useState<TextType>(() => requested ? requested.words?.length ? 'mistakes' : 'smart' : readChoice('th-practice-textType', Object.keys(drills) as TextType[], 'smart'));
  const [duration, setDuration] = useState<number>(() => readChoice<number>('th-practice-duration', durations, 60));
  const [guide, setGuide] = useState(() => localStorage.getItem('th-practice-guide') === 'on');
  const { text: custom, words: customWords, edit, editor } = useOwnText(), reading = drill === 'book', book = useBook(reading);
  const [goal, setGoal] = useState<number>(() => readChoice<number>('th-letter-goal', letterGoals, 25)), path = useMemo(() => letterPath(progress.sessions, goal), [progress.sessions, goal]);
  useEffect(() => { localStorage.setItem('th-letter-goal', String(goal)); }, [goal]);
  useEffect(() => { localStorage.setItem('th-practice-textType', drill); localStorage.setItem('th-practice-duration', String(duration)); localStorage.setItem('th-practice-guide', guide ? 'on' : 'off'); }, [drill, duration, guide]);
  useEffect(() => { if (requested) setDrill(requested.words?.length ? 'mistakes' : 'smart'); }, [requested]);

  const measured = useMemo(() => drillFocus(progress.sessions), [progress.sessions]);
  const wrong = useMemo(() => mistakeFocus(progress.sessions), [progress.sessions]);
  const asked = requested && !!requested.words?.length === (drill === 'mistakes') ? requested : null;
  const focus = asked ?? (drill === 'mistakes' ? wrong : drill === 'letters' ? { keys: [path.focus, ...path.open.filter(letter => letter !== path.focus)], pairs: [] } : measured);
  const personal = hasFocus(drill === 'smart' ? focus : measured), wrongWords = (drill === 'mistakes' ? focus : wrong).words ?? [];
  // The finished run changes what is measured. The text in front of someone should not change with it.
  const inUse = useRef(focus); inUse.current = focus;
  const { pool } = vocabulary;
  const page = book.at?.text ?? '', pageWords = page ? page.split(' ') : ['Fetching', 'the', 'book.'], ready = !reading || !!page;
  const generate = useCallback((count: number) => reading ? page ? page.split(' ') : ['Fetching', 'the', 'book.'] : generateByType(drill, count, pool, inUse.current, custom), [drill, pool, custom, reading, page]);
  const extra = useMemo(() => reading ? { format: 'one page', book: book.id, page: book.page } : undefined, [reading, book.id, book.page]);
  const own = drill === 'custom';
  const usesWords = drill === 'words' || drill === 'punctuation' || drill === 'smart' || drill === 'mistakes';
  const words = usesWords ? vocabulary.label : 'Simple English';
  const weak = drill === 'smart' ? focus : measured, targets = [...weak.keys.map(show), ...weak.pairs];

  function choose(next: TextType) { setDrill(next); if (next === 'custom' && !custom) edit(); }
  const choices: TextChoice<TextType>[] = [
    { value: 'smart', label: 'Smart drill', sample: personal ? <>Works on {targets.slice(0, 5).map(target => <kbd className="key" key={target}>{target}</kbd>)}</> : 'Finds your weak keys as you type' },
    { value: 'mistakes', label: 'My mistakes', sample: wrongWords.length ? wrongWords.slice(0, 3).join(', ') : 'Words you get wrong collect here' },
    { value: 'letters', label: 'Letter by letter', sample: path.next ? `${path.open.length} open, ${path.next.toUpperCase()} is next` : 'All 26 are open' },
    { value: 'book', label: 'Type a book', sample: 'Alice, a page at a time' },
    { value: 'words', label: 'Everyday words', sample: 'house light story' },
    { value: 'sentences', label: 'Real paragraphs', sample: 'Bread needs four things.' },
    { value: 'punctuation', label: 'Punctuation', sample: '"Ready?" Yes, always.' },
    { value: 'numbers', label: 'Numbers and dates', sample: '9:45 $24.50 May 4' },
    { value: 'code', label: 'Code and symbols', sample: 'if (total > 12) {' },
    { value: 'custom', label: 'Your own text', sample: customWords ? `${customWords} words saved` : 'Paste anything' },
  ];
  const about = drills[drill]!;
  const focusStep = path.steps.find(step => step.letter === path.focus)!;
  const summary = reading ? book.at ? `page ${book.page + 1} of ${book.total}, ${book.info.title}` : 'a book' : own ? `${customWords} words of your own text` : `${lengthName(duration)} of ${about.summary}`;
  const intro = drill === 'letters'
    ? focusStep.learned ? <>Every letter you opened is learned at {goal} words a minute. Raise the goal, or keep them warm.</> : <>Working on <kbd className="key">{show(path.focus)}</kbd>: reach {goal} words a minute and {LETTER_ACCURACY}% right{path.next ? <> on every open letter, and <kbd className="key">{show(path.next)}</kbd> joins in</> : ''}.</>
    : reading ? book.failed ? <>The book did not load. <button type="button" className="text-button" onClick={book.retry}>Try again</button></> : book.at ? <>Chapter {book.at.chapter + 1}, {book.at.title}. Page {book.at.page} of {book.at.pages} in this chapter.{book.ended ? ' You reached the end of the book. Well done!' : ''}</> : 'Fetching the book…'
    : drill === 'mistakes'
    ? wrongWords.length ? <>{wrongWords.length === 1 ? 'One word' : `${wrongWords.length} words`} to put right: {wrongWords.slice(0, 5).join(', ')}{wrongWords.length > 5 ? ' and more' : ''}.</> : 'Nothing in your mistake book yet, so this starts with everyday words. Any word you get wrong in a test or drill is kept for you here.'
    : drill === 'smart'
    ? personal ? <>These words lean on {targets.slice(0, 6).map(target => <kbd className="key" key={target}>{target}</kbd>)}</> : 'No weak keys on record yet, so this starts with everyday words. Finish a run or two and it adapts to you.'
    : about.tip;

  return <>
    <TypingWorkspace kind="practice" onPractise={onPractise} keyGuide={guide}
      heading={<><h1>{reading ? book.info.title : about.heading}</h1><p>{intro}</p>{drill === 'letters' && <LetterRow path={path}/>}</>}
      summary={summary} tip={['smart', 'mistakes', 'letters', 'book'].includes(drill) ? about.tip : undefined} onNewText={reading ? () => book.go(Math.min(book.total - 1, book.page + 1)) : undefined} onFinished={reading && ready ? book.finish : undefined}
      plan={{ testMode: own || reading ? 'words' : 'time', duration, wordCount: reading ? pageWords.length : Math.max(1, customWords), extra, nextLabel: reading ? 'Next page' : undefined, source: reading ? book.info.author : undefined, textType: own ? 'custom text' : drill === 'smart' ? 'smart drill' : drill === 'mistakes' ? 'my mistakes' : drill, vocabulary: words, modeLabel: reading ? `Book · ${book.info.title}` : own ? `Your text · ${customWords} words Practice` : `${words} · ${duration / 60}m Practice · ${drill === 'smart' ? 'smart drill' : drill === 'mistakes' ? 'my mistakes' : drill}`, generate: own && !custom ? () => emptyOwnText : generate, language: usesWords ? vocabulary.language : 'en', resetKey: [drill, reading ? `${book.id}-${book.page}-${ready}` : drill === 'letters' ? path.open.length + goal : '', duration, usesWords ? vocabulary.level + vocabulary.ready : '', own ? custom : '', asked ? [...asked.keys, ...asked.pairs, ...asked.words ?? []].join() : ''].join('|') }}
      setup={<>
        <TextChoices label="Drill" value={drill} options={choices} onChange={choose}/>
        {reading && <SetupGroup label="Book"><Segmented label="Book" value={book.id} onChange={book.setId} options={books.map(row => ({ value: row.id, label: row.id === 'alice' ? 'Alice' : 'Moby Dick', title: `${row.title}, ${row.author}` }))}/></SetupGroup>}
        {reading && book.book && book.at && <><div className="setup-group"><ThemedSelect label="Chapter" value={String(book.at.chapter)} options={book.book.chapters.map((chapter, index) => ({ value: String(index), label: `${index + 1}. ${chapter.title}` }))} onChange={next => book.go(chapterStart(book.book!, Number(next)))}/></div>
          <SetupGroup label={`Page ${book.page + 1} of ${book.total}`}><div className="book-pages"><button type="button" className="secondary-button" disabled={book.page === 0} onClick={() => book.go(book.page - 1)}>Back</button><button type="button" className="secondary-button" disabled={book.page + 1 >= book.total} onClick={() => book.go(book.page + 1)}>Skip</button></div><span className="book-progress" role="img" aria-label={`${Math.round(book.page / book.total * 100)} percent of the book`}><i style={{ width: `${book.page / book.total * 100}%` }}/></span></SetupGroup></>}
        {drill === 'letters' && <SetupGroup label="Goal for each letter"><Segmented label="Goal for each letter" value={goal} onChange={setGoal} options={letterGoals.map(value => ({ value, label: String(value), title: `${value} words a minute` }))}/></SetupGroup>}
        {reading ? null : own ? <button type="button" className="secondary-button" onClick={edit}>{custom ? 'Change my text' : 'Paste my text'}</button>
          : <SetupGroup label="How long"><Segmented label="Time" value={duration} onChange={setDuration} options={durations.map(value => ({ value, label: `${value / 60}m`, title: lengthName(value) }))}/></SetupGroup>}
        {usesWords && <VocabularyChoice vocabulary={vocabulary}/>}
        <label className="setup-check"><input type="checkbox" checked={guide} onChange={event => setGuide(event.target.checked)}/> Show hands and keyboard</label>
      </>}/>
    {editor}
  </>;
}
