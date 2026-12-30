import { useEffect, useRef, useState } from 'react';
import { Horse } from '../brand/Horse';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import type { Gait } from '../../lib/gaits';
import { GameActions, GameCover, Hud, KeyCatcher, PauseCover, RoundMarks, RoundReview, useGame } from './gameKit';
import { GameWord } from './GameWord';
import { approachSeconds, FAULTS_PER_KNOCK, jumpCourse, jumpFaults, jumpLevels, JUMPS, jumpScore, type JumpResult } from './jumpRules';

const HORSE_AT = 24, FAR = 106, LEAP = .62;
/** Width of one stripe of turf, so the ground can roll on without a seam. */
const STRIPE = 82 / Math.sin(100 * Math.PI / 180);
type Stage = 'approach' | 'leap' | 'knock';
const freshRound = (course: string[], wpm: number) => { const total = approachSeconds(course[0] ?? '', wpm) + 1; return { course, index: 0, typed: '', errors: 0, keys: 0, left: total, total, stage: 'approach' as Stage, since: 0, from: FAR, ready: false, ground: 0, results: [] as JumpResult[] }; };

export function ClearRound() {
  const [level, setLevel] = useState<Gait>('trot'), [focused, setFocused] = useState(false), [, repaint] = useState(0);
  const pace = jumpLevels.find(item => item.id === level)!, game = useGame('Clear Round', { level });
  const round = useRef(freshRound([], pace.wpm)), scene = useRef<HTMLDivElement>(null);
  const draw = () => repaint(value => value + 1);

  function start() { round.current = freshRound(jumpCourse(level), pace.wpm); game.start(); }
  /** The word is done or the time is up. Typing moves on at once; the horse catches up. */
  function settle(cleared: boolean, from: number) {
    const run = round.current;
    run.results.push({ word: run.course[run.index]!, cleared, errors: run.errors, spare: cleared ? Math.max(0, run.left) : 0 });
    run.stage = cleared ? 'leap' : 'knock'; run.since = 0; run.from = from; run.index++; run.typed = ''; run.errors = 0; run.ready = false;
  }
  const place = () => { const run = round.current; return HORSE_AT + (FAR - HORSE_AT) * Math.max(0, run.left / run.total); };

  useEffect(() => {
    if (!game.active) return;
    let frame = 0, before = performance.now();
    const loop = (now: number) => {
      const run = round.current, seconds = Math.min(.1, (now - before) / 1000); before = now;
      let fence = place(), lift = 0;
      if (run.stage === 'approach') {
        run.left -= seconds; fence = place();
        if (run.left <= 0) { settle(false, HORSE_AT); draw(); }
      } else {
        run.since += seconds;
        const part = Math.min(1, run.since / LEAP), top = .4;
        fence = part < top ? run.from + (HORSE_AT - run.from) * part / top : HORSE_AT - (HORSE_AT + 26) * (part - top) / (1 - top);
        lift = Math.max(0, 1 - ((part - top) / .38) ** 2) * (run.stage === 'leap' ? 1 : .35);
        if (part === 1) {
          if (run.index >= JUMPS) { game.finish(); return; }
          run.stage = 'approach'; run.total = run.left = approachSeconds(run.course[run.index]!, pace.wpm); fence = FAR;
          if (run.ready) settle(true, FAR);
          draw();
        }
      }
      run.ground += seconds * pace.wpm * 5;
      const style = scene.current?.style;
      style?.setProperty('--fence', String(fence)); style?.setProperty('--lift', String(lift)); style?.setProperty('--ground', `${-(run.ground % STRIPE)}px`);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [game.active, pace.wpm]);

  function type(key: string) {
    const run = round.current, word = run.course[run.index];
    if (!game.active || !word || run.ready || key.length !== 1 || (key === ' ' && !run.typed)) return;
    run.keys++;
    if (key.toLowerCase() !== word[run.typed.length]) run.errors++;
    else {
      run.typed += word[run.typed.length];
      if (run.typed === word) { if (run.stage === 'approach') settle(true, place()); else run.ready = true; }
    }
    draw();
  }

  const run = round.current, results = run.results, faults = jumpFaults(results), clean = results.filter(row => row.cleared && !row.errors).length;
  if (game.phase === 'finished') {
    const score = jumpScore(results, pace.wpm), complete = results.length === JUMPS, errors = results.reduce((sum, row) => sum + row.errors, 0), knocked = results.filter(row => !row.cleared || row.errors);
    const higher = jumpLevels[jumpLevels.indexOf(pace) + 1], easier = jumpLevels[jumpLevels.indexOf(pace) - 1];
    return <SessionReport title={!complete ? 'Round stopped' : faults === 0 ? 'A clear round!' : `Round complete with ${faults} faults`} subtitle={`Clear Round · ${pace.label}`}
      gameData={{ game: 'Clear Round', outcome: complete ? 'completed' : 'stopped', passed: faults === 0, level, score, faults, activeSeconds: game.seconds(), records: results }}
      metrics={[{ label: 'Faults', value: faults, note: `${FAULTS_PER_KNOCK} for each fence down` }, { label: 'Fences cleared', value: `${results.length - faults / FAULTS_PER_KNOCK} of ${JUMPS}` }, { label: 'Score', value: score }]}
      details={[{ label: 'Pace of the course', value: `${pace.wpm} words a minute` }, { label: 'Words without a slip', value: clean }, { label: 'Wrong keys', value: errors }, { label: 'Time on course', value: `${game.seconds().toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Ride again</button>{complete && faults === 0 && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); game.setup(); }}>Move up to {higher.label.toLowerCase()}</button>}{complete && faults > 12 && easier && <button className="secondary-button" onClick={() => { setLevel(easier.id); game.setup(); }}>Try a {easier.label.toLowerCase()}</button>}<button className="text-button" onClick={game.setup}>Change the pace</button></>}>
      <RoundReview title="Words to ride again" items={knocked.map(row => ({ label: row.word, right: row.cleared, note: row.cleared ? `${row.errors} wrong ${row.errors === 1 ? 'key' : 'keys'}` : 'Fence down' }))}/>
    </SessionReport>;
  }
  const word = run.course[run.index] ?? '', next = run.course[run.index + 1];
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Pace" value={level} options={jumpLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{pace.note}. About {pace.wpm} words a minute.</p></div>
      : <><Hud items={[{ label: 'Fence', value: `${Math.min(JUMPS, run.index + 1)} of ${JUMPS}` }, { label: 'Faults', value: faults }, { label: 'Without a slip', value: clean }]}/><RoundMarks total={JUMPS} results={results.map(row => row.cleared)} label={`${results.length} fences behind you, ${faults} faults`}/></>}
    <div className="game-stage jump-stage" ref={scene} data-stage={run.stage}>
      <div className="jump-ground" aria-hidden="true"/>
      <div className="jump-horse" aria-hidden="true"><Horse gait={level} moving={game.active}/></div>
      {game.phase === 'playing' && <div className="jump-fence" data-down={run.stage === 'knock'} aria-hidden="true"><i/><i/><b/><b/></div>}
      {game.phase === 'ready' ? <GameCover title="Twelve fences. One word each." action="Start the round" onAction={start}>Type the word before you reach the fence, and the horse jumps it. Run out of time and the rail comes down.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <><div className="jump-word">{run.ready ? <span className="quiet">Ready to jump</span> : word && <GameWord word={word} typed={run.typed} active={focused}/>}{next && <small>then {next}</small>}</div>
          <KeyCatcher enabled={game.active} onKey={type} label={`Type ${word}`} onFocusChange={setFocused}/></>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="End the round"/>}
  </section>;
}
