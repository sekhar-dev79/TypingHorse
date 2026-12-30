import { ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { WORD_LIST } from '../../data/words';
import { fingerFor, keyLabel } from '../../utils/fingerGuide';
import { SessionReport } from '../results/SessionReport';
import { ThemedSelect } from '../settings/ThemedSelect';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, KeyCatcher, PauseCover, useGame } from './gameKit';
import { GameWord } from './GameWord';

type Mode = 'letters' | 'words' | 'grid';
type Target = { id: number; word: string; typed: string; angle: number; radius: number; lane: number; life: number };
const SECONDS = 60, SHIELDS = 5;
const modes: { id: Mode; title: string; help: string }[] = [
  { id: 'letters', title: 'Single keys', help: 'Press each key before it reaches the middle.' },
  { id: 'words', title: 'Words', help: 'Type each word before it reaches the middle. The first letter picks the target.' },
  { id: 'grid', title: 'Signals', help: 'Type each word before its light goes out.' },
];
const rows: Record<string, string> = { home: 'asdfghjkl;', upper: 'qwertyuiop', lower: 'zxcvbnm', all: 'abcdefghijklmnopqrstuvwxyz' };
const paces: Record<string, { speed: number; every: number; life: number }> = { easy: { speed: 3, every: 2.6, life: 7 }, normal: { speed: 4, every: 2, life: 7 }, hard: { speed: 5.5, every: 1.5, life: 4 } };
const freshRun = () => ({ targets: [] as Target[], elapsed: 0, spawn: 10, id: 0, score: 0, lives: SHIELDS, keys: 0, errors: 0, cleared: 0, streak: 0, bestStreak: 0, locked: 0, missed: {} as Record<string, number> });

export function OrbitArena() {
  const [mode, setMode] = useState<Mode>('letters'), [difficulty, setDifficulty] = useState('easy'), [keySet, setKeySet] = useState('home');
  const current = modes.find(item => item.id === mode)!, pace = paces[difficulty]!, game = useGame('Keyboard Defender', { mode, difficulty, keySet });
  const [targets, setTargets] = useState<Target[]>([]), [remaining, setRemaining] = useState(SECONDS), [focused, setFocused] = useState(false), [feedback, setFeedback] = useState('');
  const [shot, setShot] = useState<{ x: number; y: number; id: number } | null>(null), run = useRef(freshRun());
  const pool = useMemo(() => WORD_LIST.filter(word => word.length > 2 && word.length <= (difficulty === 'hard' ? 7 : 5)), [difficulty]);

  function start() { run.current = freshRun(); setShot(null); setTargets([]); setRemaining(SECONDS); setFeedback(''); game.start(); }
  useEffect(() => {
    if (!game.active) return;
    let frame = 0, before = performance.now(), painted = 0;
    const loop = (now: number) => {
      const state = run.current, seconds = Math.min(.1, (now - before) / 1000); before = now; state.elapsed += seconds; state.spawn += seconds;
      if (state.spawn >= pace.every && state.targets.length < 5) {
        state.spawn = 0;
        const keys = rows[keySet]!, taken = state.targets.map(target => target.word[0]);
        // Two targets never start with the same letter, so the first key is always clear.
        let word = '';
        for (let attempt = 0; attempt < 30 && (!word || taken.includes(word[0])); attempt++) word = mode === 'letters' ? keys[Math.floor(Math.random() * keys.length)]! : pool[Math.floor(Math.random() * pool.length)]!;
        const lanes = state.targets.map(target => target.lane); let lane = Math.floor(Math.random() * 9); while (lanes.includes(lane)) lane = (lane + 1) % 9;
        const id = ++state.id; state.targets.push({ id, word, typed: '', angle: id * 2.399, radius: 44, lane, life: pace.life });
      }
      for (const target of state.targets) { target.radius -= seconds * pace.speed; target.angle += seconds * (mode === 'letters' ? .18 : .04); target.life -= seconds; }
      const lost = state.targets.filter(target => mode === 'grid' ? target.life <= 0 : target.radius <= 9);
      if (lost.length) {
        state.lives = Math.max(0, state.lives - lost.length); state.streak = 0; state.targets = state.targets.filter(target => !lost.includes(target));
        if (lost.some(target => target.id === state.locked)) state.locked = 0;
        for (const target of lost) state.missed[target.word] = (state.missed[target.word] ?? 0) + 1;
        setFeedback(`${lost.map(target => keyLabel(target.word)).join(', ')} got through.`);
      }
      // Thirty updates a second are plenty for React. The caret moves on its own.
      if (now - painted >= 33) { setTargets(state.targets.map(target => ({ ...target }))); setRemaining(Math.max(0, Math.ceil(SECONDS - state.elapsed))); painted = now; }
      if (state.elapsed >= SECONDS || state.lives <= 0) { game.finish(); return; }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [game.active, mode, pace, pool, keySet]);

  function type(key: string) {
    if (!game.active) return;
    const state = run.current;
    if (key === 'Backspace') { const target = state.targets.find(item => item.id === state.locked); if (target) { target.typed = target.typed.slice(0, -1); if (!target.typed) state.locked = 0; } return; }
    const pressed = key.toLowerCase(); state.keys++;
    const target = state.targets.find(item => item.id === state.locked) ?? [...state.targets].sort((a, b) => mode === 'grid' ? a.life - b.life : a.radius - b.radius).find(item => item.word.startsWith(pressed));
    if (!target || target.word[target.typed.length] !== pressed) { state.errors++; state.streak = 0; setFeedback(target ? `Next is ${keyLabel(target.word[target.typed.length]!)}.` : `Nothing starts with ${keyLabel(pressed)}.`); return; }
    state.locked = target.id; target.typed += pressed;
    if (target.typed === target.word) {
      setShot({ x: 50 + Math.cos(target.angle) * target.radius, y: 50 + Math.sin(target.angle) * target.radius, id: target.id });
      state.score += target.word.length * 10 + Math.min(state.streak, 10) * 5; state.cleared++; state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.targets = state.targets.filter(item => item !== target); state.locked = 0; setFeedback(state.streak > 2 ? `${state.streak} in a row` : '');
    }
    setTargets(state.targets.map(item => ({ ...item })));
  }

  const state = run.current;
  if (game.phase === 'finished') {
    const held = state.elapsed >= SECONDS && state.lives > 0, missed = Object.entries(state.missed);
    return <SessionReport title={held ? 'Nothing got past you for a minute' : state.lives <= 0 ? 'The shield gave way' : 'Game stopped'} subtitle={`Keyboard Defender · ${current.title} · ${difficulty}${mode === 'letters' ? ` · ${keySet === 'all' ? 'all letters' : `${keySet} row`}` : ''}`}
      gameData={{ game: 'Keyboard Defender', outcome: state.lives <= 0 ? 'failed' : held ? 'completed' : 'stopped', mode, difficulty, keySet, score: state.score, lives: state.lives, activeSeconds: state.elapsed, stats: { ...state, targets: undefined } }}
      metrics={[{ label: 'Score', value: state.score }, { label: 'Accuracy', value: state.keys ? `${Math.round((state.keys - state.errors) / state.keys * 100)}%` : '–' }, { label: 'Best streak', value: state.bestStreak }]}
      details={[{ label: 'Targets cleared', value: state.cleared }, { label: 'Keys pressed', value: state.keys }, { label: 'Wrong keys', value: state.errors }, { label: 'Shields left', value: `${state.lives} of ${SHIELDS}` }, { label: 'Time', value: `${Math.min(SECONDS, state.elapsed).toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Play again</button><button className="text-button" onClick={game.setup}>Change the game</button></>}>
      {missed.length > 0 && <section className="sheet"><h2>These got through</h2><ul className="round-review">{missed.map(([word, count]) => <li key={word} data-right="false"><code>{keyLabel(word)}</code><small>{mode === 'letters' ? `use your ${fingerFor(word).toLowerCase()}` : count > 1 ? `${count} times` : ''}</small></li>)}</ul></section>}
    </SessionReport>;
  }
  const closest = [...targets].sort((a, b) => a.radius - b.radius)[0];
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Targets" value={mode} options={modes.map(item => ({ value: item.id, label: item.title }))} onChange={setMode}/>{mode === 'letters' && <ThemedSelect label="Keys" value={keySet} onChange={setKeySet} options={[{ value: 'home', label: 'Home row' }, { value: 'upper', label: 'Upper row' }, { value: 'lower', label: 'Lower row' }, { value: 'all', label: 'All letters' }]}/>}<ThemedSelect label="Pace" value={difficulty} onChange={setDifficulty} options={[{ value: 'easy', label: 'Easy', description: 'Slow, with short words' }, { value: 'normal', label: 'Normal', description: 'A little faster' }, { value: 'hard', label: 'Hard', description: 'Fast, with longer words' }]}/></div>
      : <Hud items={[{ label: 'Score', value: state.score.toLocaleString() }, { label: 'Time left', value: `${remaining} s` }, { label: 'Shields', value: <span className="shields" role="img" aria-label={`${state.lives} of ${SHIELDS}`}>{Array.from({ length: SHIELDS }, (_, index) => <i key={index} data-on={index < state.lives}/>)}</span> }]}/>}
    <div className={`game-stage defend-stage ${mode === 'grid' ? 'signal-stage' : ''}`} data-playing={game.active}>
      {game.phase === 'ready' ? <GameCover art={<GameArt id="reflex"/>} title="Defend the keyboard" action="Start the minute" onAction={start}>{current.help} You have five shields and one minute.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <>
          {mode === 'grid' ? <div className="signal-cells" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index}/>)}</div> : <div className="defend-rings" aria-hidden="true"><i/><i/><i/></div>}
          {mode !== 'grid' && <div className="defend-core" key={`core-${state.cleared}`} data-hit={state.cleared > 0} aria-hidden="true"><ShieldCheck size={30}/></div>}
          {shot && mode !== 'grid' && <svg key={`beam-${shot.id}`} className="defend-beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="50" y1="50" x2={shot.x} y2={shot.y} vectorEffect="non-scaling-stroke"/></svg>}
          {targets.map(target => <div key={target.id} className="defend-target" data-locked={state.locked === target.id} data-near={mode === 'grid' ? target.life < 2 : target.radius < 20} style={mode === 'grid' ? { left: `${17 + target.lane % 3 * 33}%`, top: `${17 + Math.floor(target.lane / 3) * 33}%` } : { left: `${50 + Math.cos(target.angle) * target.radius}%`, top: `${50 + Math.sin(target.angle) * target.radius}%` }}>
            <GameWord word={target.word} typed={target.typed} active={focused && state.locked === target.id}/>{mode === 'grid' && <span className="signal-life" style={{ transform: `scaleX(${Math.max(0, target.life / pace.life)})` }}/>}
          </div>)}
          <KeyCatcher enabled={game.active} onKey={type} label="Type a target to clear it" onFocusChange={setFocused}/>
        </>}
    </div>
    {game.phase === 'playing' && <p className="game-note" role="status">{feedback || (mode === 'letters' && closest ? `${keyLabel(closest.word)} is closest. Use your ${fingerFor(closest.word).toLowerCase()}.` : 'The closest target matters most.')}</p>}
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish}/>}
  </section>;
}
