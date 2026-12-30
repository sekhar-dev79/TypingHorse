import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openMistakes } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameActions, GameCover, KeyCatcher, PauseCover, RoundReview, useGame } from './gameKit';
import { wordBag, wordRecord } from './gameWords';
import type { WorldLook } from './three/stage';
import { SceneHud, SceneLine, Stage3D, useCall, useGameSound } from './three/Stage3D';
import { TowerWorld } from './three/towerWorld';
import { advanceTower, FLOOR, landmarks, newTower, pressTower, towerLevels, type Tower, type TowerEvent } from './towerRules';

export function SkyTower() {
  const { progress } = useAccount(), [level, setLevel] = useState<Gait>('trot'), info = towerLevels.find(item => item.id === level)!, game = useGame('Sky Tower', { level }), sound = useGameSound(), { call, shout, hush } = useCall();
  const world = useRef<TowerWorld | null>(null), tower = useRef<Tower | null>(null), [, repaint] = useState(0), draw = () => repaint(value => value + 1), slip = useRef(false);
  const make = useCallback((look: WorldLook) => { const scene = new TowerWorld(look); scene.onLand = floor => sound('drop', .8 + Math.min(.6, floor * .012)); return scene; }, [sound]);
  function start() { tower.current = newTower(info, wordBag(openMistakes(progress.sessions).map(entry => entry.word))); world.current?.reset(); slip.current = false; hush(); game.start(); }
  function show(events: TowerEvent[]) {
    const run = tower.current!;
    for (const event of events) {
      if (event.type === 'floor') { world.current?.drop(run.floors[run.floors.length - 1]!, event.clean); slip.current = false; if (event.late) { shout('Too slow, it dropped crooked', true); sound('slip'); } else if (event.clean && run.clean > 0 && run.clean % 10 === 0) { shout(`${run.clean} perfect floors`); sound('chime', 1.1); } }
      if (event.type === 'landmark') { shout(`Taller than ${event.name}`); sound('win'); }
      if (event.type === 'fall') { const way = Math.sign(run.lean); setTimeout(() => { world.current?.topple(way); sound('crash'); }, 420); shout('Over it goes!', true); setTimeout(game.finish, 2900); }
    }
  }
  function frame(dt: number) { const run = tower.current, scene = world.current; if (!scene) return; if (!run || game.phase !== 'playing') return; const events = advanceTower(run, dt); if (events.length) { show(events); draw(); } scene.view = { floors: run.floors, share: 1 - run.left / run.total, errors: run.errors, lean: run.lean }; const bar = document.getElementById('crane-time'); if (bar) bar.style.setProperty('--left', String(Math.max(0, run.left / run.total))); }
  function type(key: string) { const run = tower.current; if (!run || !game.active) return; const press = pressTower(run, key); if (!press) return; slip.current = press.result === 'wrong'; if (press.result === 'wrong') sound('slip'); show(press.events); draw(); }
  const run = tower.current;
  if (game.phase === 'finished' && run) {
    const missed = run.goes.filter(go => go.errors || !go.done), floors = run.floors.length, metres = Math.round(floors * FLOOR), beaten = [...landmarks].reverse().find(([height]) => metres >= height), clean = run.goes.length - missed.length, seconds = game.seconds(), higher = towerLevels[towerLevels.indexOf(info) + 1];
    return <SessionReport title={floors ? `${floors} floors high` : 'Nothing built yet'} subtitle={`Sky Tower · ${info.label}`}
      gameData={{ game: 'Sky Tower', outcome: run.over ? 'completed' : 'stopped', passed: floors >= 18, level, score: run.score, activeSeconds: seconds, accuracy: run.keys ? (run.keys - run.wrong) / run.keys * 100 : 100, records: run.goes, ...wordRecord(run.goes, new Set(openMistakes(progress.sessions).map(entry => entry.word))) }}
      metrics={[{ label: 'Height', value: `${metres} m`, note: beaten ? `Taller than ${beaten[1]}` : `${landmarks[0]![0] - metres} m short of ${landmarks[0]![1]}` }, { label: 'Score', value: run.score.toLocaleString() }, { label: 'Perfect floors', value: `${clean} of ${run.goes.length}` }]}
      details={[{ label: 'Perfect floors in a row', value: run.bestClean }, { label: 'Wrong keys', value: run.wrong }, { label: 'Time on the site', value: `${seconds.toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Build another</button>{floors >= 30 && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); tower.current = null; game.setup(); }}>Try {higher.label.toLowerCase()}</button>}<button className="text-button" onClick={() => { tower.current = null; game.setup(); }}>Change the weather</button></>}>
      <RoundReview title="Floors that went on crooked" items={missed.map(go => ({ label: go.word, right: go.done, note: go.done ? `${go.errors} wrong ${go.errors === 1 ? 'key' : 'keys'}` : 'Too slow' }))}/>
    </SessionReport>;
  }
  const lean = Math.abs(run?.lean ?? 0);
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Weather" value={level} options={towerLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}.</p></div>}
    <Stage3D make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="Build it up to the stars" action="Start building" onAction={start}>Each word sets one floor down. Type it clean and the floor lands straight. A wrong key swings the crane and the floor lands off centre. Lean too far and the top comes down.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : run && <>
          <SceneHud items={[{ label: 'Height', value: `${Math.round(run.floors.length * FLOOR)} m` }, { label: 'Score', value: run.score.toLocaleString() }]}><span className="scene-balance" role="img" aria-label={`Balance: ${lean < .25 ? 'steady' : lean < .6 ? 'leaning' : 'about to fall'}`} data-state={lean < .25 ? 'good' : lean < .6 ? 'watch' : 'bad'}><i style={{ left: `${50 + run.lean * 46}%` }}/></span></SceneHud>
          {!run.over && <SceneLine text={run.word} typed={run.typed} slip={slip.current} note={<>then {run.next}</>}><span className="scene-time" id="crane-time" aria-hidden="true"/></SceneLine>}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label={`Type ${run.word}`}/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="Stop building"/>}
  </section>;
}
