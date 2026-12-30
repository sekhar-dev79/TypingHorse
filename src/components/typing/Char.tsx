import { memo } from 'react';
import type { CharState } from '../../core/TypingEngine';
import type { IndicateTypos } from '../../core/settings';

export const Char = memo(function Char({ char, indicateTypos = 'off' }: { char: CharState; indicateTypos?: IndicateTypos }) {
  const wrong = char.status === 'incorrect' && char.typed ? char.typed : null;
  // With both, the letter that was asked for moves below the one that was typed.
  const swapped = wrong && (indicateTypos === 'replace' || indicateTypos === 'both');
  return <span className="char" data-status={char.status}>{swapped ? wrong : char.char}{wrong && indicateTypos === 'below' && <i>{wrong}</i>}{wrong && indicateTypos === 'both' && <i>{char.char}</i>}</span>;
});
