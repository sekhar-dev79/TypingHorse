import { useEffect, useRef, useState } from 'react';
import { SessionReport } from '../results/SessionReport';
import { CaretInput } from '../typing/CaretInput';
import { Segmented } from '../ui/Segmented';
import { checkoutItem, checkoutLevels, checkoutScore, CHECKOUT_SECONDS, type CheckoutItem, type CheckoutLevel } from './checkoutRules';
import { GameArt } from './GameArt';
import { GameActions, GameCover, Hud, onEnter, PauseCover, useGame } from './gameKit';

interface Sale extends CheckoutItem { seconds: number; errors: number }
const digitsIn = (entry: string) => entry.replace(/\D/g, '').length;

export function Checkout() {
  const [level, setLevel] = useState<CheckoutLevel>('prices'), setup = checkoutLevels.find(item => item.id === level)!, game = useGame('Checkout', { level });
  const [item, setItem] = useState<CheckoutItem>({ name: '', entry: '' }), [value, setValue] = useState(''), [sales, setSales] = useState<Sale[]>([]);
  const [errors, setErrors] = useState(0), [feedback, setFeedback] = useState(''), [left, setLeft] = useState(CHECKOUT_SECONDS);
  const since = useRef(0), slips = useRef(0), field = useRef<HTMLInputElement>(null);
  const digits = sales.reduce((sum, sale) => sum + digitsIn(sale.entry), 0), score = checkoutScore(digits, errors);

  function start() { setItem(checkoutItem(level)); setValue(''); setSales([]); setErrors(0); setFeedback(''); setLeft(CHECKOUT_SECONDS); since.current = 0; slips.current = 0; game.start(); }
  useEffect(() => {
    if (!game.active) return;
    field.current?.focus({ preventScroll: true });
    const timer = setInterval(() => { const rest = CHECKOUT_SECONDS - game.seconds(); setLeft(Math.max(0, rest)); if (rest <= 0) game.finish(); }, 100);
    return () => clearInterval(timer);
  }, [game.active]);
  function enter() {
    // A comma is the decimal point on many keypads.
    const typed = value.trim().replace(',', '.');
    if (!game.active || !typed) return;
    if (typed !== item.entry) { slips.current++; setErrors(count => count + 1); setFeedback(`That was ${typed}. Look again.`); field.current?.select(); return; }
    const now = game.seconds();
    setSales(rows => [{ ...item, seconds: now - since.current, errors: slips.current }, ...rows]); since.current = now; slips.current = 0;
    setItem(checkoutItem(level, item.name)); setValue(''); setFeedback('');
  }

  if (game.phase === 'finished') {
    const seconds = game.seconds(), complete = seconds >= CHECKOUT_SECONDS - .2, rate = Math.round(digits / Math.max(1, seconds) * 60), slow = [...sales].sort((a, b) => b.seconds / digitsIn(b.entry) - a.seconds / digitsIn(a.entry)).slice(0, 5);
    return <SessionReport title={sales.length ? `${sales.length} ${sales.length === 1 ? 'item' : 'items'} through the till` : 'The till is closed'} subtitle={`Checkout · ${setup.label}`}
      gameData={{ game: 'Checkout', outcome: complete ? 'completed' : 'stopped', level, score, digits, errors, activeSeconds: seconds, records: sales }}
      metrics={[{ label: 'Digits a minute', value: rate }, { label: 'Wrong entries', value: errors, note: '25 points off each' }, { label: 'Score', value: score }]}
      details={[{ label: 'Items', value: sales.length }, { label: 'Without a mistake', value: sales.filter(sale => !sale.errors).length }, { label: 'Digits', value: digits }, { label: 'Time', value: `${Math.min(CHECKOUT_SECONDS, seconds).toFixed(0)} s` }]}
      actions={<><button className="primary-button" onClick={start}>Open the till again</button><button className="text-button" onClick={game.setup}>Change the numbers</button></>}>
      {slow.length > 2 && <section className="sheet"><h2>Numbers that slowed you down</h2><ul className="round-review">{slow.map((sale, index) => <li key={index} data-right={!sale.errors}><code>{sale.entry}</code><small>{sale.seconds.toFixed(1)} s</small></li>)}</ul></section>}
    </SessionReport>;
  }
  return <section className="game">
    {game.phase === 'ready' ? <div className="game-setup"><Segmented label="Numbers" value={level} options={checkoutLevels.map(option => ({ value: option.id, label: option.label, title: option.note }))} onChange={setLevel}/><p>{setup.note}. One minute.</p></div>
      : <Hud items={[{ label: 'Time left', value: `${Math.ceil(left)} s` }, { label: 'Items', value: sales.length }, { label: 'Score', value: score }]}/>}
    <div className="game-stage till-stage">
      {game.phase === 'ready' ? <GameCover art={<GameArt id="checkout"/>} title="Numbers without looking down" action="Open the till" onAction={start}>Type each number and press Enter. Use the number row or the keypad, with your eyes on the screen.</GameCover>
        : game.paused ? <PauseCover onResume={game.resume}/>
        : <><form className="till" onSubmit={event => event.preventDefault()}><p className="stage-cue">{item.name}</p><strong className="till-amount">{item.entry}</strong><CaretInput ref={field} aria-label={`${item.name}, type ${item.entry}`} inputMode={level === 'prices' ? 'decimal' : 'numeric'} enterKeyHint="next" onKeyDown={onEnter(enter)} value={value} onChange={event => setValue(event.target.value.replace(/[^\d.,]/g, ''))} autoComplete="off" maxLength={12}/><p role="status" className={feedback ? 'form-error' : 'quiet'}>{feedback || 'Enter puts it on the receipt.'}</p></form>
          <div className="receipt" aria-hidden="true"><b>Receipt</b>{sales.length ? sales.slice(0, 6).map((sale, index) => <span key={sales.length - index}>{sale.name}<i>{sale.entry}</i></span>) : <span>Nothing yet</span>}</div></>}
    </div>
    {game.phase === 'playing' && <GameActions paused={game.paused} onPause={game.togglePause} onEnd={game.finish} end="Close the till"/>}
  </section>;
}
