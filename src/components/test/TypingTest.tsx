import { useCallback, useEffect, useState } from 'react';
import type { TestMode } from '../../hooks/useTypingRun';
import { useVocabulary } from '../../hooks/useVocabulary';
import type { DrillFocus } from '../../lib/focus';
import { generateByType, type TextType } from '../../utils/wordGenerator';
import { Segmented } from '../ui/Segmented';
import { PaceChoice, SetupGroup, TextChoices, VocabularyChoice, type TextChoice } from '../typing/RunSetup';
import { TypingWorkspace } from '../typing/TypingWorkspace';

const texts: TextChoice<TextType>[] = [
  { value: 'words', label: 'Common words', sample: 'house light story' },
  { value: 'sentences', label: 'Real sentences', sample: 'A river never runs straight.' },
  { value: 'punctuation', label: 'Punctuation', sample: '"Ready?" Yes, always.' },
  { value: 'numbers', label: 'Numbers', sample: '9:45 $24.50 1,280' },
  { value: 'alphanumeric', label: 'Letters + numbers', sample: 'k4t 9mz b27' },
  { value: 'code', label: 'Code', sample: 'const total = 12;' },
];
const names: Record<string, string> = { words: 'common words', sentences: 'real sentences', punctuation: 'punctuation', numbers: 'numbers', alphanumeric: 'letters and numbers', code: 'code' };
const usesVocabulary = (type: TextType) => type === 'words' || type === 'punctuation';
export const lengthName = (seconds: number) => seconds < 60 ? `${seconds} seconds` : seconds === 60 ? '1 minute' : `${seconds / 60} minutes`;

export function readChoice<T extends string | number>(key: string, options: readonly T[], fallback: T): T {
  const saved = localStorage.getItem(key);
  return options.find(option => String(option) === saved) ?? fallback;
}

const durations = [15, 30, 60, 120, 300] as const, counts = [10, 25, 50, 100] as const;

export default function TypingTest({ onPractise }: { onPractise: (focus: DrillFocus) => void }) {
  const vocabulary = useVocabulary('th-vocabulary');
  const [testMode, setTestMode] = useState<TestMode>(() => readChoice<TestMode>('th-testMode', ['time', 'words'], 'time'));
  const [duration, setDuration] = useState<number>(() => readChoice<number>('th-duration', durations, 60));
  const [wordCount, setWordCount] = useState<number>(() => readChoice<number>('th-wordCount', counts, 25));
  const [textType, setTextType] = useState<TextType>(() => readChoice('th-textType', texts.map(text => text.value), 'words'));
  useEffect(() => {
    localStorage.setItem('th-testMode', testMode); localStorage.setItem('th-duration', String(duration));
    localStorage.setItem('th-wordCount', String(wordCount)); localStorage.setItem('th-textType', textType);
  }, [testMode, duration, wordCount, textType]);

  const { pool } = vocabulary;
  const generate = useCallback((count: number) => generateByType(textType, count, pool), [textType, pool]);
  const words = usesVocabulary(textType) ? vocabulary.label : 'Simple English';
  const length = testMode === 'time' ? `${duration}s` : `${wordCount} words`;
  // The label format is shared with earlier results, which keeps old and new runs in the same group.
  const suffix = textType === 'words' ? '' : textType === 'alphanumeric' ? ' · alpha-numeric' : ` · ${textType}`;
  const summary = `${testMode === 'time' ? lengthName(duration) : `${textType === 'sentences' ? 'about ' : ''}${wordCount} words`} of ${names[textType]}`;

  return <TypingWorkspace kind="test" onPractise={onPractise}
    heading={<><h1>Speed test</h1><p>{summary[0]!.toUpperCase() + summary.slice(1)}. See how fast you are, and what to work on next.</p></>}
    summary={summary}
    plan={{ testMode, duration, wordCount, textType, vocabulary: words, modeLabel: `${words} · ${length}${suffix}`, generate, resetKey: [testMode, duration, wordCount, textType, usesVocabulary(textType) ? vocabulary.level + vocabulary.ready : ''].join('|') }}
    setup={<>
      <SetupGroup label="How long">
        <Segmented label="Measure by" value={testMode} onChange={setTestMode} options={[{ value: 'time', label: 'Time' }, { value: 'words', label: 'Words' }]}/>
        {testMode === 'time'
          ? <Segmented label="Time" value={duration} onChange={setDuration} options={durations.map(value => ({ value, label: value < 60 ? `${value}s` : `${value / 60}m`, title: lengthName(value) }))}/>
          : <Segmented label="Number of words" value={wordCount} onChange={setWordCount} options={counts.map(value => ({ value, label: value }))}/>}
      </SetupGroup>
      <TextChoices label="What to type" value={textType} options={texts} onChange={setTextType}/>
      {usesVocabulary(textType) && <VocabularyChoice vocabulary={vocabulary}/>}
      <PaceChoice/>
    </>}/>;
}
