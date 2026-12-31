import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSettings } from '../../core/settingsStore';
import { extracts } from '../../data/extracts';
import { passages } from '../../data/passages';
import { cleanTwists, twistText } from '../../data/twists';
import { useVocabulary } from '../../hooks/useVocabulary';
import { dailyRide } from '../../lib/daily';
import type { DrillFocus } from '../../lib/focus';
import { britishWord, withoutAccents } from '../../utils/spelling';
import { generateByType, type TextType } from '../../utils/wordGenerator';
import { emptyOwnText, useOwnText } from '../typing/OwnText';
import { OtherLength, PaceChoice, SetupGroup, TextChoices, TwistChoice, VocabularyChoice, type TextChoice } from '../typing/RunSetup';
import { TypingWorkspace } from '../typing/TypingWorkspace';
import { Segmented } from '../ui/Segmented';
import { testLengthFor } from '../../app/pages';
import { TestLinks } from '../guides/GuidesPage';
import { RideBoard } from '../results/RideBoard';
import { FreeWriting } from './FreeWriting';

const everyday = 'Everyday', work = 'At work', hard = 'Awkward on purpose';
const texts: TextChoice<TextType>[] = [
  { value: 'words', label: 'Common words', sample: 'house light story', group: everyday },
  { value: 'sentences', label: 'Real sentences', sample: 'A river never runs straight.', group: everyday },
  { value: 'punctuation', label: 'Punctuation', sample: '"Ready?" Yes, always.', group: everyday },
  { value: 'numbers', label: 'Numbers', sample: '9:45 $24.50 1,280', group: work },
  { value: 'code', label: 'Code', sample: 'const total = 12;', group: work },
  { value: 'alphanumeric', label: 'Letters + numbers', sample: 'k4t 9mz b27', group: work },
  { value: 'hex', label: 'Hexadecimal', sample: '3fa8 00c7 be12', group: work },
  { value: 'network', label: 'Network addresses', sample: '192.168.0.14', group: work },
  { value: 'longwords', label: 'Long words', sample: 'particularly communication', group: hard },
  { value: 'doubles', label: 'Double letters', sample: 'coffee balloon committee', group: hard },
  { value: 'madeup', label: 'Made-up words', sample: 'plooth graint sterk', group: hard },
  { value: 'symbols', label: 'Only symbols', sample: '{%} =& #;', group: hard },
  { value: 'binary', label: 'Binary', sample: '0110 1011 1000', group: hard },
  { value: 'morse', label: 'Morse code', sample: '-/..../.', group: hard },
];
const names: Record<string, string> = { words: 'common words', sentences: 'real sentences', punctuation: 'punctuation', numbers: 'numbers', alphanumeric: 'letters and numbers', code: 'code', hex: 'hexadecimal', network: 'network addresses', longwords: 'long words', doubles: 'words with double letters', madeup: 'made-up words', symbols: 'symbols', binary: 'binary', morse: 'Morse code' };
const usesVocabulary = (type: TextType) => ['words', 'punctuation', 'longwords', 'doubles', 'morse'].includes(type);
export const lengthName = (seconds: number) => seconds < 60 ? `${seconds} seconds` : seconds === 60 ? '1 minute' : seconds % 60 ? `${seconds} seconds` : `${seconds / 60} minutes`;

export function readChoice<T extends string | number>(key: string, options: readonly T[], fallback: T): T {
  const saved = localStorage.getItem(key);
  return options.find(option => String(option) === saved) ?? fallback;
}
function readNumber(key: string, min: number, max: number, fallback: number) {
  const saved = Number(localStorage.getItem(key) ?? NaN);
  return Number.isInteger(saved) && saved >= min && saved <= max ? saved : fallback;
}

type Kind = 'time' | 'words' | 'passage' | 'daily' | 'own' | 'free';
type Size = 'any' | 'short' | 'medium' | 'long';
const kinds: { value: Kind; label: string; title: string }[] = [
  { value: 'time', label: 'Time', title: 'Type until the clock stops' }, { value: 'words', label: 'Words', title: 'Type a set number of words' }, { value: 'passage', label: 'Passage', title: 'A short text from beginning to end' },
  { value: 'daily', label: 'Daily ride', title: 'One text a day, the same for everyone' }, { value: 'own', label: 'Your text', title: 'Paste anything you like' }, { value: 'free', label: 'Blank page', title: 'Write whatever comes to mind' },
];
const durations = [15, 30, 60, 120, 300], counts = [10, 25, 50, 100];
const library = [...extracts.map(row => ({ source: row.source, words: row.text.split(' ') })), ...passages.map(row => ({ source: `${row.title}, a TypingHorse original`, words: row.text.split(' ') }))];
const sizes: Record<Size, (count: number) => boolean> = { any: () => true, short: count => count < 32, medium: count => count >= 32 && count < 52, long: count => count >= 52 };

export default function TypingTest({ onPractise, detail = null }: { onPractise: (focus: DrillFocus) => void; /** The end of the address: the daily ride or a length. */ detail?: string | null }) {
  const daily = detail === 'daily', asked = testLengthFor(detail);
  const { settings } = useSettings();
  const vocabulary = useVocabulary('th-vocabulary'), own = useOwnText();
  const [kind, setKind] = useState<Kind>(() => daily ? 'daily' : asked ? 'time' : readChoice<Kind>('th-testMode', kinds.map(row => row.value), 'time'));
  const [duration, setDuration] = useState(() => asked?.seconds ?? readNumber('th-duration', 5, 3600, 60));
  const [wordCount, setWordCount] = useState(() => readNumber('th-wordCount', 1, 5000, 25));
  const [textType, setTextType] = useState<TextType>(() => readChoice('th-textType', texts.map(text => text.value), 'words'));
  const [size, setSize] = useState<Size>(() => readChoice<Size>('th-passageSize', ['any', 'short', 'medium', 'long'], 'any'));
  const [twists, setTwists] = useState(() => { try { return cleanTwists(JSON.parse(localStorage.getItem('th-twists') ?? '[]')); } catch { return []; } });
  const [passage, setPassage] = useState(0), [ride] = useState(() => dailyRide());
  useEffect(() => {
    localStorage.setItem('th-testMode', kind === 'daily' ? 'time' : kind); localStorage.setItem('th-duration', String(duration));
    localStorage.setItem('th-wordCount', String(wordCount)); localStorage.setItem('th-textType', textType); localStorage.setItem('th-passageSize', size); localStorage.setItem('th-twists', JSON.stringify(twists.map(twist => twist.id)));
  }, [kind, duration, wordCount, textType, size, twists]);

  const { pool } = vocabulary, { plainLetters, britishSpelling } = settings;
  const inUse = kind === 'daily' ? [] : twists, twistKey = inUse.map(twist => twist.id).join();
  const shelf = useMemo(() => library.filter(row => sizes[size](row.words.length)), [size]), chosen = shelf[passage % shelf.length]!;
  useEffect(() => setPassage(Math.floor(Math.random() * shelf.length)), [shelf]);
  const finish = useCallback((words: string[]) => {
    // The daily ride is the same for everyone, whatever they have chosen.
    if (kind === 'daily') return words;
    let text = words;
    if (britishSpelling) text = text.map(britishWord);
    if (plainLetters) text = text.map(withoutAccents);
    return twistText(text, inUse);
  }, [kind, britishSpelling, plainLetters, twistKey]);
  const reads = kind === 'passage' ? chosen.words : kind === 'daily' ? ride.words : own.text ? own.text.split(' ') : emptyOwnText;
  const generate = useCallback((count: number) => finish(kind === 'time' || kind === 'words' ? generateByType(textType, count, pool) : reads), [finish, kind, textType, pool, reads]);
  // Asking for a new run in passage mode brings a new passage.
  const nextPassage = useCallback(() => { setPassage(now => now + 1 + Math.floor(Math.random() * Math.max(1, shelf.length - 1))); }, [shelf.length]);

  const timed = kind === 'time', measured = timed || kind === 'words';
  const words = measured && usesVocabulary(textType) ? vocabulary.label : 'Simple English';
  const length = timed ? `${duration}s` : `${wordCount} words`;
  // The label format is shared with earlier results, which keeps old and new runs in the same group.
  const suffix = textType === 'words' ? '' : textType === 'alphanumeric' ? ' · alpha-numeric' : ` · ${textType}`;
  const summary = measured ? `${timed ? lengthName(duration) : `${textType === 'sentences' ? 'about ' : ''}${wordCount} words`} of ${names[textType]}`
    : kind === 'passage' ? `a passage of ${reads.length} words` : kind === 'daily' ? `daily ride ${ride.number}` : kind === 'own' ? `${own.words} words of your own text` : 'a blank page';
  const plan = measured ? { textType, modeLabel: `${words} · ${length}${suffix}` }
    : kind === 'passage' ? { textType: 'passage', modeLabel: `Passage · ${size === 'any' ? 'any length' : size}` } : kind === 'daily' ? { textType: 'daily ride', modeLabel: `Daily ride · ${ride.day}` } : { textType: 'custom text', modeLabel: `Your text · ${own.words} words` };
  const onAsked = asked !== null && kind === 'time' && duration === asked.seconds;
  const heading = kind === 'daily' ? <><h1>Daily ride {ride.number}</h1><p>One text a day, the same for everyone. Ride it as often as you like and beat your best.</p></>
    : <><h1>{onAsked ? asked.title : 'Speed test'}</h1><p>{summary[0]!.toUpperCase() + summary.slice(1)}. See how fast you are, and what to work on next.</p></>;
  const setup = <>
    <div className="setup-group setup-kind"><p className="setup-label">Kind of test</p><Segmented label="Kind of test" value={kind} onChange={next => { setKind(next); if (next === 'own' && !own.text) own.edit(); }} options={kinds}/></div>
    {timed && <SetupGroup label="How long"><div className="length-row"><Segmented label="Time" value={duration} onChange={setDuration} options={durations.map(value => ({ value, label: value < 60 ? `${value}s` : `${value / 60}m`, title: lengthName(value) }))}/><OtherLength value={duration} usual={durations} unit="seconds" min={5} max={3600} onChange={setDuration}/></div></SetupGroup>}
    {kind === 'words' && <SetupGroup label="How many"><div className="length-row"><Segmented label="Number of words" value={wordCount} onChange={setWordCount} options={counts.map(value => ({ value, label: value }))}/><OtherLength value={wordCount} usual={counts} unit="words" min={1} max={5000} onChange={setWordCount}/></div></SetupGroup>}
    {kind === 'passage' && <SetupGroup label="How long"><Segmented label="Passage length" value={size} onChange={setSize} options={[{ value: 'any', label: 'Any' }, { value: 'short', label: 'Short' }, { value: 'medium', label: 'Medium' }, { value: 'long', label: 'Long' }]}/></SetupGroup>}
    {kind === 'passage' && <SetupGroup label="Not this one?"><button type="button" className="secondary-button" onClick={nextPassage}>Another passage</button></SetupGroup>}
    {kind === 'own' && <SetupGroup label="Text"><button type="button" className="secondary-button" onClick={own.edit}>{own.text ? 'Change my text' : 'Paste my text'}</button></SetupGroup>}
    {measured && <TextChoices label="What to type" value={textType} options={texts} onChange={setTextType}/>}
    {measured && usesVocabulary(textType) && <VocabularyChoice vocabulary={vocabulary}/>}
    {kind !== 'free' && <PaceChoice/>}
    {kind !== 'free' && kind !== 'daily' && <TwistChoice active={twists} onChange={ids => setTwists(cleanTwists(ids))}/>}
  </>;

  if (kind === 'free') return <FreeWriting setup={setup} summary={summary}/>;
  return <><TypingWorkspace kind="test" onPractise={onPractise} heading={heading} summary={summary} setup={setup} onNewText={kind === 'passage' ? nextPassage : undefined}
    plan={{ testMode: timed ? 'time' : 'words', duration, wordCount: measured ? wordCount : reads.length, vocabulary: words, twists: inUse, language: measured && usesVocabulary(textType) ? vocabulary.language : 'en', source: kind === 'passage' ? chosen.source : kind === 'daily' ? ride.title : undefined, generate, ...plan,
      resetKey: [kind, timed ? duration : '', kind === 'words' ? wordCount : '', measured ? textType : '', measured && usesVocabulary(textType) ? vocabulary.level + vocabulary.ready : '', kind === 'passage' ? chosen.source : '', kind === 'own' ? own.text : '', twistKey, plainLetters, britishSpelling].join('|') }}/>{kind === 'daily' && <RideBoard day={ride.day}/>}{own.editor}{onAsked && <section className="test-about" aria-labelledby="about-test"><h2 id="about-test">About the {asked.title}</h2>{asked.about.map(text => <p key={text}>{text}</p>)}<h2>Other lengths</h2><TestLinks except={asked.slug}/></section>}</>;
}
