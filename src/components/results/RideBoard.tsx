import { useEffect, useState } from 'react';
import { AppLink } from '../../app/AppLink';
import { speedIn, unitLabel, useSettings } from '../../core/settingsStore';
import { useAccount } from '../../hooks/useAccount';
import { BOARD_CHANGED, enterRide, joinBoard, NoBoards, readBoard, type Board, type BoardPeriod, type RideRun } from '../../lib/leaders';
import { askToSignIn } from '../account/AccountPanel';
import { Segmented } from '../ui/Segmented';
import './board.css';

/** Who rode today's text fastest, and who rode best this week. With a run, that run is entered once its rider has joined. */
export function RideBoard({ day, run }: { day: string; run?: RideRun }) {
  const { user } = useAccount(), { settings } = useSettings(), uid = user?.id;
  const [period, setPeriod] = useState<BoardPeriod>('day'), [board, setBoard] = useState<Board | null>(null);
  const [trouble, setTrouble] = useState<'none' | 'missing' | 'offline'>('none'), [note, setNote] = useState('');
  const [busy, setBusy] = useState(false), [leaving, setLeaving] = useState(false), [turn, setTurn] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        let next = await readBoard(period, day);
        if (uid && next.joined && run) {
          const why = await enterRide(run);
          if (active) setNote(why ?? '');
          if (!why) next = await readBoard(period, day);
        }
        if (active) { setBoard(next); setTrouble('none'); }
      } catch (error) { if (active) setTrouble(error instanceof NoBoards ? 'missing' : 'offline'); }
    })();
    return () => { active = false; };
  }, [period, day, uid, turn, run?.id]);

  useEffect(() => {
    const refresh = () => setTurn(value => value + 1);
    window.addEventListener(BOARD_CHANGED, refresh);
    return () => window.removeEventListener(BOARD_CHANGED, refresh);
  }, []);

  async function change(join: boolean) {
    setBusy(true); setNote('');
    try { await joinBoard(join); setLeaving(false); }
    catch { setNote('That did not work. Check your connection and try again.'); }
    finally { setBusy(false); }
  }

  if (trouble === 'missing') return null;
  const unit = unitLabel(settings.speedUnit), week = period === 'week', shown = (score: number) => week ? speedIn(score, settings.speedUnit) : settings.speedUnit === 'wpm' ? score.toFixed(1) : speedIn(score, settings.speedUnit, true);
  const { mine } = board ?? { mine: null }, below = mine && !board!.rows.some(row => row.me) ? [mine] : [];
  return <section className="sheet ride-board" aria-labelledby="board-title">
    <div className="board-head"><div><h2 id="board-title">Leaderboard</h2><p className="quiet">{week ? `Your best ${unit} of each day, added up. Monday to Sunday.` : 'The best run of each rider on today\u2019s text.'}</p></div>
      <Segmented label="Leaderboard for" value={period} onChange={next => { setPeriod(next); setBoard(null); }} options={[{ value: 'day', label: 'Today' }, { value: 'week', label: 'This week' }]}/></div>
    {board && trouble !== 'offline' && <div className="board-foot">
      {!user ? <><p>Sign in to put your rides on the board.</p><button type="button" className="secondary-button" onClick={askToSignIn}>Sign in</button></>
        : !board.joined ? <><p>Join, and everyone can see your username and your best results on every leaderboard, earlier ones too. You can leave whenever you like.</p><button type="button" className="primary-button" disabled={busy} onClick={() => void change(true)}>Join the leaderboards</button></>
        : leaving ? <><p>Leave and remove all your results from every leaderboard? Your own progress stays.</p><button type="button" className="secondary-button" disabled={busy} onClick={() => void change(false)}>Leave</button><button type="button" className="text-button" onClick={() => setLeaving(false)}>Stay</button></>
        : <><p>{mine ? `You are number ${mine.place} of ${board.riders} ${week ? 'this week' : 'today'}.` : 'You have joined. Finish the daily ride to get a place.'}</p><button type="button" className="text-button" onClick={() => setLeaving(true)}>Leave the leaderboards</button></>}
    </div>}
    <p><AppLink className="text-button" to="leaderboards">All leaderboards</AppLink></p>
    <p className="board-note" role="status">{note}</p>
    {trouble === 'offline' ? <p className="quiet" role="status">The leaderboard could not load. <button type="button" className="text-button" onClick={() => { setTrouble('none'); setTurn(value => value + 1); }}>Try again</button></p>
      : !board ? <p className="quiet" role="status">Opening the leaderboard\u2026</p>
      : board.rows.length === 0 ? <p>Nobody has finished yet. The first place is free.</p>
      : <table><thead><tr><th scope="col">Place</th><th scope="col">Rider</th><th scope="col">{week ? 'Points' : unit}</th><th scope="col">{week ? 'Days' : 'Accuracy'}</th></tr></thead>
        <tbody>{[...board.rows, ...below].map(row => <tr key={row.name} data-me={row.me || undefined} data-place={row.place}><td><b>{row.place}</b></td><th scope="row">{row.name}{row.me && <small> you</small>}</th><td>{shown(row.score)}</td><td>{week ? row.days : `${row.accuracy}%`}</td></tr>)}</tbody></table>}
  </section>;
}
