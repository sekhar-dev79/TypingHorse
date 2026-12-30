import { useState } from 'react';
import type { EngineState } from '../../core/TypingEngine';

export function TypingReview({ state }: { state: EngineState }) {
  const [open, setOpen] = useState(false), [page, setPage] = useState(0);
  const count = Math.min(state.words.length, state.currentWordIndex + 1);
  return <details className="sheet text-review" onToggle={event => setOpen(event.currentTarget.open)}><summary>Read back what you typed</summary>{open && <>
    <p className="quiet">Marked letters were still wrong at the end. Mistakes you fixed count towards accuracy but are not marked.</p>
    <div className="review-words">{state.words.slice(page * 100, Math.min(count, page * 100 + 100)).map((word, index) => <span key={index}>{word.chars.map((char, position) => <span className="char" key={position} data-status={char.status} title={char.status === 'incorrect' ? `Expected ${char.char}, typed ${char.typed}` : char.status === 'extra' ? 'Extra letter' : undefined}>{char.char}</span>)} </span>)}</div>
    {count > 100 && <div className="button-row"><button className="text-button" disabled={!page} onClick={() => setPage(value => value - 1)}>Earlier words</button><span>{page + 1} of {Math.ceil(count / 100)}</span><button className="text-button" disabled={(page + 1) * 100 >= count} onClick={() => setPage(value => value + 1)}>Later words</button></div>}
  </>}</details>;
}
