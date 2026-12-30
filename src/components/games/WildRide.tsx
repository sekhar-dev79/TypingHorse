import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openMistakes } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameActions, GameCover, KeyCatcher, PauseCover, RoundReview, useGame } from './gameKit';
import { wordBag, wordRecord } from './gameWords';
import { advanceRide, currentHurdle, newRide, pressRide, rideLevels, rideSide, SHOES, type Ride } from './rideRules';
import { RideWorld } from './three/rideWorld';
import type { WorldLook } from './three/stage';
import { Lives, SceneHud, SceneWord, Stage3D, useCall, useGameSound } from './three/Stage3D';

export function WildRide() {
  const { progress } = useAccount(), [level, setLevel] = useState<Gait>('trot'), info = rideLevels.find(item => item.id === level)!, game = useGame('Wild Ride', { level }), sound = useGameSound();
  const world = useRef<RideWorld | null>(null), ride = useRef<Ride | null>(null), wander = useRef(0), [, repaint] = useState(0), { call, shout, hush } = useCall();
  const draw = () => repaint(value => value + 1);
  const make = useCallback((look: WorldLook) => { const scene = new RideWorld(look); scene.sound = (name, pitch, volume) => { if (ride.current) sound(name, pitch, volume); }; scene.view = { ...scene.view, at: wander.current }; return scene; }, [sound]);

  function start() { ride.current = newRide(info, wordBag(openMistakes(progress.sessions).map(entry => entry.word))); world.current?.reset(); hush(); game.start(); }
  function finish() { game.finish(); }
  function frame(dt: number) {
    const scene = world.current, run = ride.current; if (!scene) return;
    if (!run || game.phase !== 'playing') { wander.current += dt * 6.2; scene.view = { at: wander.current, speed: 6.2, side: 0, hurdles: [], stumble: 0 }; return; }
    const metres = Math.floor(run.at / 10), before = run.at;
    for (const event of advanceRide(run, dt)) {
      if (event.type === 'jump') { sound('leap'); if (event.hurdle.choices[event.hurdle.picked!]!.bonus) shout('Golden shoe!'); }
      if (event.type === 'crash') { scene.crash(event.hurdle); shout(run.shoes ? 'Fence down' : 'Out of shoes', true); }
      if (event.type === 'bell') { sound('bell'); shout(`${event.metres.toLocaleString()} metres`); }
      if (event.type === 'over') setTimeout(finish, 900);
      draw();
    }
    scene.view = { at: run.at, speed: (run.at - before) / Math.max(.001, dt), side: rideSide(run), hurdles: run.hurdles, stumble: run.stumble };
    if (Math.floor(run.at / 10) !== metres) draw();
  }
  function type(key: string) { const run = ride.current; if (!run || !game.active) return; const result = pressRide(run, key); if (result === 'wrong') sound('slip'); if (result === 'word' && run.streak > 0 && run.streak % 10 === 0) shout(`${run.streak} clean in a row`); if (result) draw(); }

  const run = ride.current;
  if (game.phase === 'finished' && run) {
    const missed = run.goes.filter(go => go.errors || !go.done), seconds = game.seconds(), wpm = run.goes.filter(go => go.done).reduce((sum, go) => sum + go.word.length + 1, 0) / 5 / Math.max(.05, seconds / 60), higher = rideLevels[rideLevels.indexOf(info) + 1];
    return <SessionReport title={run.at >= 1000 ? 'What a ride!' : run.cleared ? 'Back in the stable' : 'Thrown at the first fence'} subtitle={`Wild Ride · ${info.label}`}
      gameData={{ game: 'Wild Ride', outcome: run.over ? 'completed' : 'stopped', passed: run.cleared >= 12, level, score: run.score, activeSeconds: seconds, records: run.goes, ...wordRecord(run.goes, new Set(openMistakes(progress.sessions).map(entry => entry.word))) }}
      metrics={[{ label: 'Score', value: run.score.toLocaleString() }, { label: 'Distance', value: `${Math.round(run.at).toLocaleString()} m` }, { label: 'Fences cleared', value: run.cleared }]}
      details={[{ label: 'Speed over the ride', value: `${Math.round(wpm)} words a minute` }, { label: 'Golden shoes', value: run.golden }, { label: 'Longest clean row', value: run.bestStreak }, { label: 'Wrong keys', value: run.errors }, { label: 'Time in the saddle', value: `${seconds.toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Ride again</button>{run.cleared >= 25 && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); ride.current = null; game.setup(); }}>Try {higher.label}</button>}<button className="text-button" onClick={() => { ride.current = null; game.setup(); }}>Change the trail</button></>}>
      <RoundReview title="Words that caught you out" items={missed.map(go => ({ label: go.word, right: go.done, note: go.done ? `${go.errors} wrong ${go.errors === 1 ? 'key' : 'keys'}` : 'Fence down' }))}/>
    </SessionReport>;
  }
  const now = run && game.phase === 'playing' ? currentHurdle(run) : undefined, visible = run && game.phase === 'playing' ? run.hurdles.filter(hurdle => hurdle.at > run.at - 1 && (hurdle.state === 'ahead' || hurdle.state === 'ready')).slice(0, 3) : [];
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Trail" value={level} options={rideLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}. It starts at about {info.wpm} words a minute and slowly picks up.</p></div>}
    <Stage3D make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="How far can you ride?" action="Into the saddle" onAction={start}>Type the word over the fence and your horse jumps it. Where the trail splits, the longer word wins a golden shoe. Three fences down and the ride is over.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : run && <>
          <SceneHud items={[{ label: 'Distance', value: `${Math.floor(run.at / 10) * 10} m` }, { label: 'Score', value: run.score.toLocaleString() }]}><Lives left={run.shoes} total={SHOES} label="horseshoes"/></SceneHud>
          {visible.map(hurdle => hurdle.choices.map((choice, way) => <SceneWord key={`${hurdle.id}-${way}`} id={`${hurdle.id}-${way}`} word={choice.word} typed={hurdle.state === 'ready' ? choice.word.length : hurdle.picked === way ? hurdle.typed : 0} now={hurdle === now && (hurdle.picked === null || hurdle.picked === way)} tone={choice.bonus ? 'bonus' : hurdle === now ? undefined : 'quiet'}/>))}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label={now ? `Type ${now.choices.map(choice => choice.word).join(' or ')}` : 'Type the next word'}/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={finish} end="End the ride"/>}
  </section>;
}
