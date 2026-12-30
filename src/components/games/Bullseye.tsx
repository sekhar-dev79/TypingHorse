import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openWords } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { ARROWS, bowLevels, bowLines, bowTotal, scoreArrow, steadySeconds, type Arrow } from './bowRules';
import { GameActions, GameCover, KeyCatcher, PauseCover, RoundReview, useGame } from './gameKit';
import { lineGoes, wordRecord, type WordGo } from './gameWords';
import { BowWorld } from './three/bowWorld';
import type { WorldLook } from './three/stage';
import { SceneHud, SceneLine, Stage3D, useCall, useGameSound } from './three/Stage3D';

const fresh = (lines: string[]) => ({ lines, typed: 0, errors: 0, seconds: 0, keys: 0, wrong: 0, slip: false, arrows: [] as Arrow[], slips: new Set<number>(), goes: [] as WordGo[] });
const calls: Record<number, string> = { 10: 'Gold!', 9: 'Nine', 8: 'Eight', 7: 'Seven', 6: 'Six', 5: 'Five', 4: 'Four', 3: 'Three', 2: 'Two', 1: 'One', 0: 'Missed' };

export function Bullseye() {
  const { progress } = useAccount(), book = useRef<ReadonlySet<string>>(new Set()), [level, setLevel] = useState<Gait>('trot'), info = bowLevels.find(item => item.id === level)!, game = useGame('Bullseye', { level }), sound = useGameSound(), { call, shout, hush } = useCall();
  const world = useRef<BowWorld | null>(null), round = useRef(fresh([])), [, repaint] = useState(0), draw = () => repaint(value => value + 1);
  const make = useCallback((look: WorldLook) => { const scene = new BowWorld(look, info.metres); scene.onStrike = () => { const last = round.current.arrows[round.current.arrows.length - 1]; if (!last) return; sound(last.rings ? 'strike' : 'gust'); if (last.rings >= 10) sound('chime', last.inner ? 1.25 : 1); shout(last.inner ? 'Dead centre!' : calls[last.rings]!, last.rings < 5); }; return scene; }, [info.metres, sound, shout]);
  function start() { book.current = openWords(progress.sessions); round.current = fresh(bowLines(info.letters)); world.current?.reset(); hush(); game.start(); }
  function frame(dt: number) {
    const run = round.current, scene = world.current; if (!scene) return; if (game.phase !== 'playing') { scene.view = { draw: 0, slips: 0, tired: 0 }; return; }
    const line = run.lines[run.arrows.length]; if (!line) return; if (run.typed) run.seconds += dt;
    const steady = steadySeconds(line, info.wpm); scene.view = { draw: run.typed ? .15 + run.typed / line.length * .85 : 0, slips: run.errors, tired: Math.max(0, run.seconds - steady) / steady };
  }
  function type(key: string) {
    const run = round.current, line = run.lines[run.arrows.length]; if (!game.active || !line || key.length !== 1) return; world.current?.ready(); run.keys++;
    if (key !== line[run.typed]) { run.errors++; run.wrong++; run.slips.add(run.typed); run.slip = true; sound('slip'); draw(); return; }
    run.typed++; run.slip = false; if (run.typed % 3 === 1) sound('draw', run.typed / line.length);
    if (run.typed === line.length) { const arrow = scoreArrow(line, run.errors, run.seconds, info.wpm); run.arrows.push(arrow); run.goes.push(...lineGoes(line, run.slips)); run.slips.clear(); run.typed = 0; run.errors = 0; run.seconds = 0; world.current?.shoot(arrow); sound('loose'); if (run.arrows.length === ARROWS) game.finishSoon(2600); }
    draw();
  }
  const run = round.current, total = bowTotal(run.arrows);
  if (game.phase === 'finished') {
    const complete = run.arrows.length === ARROWS, seconds = run.arrows.reduce((sum, arrow) => sum + arrow.seconds, 0), wpm = run.arrows.reduce((sum, arrow) => sum + arrow.line.length, 0) / 5 / Math.max(.02, seconds / 60), higher = bowLevels[bowLevels.indexOf(info) + 1], inner = run.arrows.filter(arrow => arrow.inner).length;
    return <SessionReport title={!complete ? 'Practice stopped' : total >= 95 ? 'A master archer' : total >= 80 ? 'Fine shooting' : 'Ten arrows shot'} subtitle={`Bullseye · ${info.label}`}
      gameData={{ game: 'Bullseye', outcome: complete ? 'completed' : 'stopped', passed: total >= 80, level, score: total, activeSeconds: seconds, wpm, accuracy: run.keys ? (run.keys - run.wrong) / run.keys * 100 : 100, records: run.arrows, ...wordRecord(run.goes, book.current) }}
      metrics={[{ label: 'Score', value: `${total} of ${ARROWS * 10}` }, { label: 'Golds', value: run.arrows.filter(arrow => arrow.rings === 10).length, note: `${inner} dead centre` }, { label: 'Speed', value: `${Math.round(wpm)} WPM` }]}
      details={[{ label: 'Distance', value: info.label }, { label: 'Lines without a slip', value: run.arrows.filter(arrow => !arrow.errors).length }, { label: 'Wrong keys', value: run.wrong }, { label: 'Time with the bow drawn', value: `${seconds.toFixed(1)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Shoot again</button>{total >= 90 && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); game.setup(); }}>Step back to {higher.label}</button>}<button className="text-button" onClick={game.setup}>Change the distance</button></>}>
      <RoundReview title="Your arrows" items={run.arrows.map(arrow => ({ label: arrow.line, right: arrow.rings >= 8, note: `${arrow.rings} ${arrow.rings === 1 ? 'ring' : 'rings'}${arrow.errors ? `, ${arrow.errors} wrong ${arrow.errors === 1 ? 'key' : 'keys'}` : arrow.rings < 10 ? ', a tired arm' : ''}` }))}/>
    </SessionReport>;
  }
  const line = run.lines[run.arrows.length], last = run.arrows[run.arrows.length - 1], late = line ? run.seconds > steadySeconds(line, info.wpm) : false;
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Distance" value={level} options={bowLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}.</p></div>}
    <Stage3D key={level} make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="A steady hand hits gold" action="Pick up the bow" onAction={start}>Typing a line draws the bow, and its last letter lets the arrow fly. Every wrong key makes your aim tremble. Take too long and your arm gets tired.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : <>
          <SceneHud items={[{ label: 'Arrow', value: `${Math.min(ARROWS, run.arrows.length + 1)} of ${ARROWS}` }, { label: 'Score', value: total }, ...(last ? [{ label: 'Last', value: last.rings }] : [])]}/>
          {line && <SceneLine text={line} typed={run.typed} slip={run.slip} note={run.errors ? `${run.errors} ${run.errors === 1 ? 'slip' : 'slips'}: your aim is trembling` : late ? 'Your arm is getting tired' : run.typed ? 'Steady' : 'Read it, then type'}/>}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label={line ? `Type: ${line}` : 'Done'}/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="Stop shooting"/>}
  </section>;
}
