import { Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { CaretInput } from '../typing/CaretInput';
import { Segmented } from '../ui/Segmented';
import { dictationLevels, dictationRound, type DictationLevel } from './dictationRules';
import { RecallLine } from './Flashback';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, onEnter, PauseCover, RoundMarks, useGame } from './gameKit';
import { compareRecall, recalled, type RecalledWord } from './recallRules';

type Voice = 'waiting' | 'ready' | 'none';
/** The device's own voice. Voices often load a moment after the page. */
function useVoice() {
  const [state, setState] = useState<Voice>('speechSynthesis' in window ? 'waiting' : 'none'), voice = useRef<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const look = () => { const english = speechSynthesis.getVoices().filter(item => /^en/i.test(item.lang)); voice.current = english.find(item => item.localService) ?? english[0] ?? null; if (voice.current) setState('ready'); };
    look();
    const late = setTimeout(() => setState(value => value === 'waiting' ? 'none' : value), 2500);
    speechSynthesis.addEventListener?.('voiceschanged', look);
    return () => { clearTimeout(late); speechSynthesis.removeEventListener?.('voiceschanged', look); speechSynthesis.cancel(); };
  }, []);
  const say = useCallback((text: string, rate: number) => {
    if (!voice.current) return;
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text); speech.voice = voice.current; speech.lang = voice.current.lang; speech.rate = rate; speechSynthesis.speak(speech);
  }, []);
  return { state, say };
}
interface Heard { target: string; words: RecalledWord[]; share: number; listens: number }

export function Dictation() {
  const [level, setLevel] = useState<DictationLevel>('everyday'), [slow, setSlow] = useState(1), voice = useVoice();
  const setup = dictationLevels.find(item => item.id === level)!, game = useGame('Dictation', { level });
  const [targets, setTargets] = useState<string[]>([]), [records, setRecords] = useState<Heard[]>([]), [answer, setAnswer] = useState(''), [checked, setChecked] = useState(false);
  const listens = useRef(0), field = useRef<HTMLInputElement>(null), nextButton = useRef<HTMLButtonElement>(null);
  const index = checked ? records.length - 1 : records.length, target = targets[index] ?? '', last = records[records.length - 1];
  const score = records.reduce((sum, row) => sum + Math.round(row.share * (level === 'sentences' ? 200 : 100)), 0);

  const speak = useCallback(() => { if (!target) return; listens.current++; voice.say(target, slow); field.current?.focus({ preventScroll: true }); }, [target, slow, voice.say]);
  const latest = useRef(speak); latest.current = speak;
  useEffect(() => {
    if (!game.active) { if ('speechSynthesis' in window) speechSynthesis.cancel(); return; }
    if (checked) { nextButton.current?.focus({ preventScroll: true }); return; }
    const soon = setTimeout(() => latest.current(), 250);
    return () => clearTimeout(soon);
  }, [game.active, checked, index]);
  function start() { listens.current = 0; setTargets(dictationRound(level)); setRecords([]); setAnswer(''); setChecked(false); game.start(); }
  function check() {
    if (!game.active || checked) return;
    if (!answer.trim()) { speak(); return; }
    const words = compareRecall(target, answer);
    setRecords(rows => [...rows, { target, words, share: recalled(words), listens: listens.current }]); setChecked(true);
  }
  function next() { listens.current = 0; if (records.length >= setup.rounds) { game.finish(); return; } setAnswer(''); setChecked(false); }

  if (game.phase === 'finished') {
    const right = records.filter(row => row.share === 1).length, complete = records.length === setup.rounds, missed = records.filter(row => row.share < 1);
    return <SessionReport title={complete && !missed.length ? 'You caught every word' : complete ? 'Good listening' : 'Dictation stopped'} subtitle={`Dictation · ${setup.label}`}
      gameData={{ game: 'Dictation', outcome: complete ? 'completed' : 'stopped', level, score, activeSeconds: game.seconds(), records: records.map(({ target, share, listens }) => ({ target, share, listens })) }}
      metrics={[{ label: 'Right', value: `${right} of ${setup.rounds}` }, { label: 'Listens', value: records.reduce((sum, row) => sum + row.listens, 0) }, { label: 'Score', value: score }]}
      details={[{ label: 'Time', value: `${game.seconds().toFixed(0)} s` }, { label: 'Voice', value: slow === 1 ? 'Normal speed' : 'Slower' }]}
      actions={<><button className="primary-button" onClick={start}>Play again</button><button className="text-button" onClick={game.setup}>Change the words</button></>}>
      {missed.length > 0 && <section className="sheet"><h2>Listen for these next time</h2><div className="recall-review">{missed.map((row, at) => <RecallLine key={at} words={row.words}/>)}</div></section>}
    </SessionReport>;
  }
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Words" value={level} options={dictationLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><Segmented label="Voice" value={slow} options={[{ value: 1, label: 'Normal voice' }, { value: .7, label: 'Slower' }]} onChange={setSlow}/></div>
      : <><Hud items={[{ label: level === 'sentences' ? 'Sentence' : 'Word', value: `${index + 1} of ${setup.rounds}` }, { label: 'Score', value: score }]}/><RoundMarks total={setup.rounds} results={records.map(row => row.share === 1)} label={`${records.length} of ${setup.rounds} done`}/></>}
    <div className="game-stage dictation-stage">
      {voice.state === 'none' ? <div className="game-cover"><Volume2 size={34}/><h2>This browser has no English voice</h2><p>Dictation uses the voice that comes with your device. Try another browser, or add an English voice in your device settings. Flashback trains the same skill without sound.</p></div>
        : game.phase === 'ready' ? <GameCover art={<GameArt id="dictation"/>} title="Hear it. Type it." action={voice.state === 'waiting' ? 'Looking for a voice…' : 'Start listening'} onAction={() => { if (voice.state === 'ready') start(); }}>{setup.note}, read out by your device. Listen as often as you like.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : checked && last ? <div role="status"><p className="stage-cue">{last.share === 1 ? 'That is it.' : last.words.length === 1 ? 'It was spelled like this:' : `${last.words.filter(word => word.right).length} of ${last.words.length} words`}</p><RecallLine words={last.words}/>{last.share < 1 && <p className="quiet">You typed: {answer}</p>}<button ref={nextButton} className="primary-button" onKeyDown={onEnter(next)} onClick={next}>{records.length >= setup.rounds ? 'See how you did' : 'Next'}</button></div>
        : <form onSubmit={event => event.preventDefault()}><button type="button" className="listen-button" onClick={speak}><Volume2 size={34}/><span>Hear it again</span></button><CaretInput ref={field} aria-label="Type what you hear" onKeyDown={onEnter(check)} value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={200}/><p className="quiet">Press <kbd className="key">Enter</kbd> to check. With nothing typed, it plays again.</p><button type="button" className="primary-button" disabled={!answer.trim()} onClick={check}>Check it</button></form>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish}/>}
  </section>;
}
