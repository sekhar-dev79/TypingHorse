import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openWords } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { advanceFlight, flightLevels, flightScore, flightText, newFlight, pressFlight, ringCount, type Flight } from './flightRules';
import { GameActions, GameCover, KeyCatcher, PauseCover, useGame } from './gameKit';
import { wordRecord } from './gameWords';
import { FlightWorld } from './three/flightWorld';
import type { WorldLook } from './three/stage';
import { SceneHud, SceneTape, Stage3D, useCall, useGameSound } from './three/Stage3D';

/** The words of the text, with how each one went. */
function wordGoes({ text, typed, wrongAt }: Flight) {
  let at = 0;
  return text.split(' ').map(word => { const start = at, end = at + word.length; at = end + 1; return { word: word.replace(/[^\p{L}']/gu, ''), errors: wrongAt.filter(spot => spot >= start && spot < end).length, done: end <= typed }; }).filter(go => go.done && go.word.length > 1);
}
export function RingFlight() {
  const { progress } = useAccount(), [level, setLevel] = useState<Gait>('trot'), info = flightLevels.find(item => item.id === level)!, game = useGame('Ring Flight', { level }), sound = useGameSound(), { call, shout, hush } = useCall();
  const world = useRef<FlightWorld | null>(null), flight = useRef<Flight | null>(null), glide = useRef(0), book = useRef<ReadonlySet<string>>(new Set()), [, repaint] = useState(0), draw = () => repaint(value => value + 1), warned = useRef(false);
  const make = useCallback((look: WorldLook) => new FlightWorld(look), []);
  function start() { book.current = openWords(progress.sessions); flight.current = newFlight(info, flightText(info.letters)); warned.current = false; world.current?.reset(); hush(); game.start(); }
  function frame(dt: number) {
    const scene = world.current, run = flight.current; if (!scene) return;
    if (!run || game.phase !== 'playing') { glide.current += dt * 5; scene.view = { typed: glide.current, length: 1e6, height: .6, pace: 1, slip: false, rings: [], splash: false, landed: false }; return; }
    if (advanceFlight(run, dt) === 'splash') { sound('splash'); shout('Down in the water', true); setTimeout(game.finish, 2600); draw(); }
    if (run.height < .28 && !warned.current && !run.over) { warned.current = true; shout('Type faster to climb', true); } if (run.height > .5) warned.current = false;
    scene.view = { typed: run.typed, length: run.text.length, height: run.height, pace: run.pace, slip: run.slip, rings: run.rings, splash: run.over && !run.landed, landed: run.landed };
    const gauge = document.getElementById('flight-height'); if (gauge) gauge.style.setProperty('--high', String(run.height));
  }
  function type(key: string) {
    const run = flight.current; if (!run || !game.active) return; const result = pressFlight(run, key); if (!result) return;
    if (result === 'wrong') sound('slip');
    if (result === 'ring') { const kind = run.rings[run.rings.length - 1]!, index = run.rings.length - 1; setTimeout(() => { world.current?.ring(index, kind); sound('ring', kind === 'gold' ? 1 + Math.min(6, index) * .06 : .7); }, 260); }
    if (result === 'landed') { sound('win'); shout('Safe at the island'); setTimeout(game.finish, 2600); }
    draw();
  }
  const run = flight.current;
  if (game.phase === 'finished' && run) {
    const wpm = run.typed / 5 / Math.max(.02, run.seconds / 60), accuracy = run.keys ? (run.keys - run.errors) / run.keys * 100 : 100, gold = run.rings.filter(ring => ring === 'gold').length, goes = wordGoes(run), higher = flightLevels[flightLevels.indexOf(info) + 1];
    return <SessionReport title={run.landed ? gold === run.rings.length ? 'Every ring in gold!' : 'Safely across' : run.over ? 'A wet landing' : 'Flight cut short'} subtitle={`Ring Flight · ${info.label}`}
      gameData={{ game: 'Ring Flight', outcome: run.over ? 'completed' : 'stopped', passed: run.landed, level, score: flightScore(run), activeSeconds: run.seconds, wpm, accuracy, records: run.rings, ...wordRecord(goes, book.current) }}
      metrics={[{ label: 'Score', value: flightScore(run).toLocaleString() }, { label: 'Gold rings', value: `${gold} of ${ringCount(run.text)}` }, { label: 'Speed', value: `${Math.round(wpm)} WPM` }]}
      details={[{ label: 'Accuracy', value: `${accuracy.toFixed(1)}%` }, { label: 'Pace needed to stay up', value: `${Math.round(info.wpm * .82)} words a minute` }, { label: 'Lowest point', value: `${Math.round(run.low * 100)}% of the way up` }, { label: 'Wrong keys', value: run.errors }, { label: 'Time in the air', value: `${run.seconds.toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Fly again</button>{run.landed && accuracy >= 94 && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); flight.current = null; game.setup(); }}>Try {higher.label.toLowerCase()}</button>}<button className="text-button" onClick={() => { flight.current = null; game.setup(); }}>Change the route</button></>}/>;
  }
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Route" value={level} options={flightLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}. Around {info.wpm} words a minute keeps you up.</p></div>}
    <Stage3D make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="Keep typing, keep flying" action="Take off" onAction={start}>Your typing is the engine. Keep a steady pace to stay above the waves, and type without a slip to turn the next ring gold. The clock starts with your first key.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : run && <>
          <SceneHud items={[{ label: 'Rings', value: `${run.rings.length} of ${ringCount(run.text)}` }, { label: 'Score', value: flightScore(run).toLocaleString() }]}/>
          <span className="scene-gauge" id="flight-height" role="img" aria-label={`Height: ${Math.round(run.height * 100)} percent`}><i/></span>
          {!run.over && <SceneTape text={run.text} typed={run.typed} slip={run.slip} note={run.keys ? undefined : 'Take a breath. The first key starts the engine.'}/>}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label="Type the text shown"/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="End the flight"/>}
  </section>;
}
