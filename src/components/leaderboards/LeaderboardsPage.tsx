import { ArrowRight, Medal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigation } from '../../app/navigation';
import { gameNames, gameRoutes, type GameRoute } from '../../app/routes';
import { speedIn, unitLabel, useSettings } from '../../core/settingsStore';
import { boardById, boards, type BoardInfo } from '../../data/boards';
import { useAccount } from '../../hooks/useAccount';
import { localDay } from '../../lib/activity';
import { gaitFor } from '../../lib/gaits';
import { BOARD_CHANGED, joinBoard, NoBoards, PAGE_ROWS, readLeaderboard, readLeaders, type Leader, type PageBoard, type PagePeriod, type PageRow } from '../../lib/leaders';
import { askToSignIn } from '../account/AccountPanel';
import { Horse } from '../brand/Horse';
import { ThemedSelect } from '../settings/ThemedSelect';
import { Segmented } from '../ui/Segmented';
import './leaderboards.css';

const periods: { value: PagePeriod; label: string }[] = [{ value: 'day', label: 'Today' }, { value: 'week', label: 'This week' }, { value: 'all', label: 'All time' }];
type Group = 'overview' | 'tests' | 'games' | 'daily' | 'practice';
const groups: { value: Group; label: string }[] = [{ value: 'overview', label: 'All boards' }, { value: 'tests', label: 'Speed tests' }, { value: 'games', label: 'Games' }, { value: 'daily', label: 'Daily ride' }, { value: 'practice', label: 'Most practice' }];
/** The part of the address after the #: a board and a period, so every view can be shared. */
function fromAddress(): { id: string; period: PagePeriod } {
  const [id = '', period] = window.location.hash.slice(1).split('/');
  return { id: boardById(id) ? id : 'overview', period: periods.find(row => row.value === period)?.value ?? 'week' };
}
/** Days on these boards change at the same moment for everyone, except for the daily ride, which follows your own calendar. */
const today = (id: string) => id === 'daily' ? localDay(Date.now()) : new Date().toISOString().slice(0, 10);
const shortDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function timeLeft(id: string, period: PagePeriod) {
  const now = new Date(), local = id === 'daily', weekday = (local ? now.getDay() : now.getUTCDay()) || 7, ahead = period === 'day' ? 1 : 8 - weekday;
  const end = local ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead).getTime() : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + ahead);
  const hours = Math.floor((end - now.getTime()) / 3_600_000), days = Math.floor(hours / 24), count = (value: number, name: string) => `${value} ${name}${value === 1 ? '' : 's'}`;
  return `Starts again in ${days ? count(days, 'day') : hours ? count(hours, 'hour') : 'less than an hour'}.`;
}

function useShown() {
  const { settings } = useSettings();
  return {
    score: (board: BoardInfo, score: number, period: PagePeriod) => board.unit === 'minutes' ? score < 100 ? score.toFixed(1) : Math.round(score).toLocaleString() : board.unit === 'score' ? Math.round(score).toLocaleString() : board.id === 'daily' && period !== 'day' ? speedIn(score, settings.speedUnit) : settings.speedUnit === 'wpm' ? score.toFixed(1) : speedIn(score, settings.speedUnit, true),
    unit: (board: BoardInfo, period: PagePeriod) => board.unit === 'minutes' ? 'Minutes' : board.unit === 'score' || (board.id === 'daily' && period !== 'day') ? 'Points' : unitLabel(settings.speedUnit),
  };
}

export default function LeaderboardsPage() {
  const { user } = useAccount(), [view, setView] = useState(fromAddress), [turn, setTurn] = useState(0);
  const [joined, setJoined] = useState<boolean | null>(null), [missing, setMissing] = useState(false);
  useEffect(() => {
    const follow = () => setView(fromAddress()), refresh = () => setTurn(value => value + 1);
    window.addEventListener('hashchange', follow); window.addEventListener('popstate', follow); window.addEventListener(BOARD_CHANGED, refresh);
    return () => { window.removeEventListener('hashchange', follow); window.removeEventListener('popstate', follow); window.removeEventListener(BOARD_CHANGED, refresh); };
  }, []);
  const show = (id: string, period = view.period) => { window.history.replaceState(window.history.state, '', `${window.location.pathname}#${id}/${period}`); setView({ id, period }); };
  const board = boardById(view.id), isGame = Boolean(board && gameRoutes.includes(board.group as GameRoute));
  const group: Group = !board ? 'overview' : isGame ? 'games' : board.group as Group;
  const levels = board ? boards.filter(row => row.group === board.group) : [];
  const pickGroup = (next: Group) => show(next === 'tests' ? 'test-60' : next === 'games' ? boards.find(row => row.group === 'ride')!.id : next);
  const shared = { period: view.period, turn: `${turn}${user?.id ?? ''}`, onJoined: setJoined, onMissing: () => setMissing(true), onRetry: () => setTurn(value => value + 1) };

  return <section className="leaders">
    <header className="page-heading"><div><h1>Leaderboards</h1><p>Every test and every game has its own. Pick one and see who is ahead.</p></div>{!missing && <Segmented label="Period" value={view.period} options={periods} onChange={period => show(view.id, period)}/>}</header>
    {missing ? <div className="sheet leaders-empty"><Horse gait="walk"/><div><h2>The leaderboards are not open yet</h2><p>Come back soon. Your results are saved as always.</p></div></div> : <>
      <JoinStrip joined={joined}/>
      <div className="leaders-choice"><Segmented label="Leaderboard" value={group} options={groups} onChange={pickGroup}/>
        {isGame && <ThemedSelect label="Game" value={board!.group} onChange={game => show(boards.find(row => row.group === game)!.id)} options={gameRoutes.map(game => ({ value: game, label: gameNames[game] }))}/>}
        {levels.length > 5 ? <ThemedSelect label={isGame ? 'Level' : 'Length'} value={board!.id} onChange={id => show(id)} options={levels.map(row => ({ value: row.id, label: row.label }))}/>
          : levels.length > 1 && <Segmented label="Level" value={board!.id} options={levels.map(row => ({ value: row.id, label: row.label }))} onChange={id => show(id)}/>}
      </div>
      {board ? <OneBoard key={`${view.id}/${view.period}`} board={board} {...shared}/> : <Overview key={view.period} onOpen={id => show(id)} {...shared}/>}
    </>}
  </section>;
}

interface Shared { period: PagePeriod; turn: string; onJoined: (joined: boolean) => void; onMissing: () => void; onRetry: () => void }
/** Asks the database and keeps what was shown before while it does. */
function useAsked<T extends { joined: boolean }>(ask: () => Promise<T>, turn: string, { onJoined, onMissing }: Pick<Shared, 'onJoined' | 'onMissing'>) {
  const [answer, setAnswer] = useState<T | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setFailed(false);
    ask().then(next => { if (active) { setAnswer(next); onJoined(next.joined); } }, error => { if (!active) return; if (error instanceof NoBoards) onMissing(); else setFailed(true); });
    return () => { active = false; };
  }, [turn]);
  return { answer, failed };
}
const Waiting = ({ failed, onRetry }: { failed: boolean; onRetry: () => void }) => <div className="sheet"><p className="quiet" role="status">{failed ? <>This did not load. <button type="button" className="text-button" onClick={onRetry}>Try again</button></> : 'Counting the places\u2026'}</p></div>;

function OneBoard({ board, period, turn, ...rest }: Shared & { board: BoardInfo }) {
  const [from, setFrom] = useState(0), shown = useShown(), nav = useNavigation();
  const { answer, failed } = useAsked<PageBoard>(() => readLeaderboard(board.id, period, today(board.id), from), `${turn}/${from}`, rest);
  const play = () => { if (board.group === 'tests') { const seconds = Number(board.id.slice(5)); nav.open(board.id.startsWith('test-') ? `test/${{ 15: '15-seconds', 30: '30-seconds', 60: '1-minute', 120: '2-minutes', 300: '5-minutes' }[seconds]}` : 'test'); } else if (board.id === 'daily') nav.daily(); else if (board.id === 'practice') nav.go('practice'); else nav.play(board.group); };
  if (!answer || failed) return <Waiting failed={failed} onRetry={rest.onRetry}/>;
  const { rows, mine, riders } = answer, unit = shown.unit(board, period), adds = board.id === 'daily' || board.id === 'practice', accurate = rows.some(row => row.accuracy !== null);
  const note = board.id === 'daily' ? 'The best speed of each day, added up.' : board.id === 'practice' ? 'Minutes typed in tests, drills, lessons and games.' : board.group === 'tests' ? 'Common English words, from 80% accuracy.' : board.group === 'kingdom' ? 'Speed on this road, from 95% accuracy.' : board.group === 'race' ? 'Speed in finished races, whatever the course.' : 'The best score of each rider.';
  const name = board.title + (board.group !== 'tests' && !adds && board.label !== 'All runs' && board.label !== 'All courses' ? `: ${board.label}` : '');
  return <section className="sheet leaders-board" aria-labelledby="leaders-title">
    <div className="board-head"><div><h2 id="leaders-title">{name}</h2><p className="quiet">{board.id === 'daily' && period === 'day' ? 'The best run of each rider on today\u2019s text.' : note} {period !== 'all' && timeLeft(board.id, period)}</p></div><button type="button" className="secondary-button" onClick={play}>{board.group === 'tests' ? 'Take this test' : board.id === 'daily' ? 'Ride today\u2019s text' : board.id === 'practice' ? 'Practise' : 'Play'} <ArrowRight size={18}/></button></div>
    {!riders ? <div className="leaders-empty"><Horse gait="walk"/><p>Nobody is on this board yet. The first place is free.</p></div> : <>
      {from === 0 && <ol className="podium" aria-label="The first three">{rows.slice(0, 3).map(row => <li key={row.name} data-place={row.place} data-me={row.me || undefined}><span className="podium-rosette" aria-hidden="true">{row.place}</span><strong>{row.name}</strong>{board.unit === 'speed' && !(adds && period !== 'day') && <Horse gait={gaitFor(row.score).id}/>}<span className="podium-score"><b>{shown.score(board, row.score, period)}</b> {unit === 'WPM' ? unit : unit.toLowerCase()}</span></li>)}</ol>}
      {mine && <p className="leaders-mine"><Medal size={20} aria-hidden="true"/> You are number {mine.place} of {riders.toLocaleString()}{mine.place > 1 && rows[0] && from === 0 ? `, ${shown.score(board, rows[0].score - mine.score, period)} behind the leader` : ''}.</p>}
      <div className="leaders-table"><table><thead><tr><th scope="col">Place</th><th scope="col">Rider</th><th scope="col">{unit}</th>{accurate && <th scope="col">Accuracy</th>}<th scope="col" className="wide-only">{adds ? 'Days' : 'When'}</th></tr></thead>
        <tbody>{rows.map(row => <Line key={row.name} row={row} score={shown.score(board, row.score, period)} accurate={accurate} adds={adds}/>)}{mine && !rows.some(row => row.me) && <Line row={mine} score={shown.score(board, mine.score, period)} accurate={accurate} adds={adds}/>}</tbody></table></div>
      {riders > PAGE_ROWS && <div className="leaders-pages"><button type="button" className="secondary-button" disabled={!from} onClick={() => setFrom(Math.max(0, from - PAGE_ROWS))}>Higher places</button><span>{from + 1} to {Math.min(riders, from + PAGE_ROWS)} of {riders.toLocaleString()}</span><button type="button" className="secondary-button" disabled={from + PAGE_ROWS >= riders} onClick={() => setFrom(from + PAGE_ROWS)}>Lower places</button>{mine && <button type="button" className="text-button" onClick={() => setFrom(Math.floor((mine.place - 1) / PAGE_ROWS) * PAGE_ROWS)}>Go to my place</button>}</div>}
    </>}
  </section>;
}
const Line = ({ row, score, accurate, adds }: { row: PageRow; score: string; accurate: boolean; adds: boolean }) => <tr data-me={row.me || undefined}><td>{row.place}</td><th scope="row">{row.name}{row.me && <small> you</small>}</th><td><b>{score}</b></td>{accurate && <td>{row.accuracy === null ? '\u2013' : `${row.accuracy}%`}</td>}<td className="wide-only">{adds ? row.days : shortDay(row.day)}</td></tr>;

/** Every board with somebody on it: who leads, and where you stand. */
function Overview({ period, turn, onOpen, ...rest }: Shared & { onOpen: (id: string) => void }) {
  const shown = useShown(), { answer, failed } = useAsked(() => readLeaders(period, today('')), turn, rest);
  if (!answer || failed) return <Waiting failed={failed} onRetry={rest.onRetry}/>;
  const found = new Map(answer.boards.map(row => [row.board, row])), taken = boards.filter(board => found.has(board.id)), free = boards.length - taken.length;
  const sections = [{ title: 'Riding and practice', rows: taken.filter(board => board.group === 'daily' || board.group === 'practice') }, { title: 'Speed tests', rows: taken.filter(board => board.group === 'tests') }, { title: 'Games', rows: taken.filter(board => gameRoutes.includes(board.group as GameRoute)) }].filter(section => section.rows.length);
  return <>{!taken.length && <div className="sheet leaders-empty"><Horse gait="walk"/><p>Nobody is on a board {period === 'day' ? 'today' : period === 'week' ? 'this week' : 'yet'}. Every first place is free.</p></div>}
    {sections.map(section => <section key={section.title} className="leaders-section"><h2>{section.title}</h2><ul className="leaders-cards">{section.rows.map(board => { const leader: Leader = found.get(board.id)!; return <li key={board.id}><button type="button" onClick={() => onOpen(board.id)}>
      <span className="card-name"><strong>{board.title}</strong>{board.title !== board.label && board.group !== 'tests' && !board.label.startsWith('All ') && <small>{board.label}</small>}</span>
      <span className="card-leader"><i aria-hidden="true">1</i><span>{leader.name}</span><b>{shown.score(board, leader.score, period)} <small>{shown.unit(board, period) === 'WPM' ? 'WPM' : shown.unit(board, period).toLowerCase()}</small></b></span>
      <small className="card-place">{leader.mine ? `You are number ${leader.mine} of ${leader.riders}` : `${leader.riders} ${leader.riders === 1 ? 'rider' : 'riders'}`}</small></button></li>; })}</ul></section>)}
    {taken.length > 0 && free > 0 && <p className="quiet leaders-free">On {free} other boards the first place is still free.</p>}
  </>;
}

function JoinStrip({ joined }: { joined: boolean | null }) {
  const { user } = useAccount(), [busy, setBusy] = useState(false), [leaving, setLeaving] = useState(false), [note, setNote] = useState('');
  async function change(join: boolean) {
    setBusy(true); setNote('');
    try { await joinBoard(join); setLeaving(false); } catch { setNote('That did not work. Check your connection and try again.'); } finally { setBusy(false); }
  }
  if (joined === null) return null;
  return <div className="leaders-join" data-joined={Boolean(user && joined)}>
    {!user ? <><p><strong>Want to be on here?</strong> Sign in, then join.</p><button type="button" className="primary-button" onClick={askToSignIn}>Sign in</button></>
      : !joined ? <><p><strong>Join the leaderboards.</strong> Everyone will see your username and your best results, earlier ones too. You can leave whenever you like.</p><button type="button" className="primary-button" disabled={busy} onClick={() => void change(true)}>Join the leaderboards</button></>
      : leaving ? <><p>Leave and remove all your results from every leaderboard? Your own progress stays.</p><button type="button" className="secondary-button" disabled={busy} onClick={() => void change(false)}>Leave</button><button type="button" className="text-button" onClick={() => setLeaving(false)}>Stay</button></>
      : <><p>You are in. Your finished runs count by themselves.</p><button type="button" className="text-button" onClick={() => setLeaving(true)}>Leave the leaderboards</button></>}
    {note && <p role="status">{note}</p>}
  </div>;
}
