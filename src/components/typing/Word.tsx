import { memo } from 'react';
import type { WordState } from '../../core/TypingEngine';
import type { IndicateTypos } from '../../core/settings';
import { Char } from './Char';

/** `ahead` marks the words just after the current one: 1 for the next, 2 for the one after it. */
export const Word = memo(function Word({ word, wordIndex, current, ahead = 0, done = false, indicateTypos }: { word: WordState; wordIndex: number; current: boolean; ahead?: number; done?: boolean; indicateTypos?: IndicateTypos }) {
  return <span className="word" data-word-index={wordIndex} data-current={current || undefined} data-ahead={ahead || undefined} data-done={done || undefined}>{word.chars.map((char, index) => <Char key={index} char={char} indicateTypos={indicateTypos}/>)}</span>;
});
