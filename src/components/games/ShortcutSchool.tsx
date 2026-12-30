import { useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, PauseCover, RoundReview, useGame } from './gameKit';
import { matchesShortcut, nextShortcut, SCHOOL_ROUNDS, shortcutKeys, shortcutLesson, shortcuts, type Platform, type Shortcut } from './shortcutRules';

const thisPlatform = (): Platform => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent) ? 'mac' : 'windows';
export function KeyCombo({ keys }: { keys: string[] }) { return <span className="key-combo">{keys.map((key, index) => <span key={key}>{index > 0 && <i>+</i>}<kbd className="key">{key}</kbd></span>)}</span>; }
interface Asked { id: string; first: boolean; seconds: number }
const byId = (id: string) => shortcuts.find(shortcut => shortcut.id === id)!;

export function ShortcutSchool() {
  const [platform, setPlatform] = useState<Platform>(thisPlatform), game = useGame('Shortcut School', { platform });
  const [queue, setQueue] = useState<string[]>([]), [asked, setAsked] = useState<Asked[]>([]), [shown, setShown] = useState(false), [pressed, setPressed] = useState<string[] | null>(null), [praise, setPraise] = useState('');
  const since = useRef(0), latest = useRef<(event: KeyboardEvent) => void>(() => {});
  const current: Shortcut | undefined = queue[0] ? byId(queue[0]) : undefined;
  const learned = new Set(asked.filter(row => row.first).map(row => row.id)).size, first = shortcuts.filter(shortcut => asked.find(row => row.id === shortcut.id)?.first);
  const score = asked.reduce((sum, row, index) => sum + (row.first ? asked.slice(0, index).some(before => before.id === row.id) ? 50 : 100 + Math.max(0, Math.round((5 - row.seconds) * 10)) : 0), 0);

  function start() { setQueue(shortcutLesson()); setAsked([]); setShown(false); setPressed(null); setPraise(''); since.current = 0; game.start(); }
  latest.current = event => {
    if (!current || document.querySelector('[role="dialog"]') || event.repeat) return;
    if (['Control', 'Meta', 'Shift', 'Alt'].includes(event.key) || !(event.ctrlKey || event.metaKey)) return;
    // Nothing should really be saved, printed or closed while you practise.
    event.preventDefault(); event.stopPropagation();
    if (!matchesShortcut(event, current, platform)) {
      setPressed([event.metaKey ? '⌘' : 'Ctrl', ...(event.shiftKey ? ['Shift'] : []), event.key.length === 1 ? event.key.toUpperCase() : event.key]); setShown(true); setPraise(''); return;
    }
    const seconds = game.seconds() - since.current; since.current = game.seconds();
    const rows = [...asked, { id: current.id, first: !shown, seconds }], rest = nextShortcut(queue, !shown);
    setAsked(rows); setQueue(rest); setPraise(shown ? 'That is the one. It will come back soon.' : seconds < 2 ? 'Quick!' : 'Right.'); setShown(false); setPressed(null);
    if (!rest.length) game.finish();
  };
  useEffect(() => {
    if (!game.active) return;
    const listen = (event: KeyboardEvent) => latest.current(event);
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, [game.active]);

  if (game.phase === 'finished') {
    const complete = !queue.length, ids = [...new Set(asked.map(row => row.id))];
    return <SessionReport title={complete && first.length === SCHOOL_ROUNDS ? 'Top of the class' : complete ? 'Lesson learned' : 'Lesson stopped'} subtitle={`Shortcut School · ${platform === 'mac' ? 'Mac' : 'Windows'}`}
      gameData={{ game: 'Shortcut School', outcome: complete ? 'completed' : 'stopped', platform, score, activeSeconds: game.seconds(), records: asked }}
      metrics={[{ label: 'Known already', value: `${first.length} of ${SCHOOL_ROUNDS}`, note: 'right without a hint' }, { label: 'Average time', value: asked.length ? `${(asked.reduce((sum, row) => sum + row.seconds, 0) / asked.length).toFixed(1)} s` : '–' }, { label: 'Score', value: score }]}
      details={[{ label: 'Questions asked', value: asked.length }, { label: 'Learned by the end', value: learned }, { label: 'Time', value: `${game.seconds().toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Next lesson</button><button className="text-button" onClick={game.setup}>Mac or Windows</button></>}>
      <RoundReview title="Use these today" items={ids.map(id => ({ label: shortcutKeys(byId(id), platform).join(' + '), right: first.some(shortcut => shortcut.id === id), note: byId(id).task }))}/>
    </SessionReport>;
  }
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Your keyboard" value={platform} options={[{ value: 'windows', label: 'Windows, Linux or Chromebook' }, { value: 'mac', label: 'Mac' }]} onChange={setPlatform}/></div>
      : <Hud items={[{ label: 'Left to learn', value: new Set(queue).size }, { label: 'Right first time', value: asked.filter(row => row.first).length }, { label: 'Score', value: score }]}/>}
    <div className="game-stage school-stage">
      {game.phase === 'ready' ? <><GameCover art={<GameArt id="shortcuts"/>} title="Keep your hands off the mouse" action="Start the lesson" onAction={start}>Press the shortcut for each job. Miss one and you see the keys, then it comes back until you know it.</GameCover><p className="needs-keyboard">You need a real keyboard for this game.</p></>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : current && <div role="status" key={asked.length}><p className="stage-cue">{praise || current.group}</p><h2 className="school-task">{current.task}</h2>{shown ? <><p>{pressed ? <>You pressed <KeyCombo keys={pressed}/>. The shortcut is</> : 'The shortcut is'}</p><KeyCombo keys={shortcutKeys(current, platform)}/><p className="quiet">Press it to go on.</p></> : <button className="secondary-button" onClick={event => { event.currentTarget.blur(); setShown(true); }}>Show me</button>}</div>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="End the lesson"/>}
  </section>;
}
