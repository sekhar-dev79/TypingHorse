import { LockKeyhole, LockKeyholeOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { CaretInput } from '../typing/CaretInput';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, onEnter, PauseCover, RoundMarks, RoundReview, useGame } from './gameKit';
import { createSkillRound, firstDifference, type SkillKind, type SkillPrompt } from './skillRounds';

const ROUNDS = 8;
interface Solved { target: string; solved: boolean; firstTry: boolean }
const words = {
  proofreader: { name: 'Proofreader', title: 'Every sentence has a mistake', cover: 'Find it and fix it with as few keys as you can. The arrow keys, Home and End get you there faster than Backspace.', action: 'Start reading', round: 'Sentence', check: 'Check my fix', label: 'Fix the sentence' },
  vault: { name: 'Symbol Vault', title: 'Eight locks between you and the vault', cover: 'Type each code exactly. Capitals, brackets and spaces all count.', action: 'Pick the first lock', round: 'Lock', check: 'Try the code', label: 'Type the code' },
};

/** The word being typed at this place, or the one before it. */
const wordAt = (text: string, at: number) => { const start = text.lastIndexOf(' ', Math.max(0, at - 1)) + 1; return text.slice(start).split(' ')[0] || text.trim().split(' ').slice(-1)[0]!; };

export function SkillChallenge({ kind }: { kind: SkillKind }) {
  const proof = kind === 'proofreader', text = words[kind];
  const [difficulty, setDifficulty] = useState('normal'), game = useGame(text.name, { difficulty });
  const [prompts, setPrompts] = useState<SkillPrompt[]>([]), [index, setIndex] = useState(0), [input, setInput] = useState(''), [tries, setTries] = useState(0), [attempts, setAttempts] = useState(0);
  const [resolved, setResolved] = useState(false), [feedback, setFeedback] = useState(''), [records, setRecords] = useState<Solved[]>([]);
  const field = useRef<HTMLInputElement>(null), nextButton = useRef<HTMLButtonElement>(null), prompt = prompts[index];
  const solved = records.filter(row => row.solved).length, firstTry = records.filter(row => row.firstTry).length, score = records.reduce((sum, row) => sum + (row.firstTry ? 100 : row.solved ? 60 : 0), 0);

  function start() { const round = createSkillRound(kind, difficulty); setPrompts(round); setIndex(0); setInput(round[0]!.initial); setRecords([]); setAttempts(0); setTries(0); setFeedback(''); setResolved(false); game.start(); }
  useEffect(() => { if (!game.active) return; if (resolved) nextButton.current?.focus({ preventScroll: true }); else { field.current?.focus({ preventScroll: true }); if (proof) field.current?.setSelectionRange(0, 0); } }, [game.active, index, resolved, proof]);
  function check() {
    if (!prompt || !game.active || resolved) return;
    setAttempts(value => value + 1);
    const at = firstDifference(input, prompt.target);
    if (at === -1) { setRecords(rows => [...rows, { target: prompt.target, solved: true, firstTry: tries === 0 }]); setFeedback(tries === 0 ? 'Right first time.' : 'Got it.'); setResolved(true); return; }
    setTries(value => value + 1);
    // Proofreader keeps the answer back: first the kind of mistake, then the place.
    setFeedback(proof ? tries === 0 ? prompt.hint : `Look closely at “${wordAt(input, at)}”.` : input.length < at + 1 ? `${input ? 'So far so good. ' : ''}It is ${prompt.target.length} characters long.` : `Character ${at + 1} should be ${prompt.target[at] === undefined ? 'left out' : prompt.target[at] === ' ' ? 'a space' : prompt.target[at]}.`);
    if (!proof) field.current?.setSelectionRange(at, Math.min(input.length, at + 1));
  }
  function reveal() { if (!prompt || resolved || !game.active) return; setRecords(rows => [...rows, { target: prompt.target, solved: false, firstTry: false }]); setInput(prompt.target); setResolved(true); setFeedback(proof ? prompt.hint : 'Shown, not solved. The next one is yours.'); }
  function next() { if (index === prompts.length - 1) { game.finish(); return; } setIndex(index + 1); setInput(prompts[index + 1]!.initial); setResolved(false); setTries(0); setFeedback(''); }

  if (game.phase === 'finished') return <SessionReport title={solved === ROUNDS ? proof ? 'Nothing gets past you' : 'The vault is open' : records.length === ROUNDS ? 'Round complete' : 'Round stopped'} subtitle={`${text.name}${proof ? '' : ` · ${difficulty}`}`}
    gameData={{ game: text.name, outcome: records.length >= ROUNDS ? 'completed' : 'stopped', passed: solved > ROUNDS / 2, difficulty, seconds: game.seconds(), activeSeconds: game.seconds(), attempts, score, records }}
    metrics={[{ label: 'Score', value: score, note: '100 first time, 60 after' }, { label: 'Solved', value: `${solved} of ${ROUNDS}` }, { label: 'First time', value: firstTry }]}
    details={[{ label: 'Checks', value: attempts }, { label: 'Answers shown', value: records.length - solved }, { label: 'Time', value: `${game.seconds().toFixed(0)} s` }]}
    actions={<><button className="primary-button" onClick={start}>Play again</button>{!proof && <button className="text-button" onClick={game.setup}>Change the locks</button>}</>}>
    <RoundReview title={proof ? 'The sentences, corrected' : 'The codes'} items={records.map(row => ({ label: row.target, right: row.solved, note: row.firstTry ? 'first time' : row.solved ? 'after another look' : 'shown' }))}/>
  </SessionReport>;
  return <section className="game">
    {game.phase === 'ready' ? !proof && <div className="game-setup"><Segmented label="Locks" value={difficulty} options={[{ value: 'easy', label: 'Numbers', title: 'Digits and simple separators' }, { value: 'normal', label: 'Symbols', title: 'Shift keys and mixed symbols' }, { value: 'hard', label: 'Code', title: 'Brackets, quotes and tags' }]} onChange={setDifficulty}/></div>
      : <><Hud items={[{ label: text.round, value: `${index + 1} of ${ROUNDS}` }, { label: 'First time', value: firstTry }, { label: 'Score', value: score }]}/><RoundMarks total={ROUNDS} results={records.map(row => row.solved)} label={`${records.length} of ${ROUNDS} done, ${solved} solved`}/></>}
    <div className={`game-stage ${proof ? 'proof-stage' : 'vault-stage'}`} data-solved={resolved}>
      {game.phase === 'ready' ? <GameCover art={<GameArt id={kind}/>} title={text.title} action={text.action} onAction={start}>{text.cover}</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <form onSubmit={event => event.preventDefault()}>
          {proof ? <p className="stage-cue">{resolved ? 'Corrected' : 'What is wrong here?'}</p> : <><div className="vault-lock" data-open={resolved} aria-hidden="true">{resolved ? <LockKeyholeOpen size={34}/> : <LockKeyhole size={34}/>}</div><p className="vault-code">{prompt?.target}</p></>}
          <CaretInput key={index} ref={field} aria-label={text.label} onKeyDown={onEnter(check)} value={input} onChange={event => setInput(event.target.value)} disabled={resolved} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={120}/>
          <p role="status" className={!resolved && feedback ? 'stage-hint' : ''}>{feedback || (proof ? 'Change it, then press Enter.' : 'Press Enter when it matches.')}</p>
          <div className="stage-buttons">{resolved ? <button ref={nextButton} type="button" className="primary-button" onKeyDown={onEnter(next)} onClick={next}>{index === ROUNDS - 1 ? 'See how you did' : 'Next'}</button> : <><button type="button" className="primary-button" onClick={check}>{text.check}</button><button type="button" className="text-button" onClick={reveal}>Show the answer</button></>}</div>
        </form>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="End the round"/>}
  </section>;
}
