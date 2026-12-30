import { memo } from 'react';
import type { CharState } from '../../core/TypingEngine';
import type { IndicateTypos } from '../../core/settingsStore';

export const Char = memo(function Char({ char, indicateTypos = 'off' }: { char: CharState; indicateTypos?: IndicateTypos }) {
  const wrong = char.status === 'incorrect' && char.typed ? char.typed : null;
  return <span className="char" data-status={char.status}>{wrong && indicateTypos === 'replace' ? wrong : char.char}{wrong && indicateTypos === 'below' && <i>{wrong}</i>}</span>;
});
