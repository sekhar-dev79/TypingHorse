import { useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { CaretInput } from '../typing/CaretInput';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, onEnter, PauseCover, RoundMarks, useGame } from './gameKit';
import { compareRecall, lookSeconds, nextLength, pickSentence, RECALL_ROUNDS, recalled, type RecalledWord } from './recallRules';

interface Remembered { sentence: string; words: RecalledWord[]; share: number }
const wordCount = (text: string) => text.split(' ').length;

export function RecallLine({ words }: { words: RecalledWord[] }) {
  return <p className="recall-line">{words.map((word, index) => <span key={index} data-right={word.right}>{word.word}{word.right ? '' : <span className="visually-hidden"> (missed)</span>} </span>)}</p>;
}

export function Flashback() {
  const [first, setFirst] = useState(4), game = useGame('Flashback', { first });
  const [sentence, setSentence] = useState(''), [step, setStep] = useState<'look' | 'type' | 'check'>('look'), [answer, setAnswer] = useState('');
  const [records, setRecords] = useState<Remembered[]>([]), length = useRef(first);
  const field = useRef<HTMLInputElement>(null), nextButton = useRef<HTMLButtonElement>(null);
  const score = records.reduce((sum, row) => sum + Math.round(row.share * wordCount(row.sentence) * 25), 0), last = records[records.length - 1];

  function start() { length.current = first; setRecords([]); setSentence(pickSentence(first, [])); setAnswer(''); setStep('look'); game.start(); }
  // The bar is a CSS animation, so pausing it pauses the look as well.
  useEffect(() => { if (game.active && step === 'type') field.current?.focus({ preventScroll: true }); if (game.active && step === 'check') nextButton.current?.focus({ preventScroll: true }); }, [game.active, step]);
  useEffect(() => {
    if (!game.active || step !== 'look') return;
    // Ready early? The first letter hides the sentence and starts the answer.
    const early = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.key.length !== 1 || document.querySelector('[role="dialog"]')) return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select') || (event.key === ' ' && (event.target as HTMLElement).closest?.('button, a, summary'))) return;
      event.preventDefault(); setAnswer(event.key === ' ' ? '' : event.key); setStep('type');
    };
    window.addEventListener('keydown', early);
    return () => window.removeEventListener('keydown', early);
  }, [game.active, step]);
  function check() {
    if (!game.active || step !== 'type' || !answer.trim()) return;
    const words = compareRecall(sentence, answer), share = recalled(words);
    length.current = nextLength(wordCount(sentence), share);
    setRecords(rows => [...rows, { sentence, words, share }]); setStep('check');
  }
  function next() {
    if (records.length >= RECALL_ROUNDS) { game.finish(); return; }
    setSentence(pickSentence(length.current, records.map(row => row.sentence))); setAnswer(''); setStep('look');
  }

  if (game.phase === 'finished') {
    const complete = records.length === RECALL_ROUNDS, longest = Math.max(0, ...records.filter(row => row.share === 1).map(row => wordCount(row.sentence))), kept = records.reduce((sum, row) => sum + row.words.filter(word => word.right).length, 0), total = records.reduce((sum, row) => sum + row.words.length, 0);
    return <SessionReport title={longest ? `You held ${longest} words in your head` : complete ? 'Your memory is warming up' : 'Round stopped'} subtitle={`Flashback · from ${first} words`}
      gameData={{ game: 'Flashback', outcome: complete ? 'completed' : 'stopped', first, score, longest, activeSeconds: game.seconds(), records: records.map(({ sentence, share }) => ({ sentence, share })) }}
      metrics={[{ label: 'Longest sentence', value: longest ? `${longest} words` : '–', note: 'with every word right' }, { label: 'Words remembered', value: total ? `${kept} of ${total}` : '–' }, { label: 'Score', value: score }]}
      details={[{ label: 'Sentences', value: records.length }, { label: 'Perfect sentences', value: records.filter(row => row.share === 1).length }, { label: 'Time', value: `${game.seconds().toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Play again</button><button className="text-button" onClick={game.setup}>Change the start</button></>}>
      {records.length > 0 && <section className="sheet"><h2>What you remembered</h2><div className="recall-review">{records.map((row, index) => <RecallLine key={index} words={row.words}/>)}</div></section>}
    </SessionReport>;
  }
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="First sentence" value={first} options={[{ value: 4, label: 'Start with 4 words' }, { value: 7, label: '7' }, { value: 10, label: '10' }]} onChange={setFirst}/><p>Sentences get longer when you remember all of them.</p></div>
      : <><Hud items={[{ label: 'Sentence', value: `${Math.min(RECALL_ROUNDS, records.length + (step === 'check' ? 0 : 1))} of ${RECALL_ROUNDS}` }, { label: 'Length', value: `${wordCount(sentence)} words` }, { label: 'Score', value: score }]}/><RoundMarks total={RECALL_ROUNDS} results={records.map(row => row.share === 1)} label={`${records.length} of ${RECALL_ROUNDS} sentences done`}/></>}
    <div className="game-stage recall-stage" data-step={step}>
      {game.phase === 'ready' ? <GameCover art={<GameArt id="flashback"/>} title="Look. Hide. Type it back." action="Show me a sentence" onAction={start}>Skilled typists read a few words ahead of their fingers. This game stretches how much you can hold.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : step === 'look' ? <><p className="stage-cue">Read it and remember it</p><p className="recall-sentence">{sentence}</p><div className="look-bar" key={sentence} style={{ '--look': `${lookSeconds(sentence)}s` } as React.CSSProperties}><i onAnimationEnd={() => setStep('type')}/></div><button className="secondary-button" onClick={() => setStep('type')}>I have it</button></>
        : step === 'type' ? <form onSubmit={event => event.preventDefault()}><p className="stage-cue">Type what you remember</p><CaretInput ref={field} aria-label="Type the sentence from memory" onKeyDown={onEnter(check)} value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={200}/><p className="quiet">Capitals and punctuation are not counted. Missing a word? Type the rest.</p><button type="button" className="primary-button" disabled={!answer.trim()} onClick={check}>Check it</button></form>
        : last && <div role="status"><p className="stage-cue">{last.share === 1 ? 'Every word. The next one is longer.' : `${last.words.filter(word => word.right).length} of ${last.words.length} words`}</p><RecallLine words={last.words}/><button ref={nextButton} className="primary-button" onKeyDown={onEnter(next)} onClick={next}>{records.length >= RECALL_ROUNDS ? 'See how you did' : 'Next sentence'}</button></div>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish}/>}
  </section>;
}
