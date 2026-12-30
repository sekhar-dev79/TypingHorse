import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SavedSession } from '../../hooks/useAccount';
import type { DrillFocus } from '../../lib/focus';
import { CLEAN_TO_FIX, mistakeBook } from '../../lib/mistakes';
import { mixUps } from '../../lib/skillInsights';

const SHOWN = 24, ROUND = 16;
const shown = (key: string) => key === ' ' ? 'Space' : key;

/** Every word that went wrong, worst first, until it has been typed cleanly a few times. */
export function MistakeBook({ sessions, onPractise }: { sessions: SavedSession[]; onPractise: (focus: DrillFocus | null) => void }) {
  const book = useMemo(() => mistakeBook(sessions), [sessions]), open = book.filter(entry => !entry.fixed), fixed = book.filter(entry => entry.fixed);
  const mixed = useMemo(() => mixUps(sessions).filter(row => row.expected !== row.typed).slice(0, 8), [sessions]), top = Math.max(1, ...mixed.map(row => row.count));
  const [all, setAll] = useState(false), [picked, setPicked] = useState<string[]>([]);
  const toggle = (word: string) => setPicked(list => list.includes(word) ? list.filter(item => item !== word) : list.length < ROUND ? [...list, word] : list);
  const words = picked.length ? picked : open.slice(0, ROUND).map(entry => entry.word);
  if (!book.length && !mixed.length) return <section className="sheet"><h2>Your mistake book is empty</h2><p>Any word you get wrong in a test or drill is written down here, even if you fix it at once.</p><div className="button-row"><button type="button" className="primary-button" onClick={() => onPractise(null)}>Start a drill</button></div></section>;
  return <div className="mistake-book">
    <section className="sheet" aria-labelledby="book-title">
      <div className="sheet-head"><div><h2 id="book-title">Your mistake book</h2><p className="quiet">{open.length ? `${open.length} ${open.length === 1 ? 'word' : 'words'} to put right, worst first. Type a word cleanly ${CLEAN_TO_FIX} times and it is done. Pick words to practise only those.` : 'Every word you got wrong has been put right. Well done.'}</p></div>
        {open.length > 0 && <button type="button" className="primary-button" onClick={() => onPractise({ keys: [], pairs: [], words })}>Practise {picked.length ? `${picked.length} ${picked.length === 1 ? 'word' : 'words'}` : words.length < open.length ? `the worst ${words.length}` : 'them all'}</button>}</div>
      {open.length > 0 && <ul className="mistake-words">{open.slice(0, all ? 200 : SHOWN).map(entry => <li key={entry.word}><button type="button" aria-pressed={picked.includes(entry.word)} onClick={() => toggle(entry.word)}><strong>{entry.word}</strong><small>wrong {entry.misses === 1 ? 'once' : `${entry.misses} times`}</small><span role="img" aria-label={`${entry.clean} of ${CLEAN_TO_FIX} clean goes`}>{Array.from({ length: CLEAN_TO_FIX }, (_, index) => <i key={index} data-on={index < entry.clean}/>)}</span></button></li>)}</ul>}
      {open.length > SHOWN && <button type="button" className="text-button" onClick={() => setAll(value => !value)}>{all ? 'Show fewer' : `Show all ${Math.min(200, open.length)}`}</button>}
    </section>
    <div className="progress-pair">
      <section className="sheet" aria-labelledby="mix-title"><h2 id="mix-title">Keys you mix up</h2><p className="quiet">{mixed.length ? 'What the text asked for, and what you pressed.' : 'None on record.'}</p>
        {mixed.length > 0 && <ul className="bar-list" data-tone="wrong">{mixed.map(row => <li key={row.expected + row.typed}><span><kbd className="key">{shown(row.expected)}</kbd> typed as <kbd className="key">{shown(row.typed)}</kbd></span><strong>{row.count}×</strong><i style={{ width: `${row.count / top * 100}%` }}/></li>)}</ul>}
        {mixed.some(row => /^[a-z]$/i.test(row.expected)) && <button type="button" className="text-button" onClick={() => onPractise({ keys: [...new Set(mixed.map(row => row.expected.toLowerCase()).filter(key => /^[a-z]$/.test(key)))].slice(0, 5), pairs: [] })}>Practise these keys</button>}
      </section>
      <section className="sheet" aria-labelledby="fixed-title"><h2 id="fixed-title">Put right</h2><p className="quiet">{fixed.length ? `${fixed.length} ${fixed.length === 1 ? 'word' : 'words'} you no longer get wrong.` : 'Words land here once you type them cleanly.'}</p>
        {fixed.length > 0 && <ul className="fixed-words">{fixed.slice(0, 40).map(entry => <li key={entry.word}><Check size={15} aria-hidden="true"/>{entry.word}</li>)}</ul>}
      </section>
    </div>
  </div>;
}
