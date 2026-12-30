import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openMistakes } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { advanceWatch, cometLevels, newWatch, pressWatch, rockWord, SHIELDS, WAVES, type Watch } from './cometRules';
import { GameActions, GameCover, KeyCatcher, PauseCover, RoundReview, useGame } from './gameKit';
import { wordBag, wordRecord } from './gameWords';
import { CometWorld } from './three/cometWorld';
import type { WorldLook } from './three/stage';
import { Lives, SceneHud, SceneWord, Stage3D, useCall, useGameSound } from './three/Stage3D';

export function CometWatch() {
  const { progress } = useAccount(), [level, setLevel] = useState<Gait>('trot'), info = cometLevels.find(item => item.id === level)!, game = useGame('Comet Watch', { level }), sound = useGameSound();
  const world = useRef<CometWorld | null>(null), watch = useRef<Watch | null>(null), [, repaint] = useState(0), { call, shout, hush } = useCall(), draw = () => repaint(value => value + 1);
  const make = useCallback((look: WorldLook) => new CometWorld(look), []);
  function start() { watch.current = newWatch(info, wordBag(openMistakes(progress.sessions).map(entry => entry.word))); world.current?.reset(); hush(); shout('Wave 1'); game.start(); }
  function frame(dt: number) {
    const scene = world.current, run = watch.current; if (!scene || !run || game.phase !== 'playing') return;
    const before = run.rocks.length;
    for (const event of advanceWatch(run, dt)) {
      if (event.type === 'hit') { scene.explode(event.rock, true); sound('shield'); shout(run.shields ? 'Shield hit' : 'Shields down', true); }
      if (event.type === 'wave') { sound('chime', .8); shout(event.wave === WAVES ? 'Last wave' : `Wave ${event.wave}`); }
      if (event.type === 'won') { sound('win'); shout('The planet is safe'); }
      if (event.type === 'won' || event.type === 'lost') setTimeout(game.finish, 1400);
      draw();
    }
    scene.view = run; if (run.rocks.length !== before) draw();
  }
  function type(key: string) {
    const run = watch.current, scene = world.current; if (!run || !scene || !game.active) return; const shot = pressWatch(run, key); if (!shot) return;
    if (shot.result === 'wrong') sound('slip');
    if ('rock' in shot) { scene.fire(shot.rock); sound('laser', .9 + Math.random() * .25); if (shot.result === 'down') { const { rock } = shot; setTimeout(() => { world.current?.explode(rock); sound('boom'); }, 110); } if (shot.mended) { sound('chime', 1.3); shout('Shield mended'); } }
    draw();
  }
  const run = watch.current;
  if (game.phase === 'finished' && run) {
    const missed = run.goes.filter(go => go.errors || !go.done), seconds = game.seconds(), wpm = run.goes.filter(go => go.done).reduce((sum, go) => sum + go.word.length + 1, 0) / 5 / Math.max(.05, seconds / 60), accuracy = run.keys ? (run.keys - run.errors) / run.keys * 100 : 100, higher = cometLevels[cometLevels.indexOf(info) + 1];
    return <SessionReport title={run.won ? run.shields === SHIELDS ? 'Not a scratch on it' : 'The planet is safe' : run.over ? `Held out to wave ${run.wave}` : 'Watch ended'} subtitle={`Comet Watch · ${info.label}`}
      gameData={{ game: 'Comet Watch', outcome: run.over ? 'completed' : 'stopped', passed: run.won, level, score: run.score, activeSeconds: seconds, accuracy, records: run.goes, ...wordRecord(run.goes, new Set(openMistakes(progress.sessions).map(entry => entry.word))) }}
      metrics={[{ label: 'Score', value: run.score.toLocaleString() }, { label: 'Rocks shot down', value: run.downed }, { label: 'Accuracy', value: `${accuracy.toFixed(1)}%` }]}
      details={[{ label: 'Wave', value: `${run.wave} of ${WAVES}` }, { label: 'Shields left', value: run.shields }, { label: 'Speed over the watch', value: `${Math.round(wpm)} words a minute` }, { label: 'Most clean letters in a row', value: run.bestClean }, { label: 'Wrong keys', value: run.errors }]}
      actions={<><button className="primary-button" onClick={start}>Stand watch again</button>{run.won && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); watch.current = null; game.setup(); }}>Move up to {higher.label.toLowerCase()}</button>}<button className="text-button" onClick={() => { watch.current = null; game.setup(); }}>Change the rank</button></>}>
      <RoundReview title="Words that got through or cost you a slip" items={missed.map(go => ({ label: go.word, right: go.done, note: go.done ? `${go.errors} wrong ${go.errors === 1 ? 'key' : 'keys'}` : 'Got through' }))}/>
    </SessionReport>;
  }
  const target = run?.rocks.find(rock => rock.id === run.target);
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Rank" value={level} options={cometLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}. {WAVES} waves, from about {info.wpm} words a minute.</p></div>}
    <Stage3D make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="Rocks are falling" action="Take the controls" onAction={start}>Every rock carries a word. Its first letter takes aim, and each letter after that is a shot. Backspace lets go of a rock, and sixty clean letters in a row mend a shield.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : run && <>
          <SceneHud items={[{ label: 'Wave', value: `${run.wave} of ${WAVES}` }, { label: 'Score', value: run.score.toLocaleString() }]}><Lives left={run.shields} total={SHIELDS} label="shields" picture="shield"/></SceneHud>
          {run.rocks.map(rock => <SceneWord key={rock.id} id={String(rock.id)} word={rockWord(rock)} typed={rock.typed} now={rock === target} tone={rock === target ? undefined : rock.big ? 'bonus' : undefined} note={rock.words.length > 1 ? `${rock.words.length - rock.part} to go` : undefined}/>)}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label={target ? `Type ${rockWord(target)}` : `Pick a rock: ${run.rocks.map(rockWord).join(', ')}`}/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="End the watch"/>}
  </section>;
}
