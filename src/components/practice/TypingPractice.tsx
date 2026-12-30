import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import { useVocabulary } from '../../hooks/useVocabulary';
import { drillFocus, hasFocus, type DrillFocus } from '../../lib/focus';
import { cleanCustomText, generateByType, type TextType } from '../../utils/wordGenerator';
import { Dialog } from '../ui/Dialog';
import { Segmented } from '../ui/Segmented';
import { SetupGroup, TextChoices, VocabularyChoice, type TextChoice } from '../typing/RunSetup';
import { TypingWorkspace } from '../typing/TypingWorkspace';
import { lengthName, readChoice } from '../test/TypingTest';

const durations = [60, 120, 300, 600, 1200, 1800] as const;
const drills: Record<string, { heading: string; summary: string; tip: string }> = {
  smart: { heading: 'Smart drill', summary: 'your weak spots', tip: 'Go slowly enough to get the tricky keys right every time.' },
  words: { heading: 'Everyday words', summary: 'everyday words', tip: 'Read the next word while your fingers finish this one.' },
  sentences: { heading: 'Real paragraphs', summary: 'real paragraphs', tip: 'Type in phrases, not letters. Breathe at the full stops.' },
  punctuation: { heading: 'Punctuation and capitals', summary: 'punctuation and capitals', tip: 'Hold Shift with one hand while the other presses the key.' },
  numbers: { heading: 'Numbers and dates', summary: 'numbers and dates', tip: 'Reach up from the home row, then come straight back.' },
  code: { heading: 'Code and symbols', summary: 'code and symbols', tip: 'Brackets come in pairs. Slow down for the closing one.' },
  custom: { heading: 'Your own text', summary: 'your own text', tip: 'Capitals and punctuation count exactly as you pasted them.' },
};
const CUSTOM = 'th-practice-custom';
const show = (key: string) => key.length === 1 ? key.toUpperCase() : key;

export function TypingPractice({ focus: requested, onPractise }: { focus: DrillFocus | null; onPractise: (focus: DrillFocus) => void }) {
  const { progress } = useAccount();
  const vocabulary = useVocabulary('th-practice-vocabulary');
  const [drill, setDrill] = useState<TextType>(() => requested ? 'smart' : readChoice('th-practice-textType', Object.keys(drills) as TextType[], 'smart'));
  const [duration, setDuration] = useState<number>(() => readChoice<number>('th-practice-duration', durations, 60));
  const [guide, setGuide] = useState(() => localStorage.getItem('th-practice-guide') === 'on');
  const [custom, setCustom] = useState(() => cleanCustomText(localStorage.getItem(CUSTOM) ?? ''));
  const [editing, setEditing] = useState(false);
  useEffect(() => { localStorage.setItem('th-practice-textType', drill); localStorage.setItem('th-practice-duration', String(duration)); localStorage.setItem('th-practice-guide', guide ? 'on' : 'off'); }, [drill, duration, guide]);
  useEffect(() => { if (requested) setDrill('smart'); }, [requested]);

  const measured = useMemo(() => drillFocus(progress.sessions), [progress.sessions]);
  const focus = requested ?? measured;
  const personal = hasFocus(focus);
  // The finished run changes what is measured. The text in front of someone should not change with it.
  const inUse = useRef(focus); inUse.current = focus;
  const { pool } = vocabulary;
  const generate = useCallback((count: number) => generateByType(drill, count, pool, inUse.current, custom), [drill, pool, custom]);
  const own = drill === 'custom';
  const customWords = custom ? custom.split(' ').length : 0;
  const usesWords = drill === 'words' || drill === 'punctuation' || drill === 'smart';
  const words = usesWords ? vocabulary.label : 'Simple English';
  const targets = [...focus.keys.map(show), ...focus.pairs];

  function choose(next: TextType) { setDrill(next); if (next === 'custom' && !custom) setEditing(true); }
  const choices: TextChoice<TextType>[] = [
    { value: 'smart', label: 'Smart drill', sample: personal ? <>Works on {targets.slice(0, 5).map(target => <kbd className="key" key={target}>{target}</kbd>)}</> : 'Finds your weak keys as you type' },
    { value: 'words', label: 'Everyday words', sample: 'house light story' },
    { value: 'sentences', label: 'Real paragraphs', sample: 'Bread needs four things.' },
    { value: 'punctuation', label: 'Punctuation', sample: '"Ready?" Yes, always.' },
    { value: 'numbers', label: 'Numbers and dates', sample: '9:45 $24.50 May 4' },
    { value: 'code', label: 'Code and symbols', sample: 'if (total > 12) {' },
    { value: 'custom', label: 'Your own text', sample: customWords ? `${customWords} words saved` : 'Paste anything' },
  ];
  const about = drills[drill]!;
  const summary = own ? `${customWords} words of your own text` : `${lengthName(duration)} of ${about.summary}`;
  const intro = drill === 'smart'
    ? personal ? <>These words lean on {targets.slice(0, 6).map(target => <kbd className="key" key={target}>{target}</kbd>)}</> : 'No weak keys on record yet, so this starts with everyday words. Finish a run or two and it adapts to you.'
    : about.tip;

  return <>
    <TypingWorkspace kind="practice" onPractise={onPractise} keyGuide={guide}
      heading={<><h1>{about.heading}</h1><p>{intro}</p></>}
      summary={summary} tip={drill === 'smart' ? about.tip : undefined}
      plan={{ testMode: own ? 'words' : 'time', duration, wordCount: Math.max(1, customWords), textType: own ? 'custom text' : drill === 'smart' ? 'smart drill' : drill, vocabulary: words, modeLabel: own ? `Your text · ${customWords} words Practice` : `${words} · ${duration / 60}m Practice · ${drill === 'smart' ? 'smart drill' : drill}`, generate: own && !custom ? () => ['Paste', 'some', 'text', 'to', 'practise', 'with', 'it.'] : generate, resetKey: [drill, duration, usesWords ? vocabulary.level + vocabulary.ready : '', own ? custom : '', drill === 'smart' && requested ? [...requested.keys, ...requested.pairs].join() : ''].join('|') }}
      setup={<>
        <TextChoices label="Drill" value={drill} options={choices} onChange={choose}/>
        {own ? <button type="button" className="secondary-button" onClick={() => setEditing(true)}>{custom ? 'Change my text' : 'Paste my text'}</button>
          : <SetupGroup label="How long"><Segmented label="Time" value={duration} onChange={setDuration} options={durations.map(value => ({ value, label: `${value / 60}m`, title: lengthName(value) }))}/></SetupGroup>}
        {usesWords && <VocabularyChoice vocabulary={vocabulary}/>}
        <label className="setup-check"><input type="checkbox" checked={guide} onChange={event => setGuide(event.target.checked)}/> Show hands and keyboard</label>
      </>}/>
    {editing && <CustomText initial={custom} onClose={() => setEditing(false)} onSave={text => { setCustom(text); try { localStorage.setItem(CUSTOM, text); } catch { /* The text still works for this visit. */ } setEditing(false); }}/>}
  </>;
}

function CustomText({ initial, onSave, onClose }: { initial: string; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(initial);
  const clean = cleanCustomText(text), count = clean ? clean.split(' ').length : 0;
  return <Dialog wide title="Type your own text" description="Paste notes, a letter, a poem or a list of words. It stays in this browser." onClose={onClose}>
    <textarea data-autofocus className="custom-text" value={text} maxLength={8000} rows={9} aria-label="Your text" placeholder="Paste or write your text here" onChange={event => setText(event.target.value)}/>
    <div className="button-row"><button type="button" className="primary-button" disabled={!count} onClick={() => onSave(clean)}>Use this text</button><span className="quiet">{count} {count === 1 ? 'word' : 'words'}{text.length > 6000 ? '. Only the first 6,000 characters are used.' : ''}</span></div>
  </Dialog>;
}
