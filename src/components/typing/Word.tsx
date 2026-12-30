import { memo } from 'react';
import type { WordState } from '../../core/TypingEngine';
import type { IndicateTypos } from '../../core/settingsStore';
import { Char } from './Char';

export const Word = memo(function Word({ word, wordIndex, current, indicateTypos }: { word: WordState; wordIndex: number; current: boolean; indicateTypos?: IndicateTypos }) {
  return <span className="word" data-word-index={wordIndex} data-current={current || undefined}>{word.chars.map((char, index) => <Char key={index} char={char} indicateTypos={indicateTypos}/>)}</span>;
});
