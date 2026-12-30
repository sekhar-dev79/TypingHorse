import { useCallback, useRef, useState } from 'react';
import { useAccount } from '../../hooks/useAccount';
import type { Gait } from '../../lib/gaits';
import { openMistakes } from '../../lib/mistakes';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameActions, GameCover, KeyCatcher, PauseCover, RoundReview, useGame } from './gameKit';
import { wordBag } from './gameWords';
import { advanceLake, giveUp, lanternLevels, MISSES, newLake, NIGHTS, pressLake, type Lake, type LakeEvent } from './lanternRules';
import { LanternWorld } from './three/lanternWorld';
import type { WorldLook } from './three/stage';
import { Lives, SceneHud, SceneWord, Stage3D, useCall, useGameSound } from './three/Stage3D';

export function LanternLake() {
  const { progress } = useAccount(), [level, setLevel] = useState<Gait>('trot'), info = lanternLevels.find(item => item.id === level)!, game = useGame('Lantern Lake', { level }), sound = useGameSound(), { call, shout, hush } = useCall();
  const world = useRef<LanternWorld | null>(null), lake = useRef<Lake | null>(null), [, repaint] = useState(0), draw = () => repaint(value => value + 1), make = useCallback((look: WorldLook) => new LanternWorld(look), []);
  function start() { lake.current = newLake(info, wordBag(openMistakes(progress.sessions).map(entry => entry.word))); world.current?.reset(); hush(); game.start(); }
  function show(events: LakeEvent[]) {
    for (const event of events) {
      if (event.type === 'light') sound('lantern', 1 + event.index * .12);
      if (event.type === 'dark') shout('Which words were they?');
      if (event.type === 'free') { world.current?.release(event.index); sound('chime', .8 + event.index * .05); }
      if (event.type === 'miss') sound('slip');
      if (event.type === 'night') { if (event.all) { sound('win'); shout('All of them!'); } else shout('Here they are again', true); }
      if (event.type === 'over') game.finish();
    }
  }
  function frame(dt: number) { const run = lake.current, scene = world.current; if (!scene || !run || game.phase !== 'playing') return; const events = advanceLake(run, dt); if (events.length) { show(events); draw(); } scene.view = run; }
  function type(key: string) { const run = lake.current; if (!run || !game.active) return; show(pressLake(run, key)); draw(); }
  const run = lake.current;
  if (game.phase === 'finished' && run) {
    const total = run.nights.reduce((sum, night) => sum + night.words.length, 0), found = run.nights.reduce((sum, night) => sum + night.found.length, 0), longest = Math.max(0, ...run.nights.filter(night => night.found.length === night.words.length).map(night => night.words.length)), complete = run.nights.length === NIGHTS, higher = lanternLevels[lanternLevels.indexOf(info) + 1];
    return <SessionReport title={!complete ? 'Lanterns out early' : found === total ? 'You remembered every one' : longest >= 7 ? 'A memory like a lake' : 'The lake is quiet again'} subtitle={`Lantern Lake · from ${info.label.toLowerCase()}`}
      gameData={{ game: 'Lantern Lake', outcome: complete ? 'completed' : 'stopped', passed: total > 0 && found / total >= .8, level, score: run.score, activeSeconds: game.seconds(), records: run.nights }}
      metrics={[{ label: 'Lanterns set free', value: `${found} of ${total}` }, { label: 'Most at once', value: longest || '–' }, { label: 'Score', value: run.score.toLocaleString() }]}
      details={[{ label: 'Nights', value: `${run.nights.length} of ${NIGHTS}` }, { label: 'Wrong guesses', value: run.wrong.length }, { label: 'Time at the lake', value: `${game.seconds().toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Light them again</button>{complete && found === total && higher && <button className="secondary-button" onClick={() => { setLevel(higher.id); lake.current = null; game.setup(); }}>Start from {higher.label.toLowerCase()}</button>}<button className="text-button" onClick={() => { lake.current = null; game.setup(); }}>Change the start</button></>}>
      <RoundReview title="Night by night" items={run.nights.map(night => ({ label: night.words.join(' '), right: night.found.length === night.words.length, note: night.found.length === night.words.length ? 'All back' : `Missed ${night.words.filter(word => !night.found.includes(word)).join(', ')}` }))}/>
    </SessionReport>;
  }
  const left = run?.lanterns.filter(lantern => !lantern.free).length ?? 0;
  return <section className="game">
    {game.phase === 'ready' && <div className="game-setup"><Segmented label="Lanterns" value={level} options={lanternLevels.map(item => ({ value: item.id, label: item.label, title: item.note }))} onChange={setLevel}/><p>{info.note}. One more every time you remember them all.</p></div>}
    <Stage3D make={make} world={world} running={!game.paused} onFrame={frame}>
      {game.phase === 'ready' ? <GameCover title="Hold on to the light" action="Light the lanterns" onAction={start}>Lanterns light up on the water, each with a word. When they go dark, type the words you remember, in any order. Each right word lets its lantern rise.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/> : run && <>
          <SceneHud items={[{ label: 'Night', value: `${run.night} of ${NIGHTS}` }, { label: 'Score', value: run.score.toLocaleString() }]}><Lives left={MISSES - run.misses} total={MISSES} label="guesses" picture="flame"/></SceneHud>
          {run.stage !== 'recall' && run.lanterns.map((lantern, index) => (run.stage === 'show' ? lantern.shown : !lantern.free) && <SceneWord key={`${run.night}-${index}`} id={`lantern-${index}`} word={lantern.word} typed={0}/>)}
          {run.stage === 'recall' && <div className="scene-line"><p className="scene-answer" data-empty={!run.typed}>{run.typed || 'Type a word you saw'}<i/></p><small>{left} {left === 1 ? 'lantern' : 'lanterns'} left. Space hands in a guess.</small></div>}
          {call && <p className="scene-call" key={call.id} data-tone={call.bad ? 'bad' : 'good'} role="status">{call.text}</p>}
          <KeyCatcher enabled={game.active} onKey={type} label={run.stage === 'show' ? `Remember: ${run.lanterns.filter(lantern => lantern.shown).map(lantern => lantern.word).join(', ')}` : 'Type the words you remember'}/>
        </>}
    </Stage3D>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="Leave the lake">{run?.stage === 'recall' && <button type="button" className="secondary-button" onClick={() => { show(giveUp(run)); draw(); }}>Show me the rest</button>}</GameActions>}
  </section>;
}
