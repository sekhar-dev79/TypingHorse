import { useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, KeyCatcher, PauseCover, useGame } from './gameKit';
import { rhythmGrade, rhythmTrail } from './skillRounds';

type Hit = { expected: string; typed: string; offset: number | null; grade: string };
const KEYS = 24, PHRASE = 6;
const points = (hit: Hit) => hit.expected !== hit.typed ? 0 : hit.grade === 'perfect' ? 100 : hit.grade === 'steady' ? 60 : 20;

export function RhythmTrail() {
  const [tempo, setTempo] = useState(90), game = useGame('Rhythm Trail', { tempo });
  const [sequence, setSequence] = useState<string[]>([]), [hits, setHits] = useState<Hit[]>([]), [feedback, setFeedback] = useState(''), [beat, setBeat] = useState(0);
  const lastHit = useRef<number | null>(null), hitsRef = useRef<Hit[]>([]);
  const interval = 60000 / tempo, phrase = Math.min(3, Math.floor(hits.length / PHRASE)), timed = hits.filter(hit => hit.offset !== null), correct = hits.filter(hit => hit.expected === hit.typed).length;
  const onBeat = timed.filter(hit => hit.grade !== 'offbeat').length, score = hits.reduce((sum, hit) => sum + points(hit), 0);

  function start() { setSequence(rhythmTrail()); hitsRef.current = []; setHits([]); lastHit.current = null; setFeedback(''); setBeat(value => value + 1); game.start(); }
  // A break ends the rhythm, so the first key afterwards sets a new one.
  useEffect(() => { if (!game.active) lastHit.current = null; else setBeat(value => value + 1); }, [game.active]);
  function type(key: string) {
    if (!game.active || key.length !== 1 || hitsRef.current.length >= sequence.length) return;
    const now = performance.now(), offset = lastHit.current === null ? null : now - lastHit.current - interval, expected = sequence[hitsRef.current.length]!;
    if (offset === null) setBeat(value => value + 1);
    lastHit.current = now;
    const grade = offset === null ? 'anchor' : rhythmGrade(offset, interval), next = [...hitsRef.current, { expected, typed: key.toLowerCase(), offset, grade }];
    hitsRef.current = next; setHits(next);
    setFeedback(key.toLowerCase() !== expected ? `That one was ${expected.toUpperCase()}. Keep the beat.` : grade === 'anchor' ? 'That sets the beat.' : grade === 'perfect' ? 'On the beat' : grade === 'steady' ? 'Close' : offset! < 0 ? 'A little early' : 'A little late');
    if (next.length === sequence.length) game.finish();
  }

  if (game.phase === 'finished') {
    const share = timed.length ? onBeat / timed.length : 0, early = timed.filter(hit => hit.offset! < -interval * .15).length, late = timed.filter(hit => hit.offset! > interval * .15).length;
    return <SessionReport title={share >= .8 ? 'Steady as a metronome' : 'You found the beat, now hold it'} subtitle={`Rhythm Trail · ${tempo} beats a minute`}
      gameData={{ game: 'Rhythm Trail', outcome: hits.length >= sequence.length ? 'completed' : 'stopped', passed: share >= .8, tempo, sequence, hits, elapsed: game.seconds(), activeSeconds: game.seconds(), score }}
      metrics={[{ label: 'On the beat', value: timed.length ? `${Math.round(share * 100)}%` : '–' }, { label: 'Right keys', value: `${correct} of ${hits.length}` }, { label: 'Score', value: score }]}
      details={[{ label: 'Gap to aim for', value: `${Math.round(interval)} ms` }, { label: 'Average miss', value: timed.length ? `${Math.round(timed.reduce((sum, hit) => sum + Math.abs(hit.offset!), 0) / timed.length)} ms` : '–' }, { label: 'Early', value: early }, { label: 'Late', value: late }, { label: 'Time', value: `${game.seconds().toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Play again</button><button className="text-button" onClick={game.setup}>Change the tempo</button></>}>
      {timed.length > 0 && <section className="sheet"><h2>Early or late</h2><p className="quiet">Each key against the beat. {early > late ? 'You tend to rush. Wait for the pulse.' : late > early ? 'You tend to lag. Read one key ahead.' : 'You are evenly spread.'}</p><div className="beat-review" role="img" aria-label={`${onBeat} of ${timed.length} keys on the beat, ${early} early and ${late} late`}>{hits.map((hit, index) => <span key={index} data-miss={hit.expected !== hit.typed}><i style={{ '--off': Math.max(-1, Math.min(1, (hit.offset ?? 0) / (interval * .6))) } as React.CSSProperties} data-grade={hit.grade}/><b>{hit.expected}</b></span>)}</div><p className="beat-axis"><span>↑ late</span><span>↓ early</span></p></section>}
    </SessionReport>;
  }
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Tempo" value={tempo} options={[{ value: 60, label: 'Slow, 60' }, { value: 90, label: 'Steady, 90' }, { value: 120, label: 'Quick, 120' }, { value: 160, label: 'Fast, 160' }]} onChange={setTempo}/><p>Beats a minute. One key on each beat.</p></div>
      : <Hud items={[{ label: 'Keys', value: `${hits.length} of ${KEYS}` }, { label: 'On the beat', value: timed.length ? `${Math.round(onBeat / timed.length * 100)}%` : '–' }, { label: 'Score', value: score }]}/>}
    <div className="game-stage rhythm-stage">
      {game.phase === 'ready' ? <GameCover art={<GameArt id="rhythm"/>} title="Even keys are fast keys" action="Start the beat" onAction={start}>Follow the pulse and press one key on each beat. Your first key starts it.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <><div key={beat} className="pulse" style={{ '--beat': `${interval}ms` } as React.CSSProperties} aria-hidden="true"><i/><i/></div>
          <div className="rhythm-keys">{sequence.slice(phrase * PHRASE, phrase * PHRASE + PHRASE).map((key, index) => { const at = phrase * PHRASE + index, hit = hits[at]; return <kbd key={at} className="key" data-state={hit ? hit.typed !== key ? 'miss' : hit.grade === 'offbeat' ? 'off' : 'hit' : at === hits.length ? 'next' : 'later'}>{key}</kbd>; })}</div>
          <p className="stage-cue" role="status">{feedback || 'Press the first key when you are ready.'}</p>
          <KeyCatcher enabled={game.active} onKey={type} label={`Next key: ${sequence[hits.length] ?? ''}`}/></>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish}/>}
  </section>;
}
