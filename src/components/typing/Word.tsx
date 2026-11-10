import { memo } from 'react';
import type { WordState } from '../../core/TypingEngine';
import { Char } from './Char';

interface WordProps {
  word: WordState;
  isActive: boolean;
  activeCharIndex: number;
  wordIndex: number;
  blindMode?: boolean;
  flipColors?: boolean;
  indicateTypos?: 'off' | 'below' | 'replace';
}

function WordComponent({
  word,
  isActive,
  activeCharIndex,
  wordIndex,
  blindMode,
  flipColors,
  indicateTypos,
}: WordProps) {
  return (
    <span
      className="inline-block whitespace-nowrap"
      data-word-index={wordIndex}
    >
      {word.chars.map((char, i) => (
        <Char
          key={`${wordIndex}-${i}`}
          char={char}
          isActive={isActive && i === activeCharIndex}
          blindMode={blindMode}
          flipColors={flipColors}
          indicateTypos={indicateTypos}
        />
      ))}
    </span>
  );
}

export const Word = memo(WordComponent, (prev, next) => {
  if (prev.isActive || next.isActive) return false;
  if (prev.word !== next.word) return false;
  if (prev.blindMode !== next.blindMode) return false;
  if (prev.flipColors !== next.flipColors) return false;
  if (prev.indicateTypos !== next.indicateTypos) return false;
  return true;
});
