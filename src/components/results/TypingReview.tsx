import { useState } from 'react';
import type { EngineState } from '../../core/TypingEngine';

export function TypingReview({ state }: { state: EngineState }) {
  const [open, setOpen] = useState(false), [page, setPage] = useState(0);
  const count = Math.min(state.words.length, state.currentWordIndex + 1);
  return <details className="text-review" onToggle={event => setOpen(event.currentTarget.open)}><summary>Review your typing <span>{count} recorded words</span></summary>{open && <>
    <p>Underlined characters are remaining errors. Error counts include mistakes you later corrected.</p>
    <div className="review-words">{state.words.slice(page * 100, Math.min(count, page * 100 + 100)).map((word, index) => <span key={index}>{word.chars.map((char, i) => <span key={i} data-status={char.status} title={char.status === 'incorrect' ? `Expected ${char.char}; typed ${char.typed}` : char.status}>{char.char}</span>)} </span>)}</div>
    {count > 100 && <div className="button-row"><button className="text-button" disabled={!page} onClick={() => setPage(value => value - 1)}>Previous words</button><span>{page + 1} / {Math.ceil(count / 100)}</span><button className="text-button" disabled={(page + 1) * 100 >= count} onClick={() => setPage(value => value + 1)}>Next words</button></div>}
    {state.keyErrors.length > 0 && <div className="error-keys"><span>Keys pressed incorrectly</span>{state.keyErrors.slice(0, 8).map(item => <span key={item.key}><kbd>{item.key === ' ' ? 'Space' : item.key}</kbd> × {item.count}</span>)}</div>}
  </>}</details>;
}
