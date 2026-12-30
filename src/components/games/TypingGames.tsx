import { ArrowLeft, Play } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameRoute } from '../../app/routes';
import { useAccount } from '../../hooks/useAccount';
import { dayPlan } from '../../lib/plan';
import { Segmented } from '../ui/Segmented';
import { GameArt } from './GameArt';
import { gameList, gameSkills, type GameInfo, type GameSkill } from './gameList';
import './arcade.css';

const load = <K extends string>(file: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => file().then(module => ({ default: module[name] })));
const screens: Record<Exclude<GameRoute, 'proofreader' | 'vault'>, LazyExoticComponent<ComponentType>> = {
  race: load(() => import('./RacingGame'), 'RacingGame'), kingdom: load(() => import('./JourneyGame'), 'JourneyGame'), reflex: load(() => import('./OrbitArena'), 'OrbitArena'), rhythm: load(() => import('./RhythmTrail'), 'RhythmTrail'),
  garden: load(() => import('./TrainingGames'), 'KeyGarden'), dispatch: load(() => import('./TrainingGames'), 'DispatchDesk'), jump: load(() => import('./ClearRound'), 'ClearRound'), flashback: load(() => import('./Flashback'), 'Flashback'),
  dictation: load(() => import('./Dictation'), 'Dictation'), checkout: load(() => import('./Checkout'), 'Checkout'), shortcuts: load(() => import('./ShortcutSchool'), 'ShortcutSchool'),
  ride: load(() => import('./WildRide'), 'WildRide'),
  comet: load(() => import('./CometWatch'), 'CometWatch'), bullseye: load(() => import('./Bullseye'), 'Bullseye'), tower: load(() => import('./SkyTower'), 'SkyTower'), flight: load(() => import('./RingFlight'), 'RingFlight'), lanterns: load(() => import('./LanternLake'), 'LanternLake'),
};
const SkillChallenge = lazy(() => import('./SkillChallenge').then(module => ({ default: module.SkillChallenge })));

export function TypingGames({ activeGame, onGameSelect, onLibrary }: { activeGame: GameRoute | null; onGameSelect: (id: GameRoute) => void; onLibrary: () => void }) {
  const game = gameList.find(item => item.id === activeGame);
  if (!game) return <Library onGameSelect={onGameSelect}/>;
  const Screen = game.id === 'proofreader' || game.id === 'vault' ? null : screens[game.id];
  return <section className="game-page">
    <header className="game-heading"><button type="button" className="text-button" onClick={onLibrary}><ArrowLeft size={19}/> All games</button><h1>{game.title}</h1></header>
    <Suspense fallback={<p role="status" className="quiet">Setting up…</p>}>{Screen ? <Screen/> : <SkillChallenge key={game.id} kind={game.id === 'vault' ? 'vault' : 'proofreader'}/>}</Suspense>
  </section>;
}

function Library({ onGameSelect }: { onGameSelect: (id: GameRoute) => void }) {
  const { progress } = useAccount(), [skill, setSkill] = useState<GameSkill | 'All'>('All');
  const pick = useMemo(() => dayPlan(progress.sessions, progress.lessons).steps.find(step => step.id === 'game'), [progress.sessions, progress.lessons]);
  const best = useMemo(() => {
    const scores = new Map<string, number>();
    for (const row of progress.sessions) if (row.kind === 'game' && typeof row.data.game === 'string' && row.data.outcome !== 'abandoned') scores.set(row.data.game, Math.max(scores.get(row.data.game) ?? 0, typeof row.data.score === 'number' ? row.data.score : 0));
    return scores;
  }, [progress.sessions]);
  const today = gameList.find(game => game.id === pick?.game), shown = gameList.filter(game => skill === 'All' ? game.id !== today?.id : game.skill === skill);
  const score = (game: GameInfo) => best.get(game.title);
  const shelf = (games: GameInfo[], large = false) => <ul className="game-shelf" data-large={large}>{games.map(game => <li key={game.id}><button type="button" onClick={() => onGameSelect(game.id)}><GameArt id={game.id}/><strong>{game.title}</strong><span>{game.does}</span><small><b>{game.skill}</b>{game.length}{game.solid && !large && <i data-solid="true">3D</i>}{game.easy && <i>Easy start</i>}{score(game) ? <i data-best="true">Best {score(game)!.toLocaleString()}</i> : null}</small></button></li>)}</ul>;
  return <section className="arcade">
    <header className="page-heading"><div><h1>Games</h1><p>Each one trains something you use every day. Most take a minute or two.</p></div></header>
    {today && <button type="button" className="game-pick" onClick={() => onGameSelect(today.id)}><GameArt id={today.id}/><span className="game-pick-copy"><em>{pick?.done ? 'Today’s game, done' : 'Today’s game'}</em><strong>{today.title}</strong><span>{pick?.detail}.</span><span className="quiet">{today.does}</span><span className="primary-button"><Play size={18} fill="currentColor"/> Play</span></span></button>}
    <Segmented label="What to train" value={skill} options={(['All', ...gameSkills] as const).map(value => ({ value, label: value }))} onChange={setSkill}/>
    {skill === 'All' ? <>
      <h2 className="shelf-title">In 3D <small>Whole scenes that move with your typing. Best on a laptop or desktop, and they work on phones too.</small></h2>{shelf(shown.filter(game => game.solid), true)}
      <h2 className="shelf-title">Quick drills <small>Light, fast and good for one skill at a time.</small></h2>{shelf(shown.filter(game => !game.solid))}
    </> : shelf(shown)}
  </section>;
}
