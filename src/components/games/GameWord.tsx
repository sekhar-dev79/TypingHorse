import { memo } from 'react';
import { typingFont, useSettings } from '../../core/settingsStore';
import { Caret } from '../typing/Caret';

export const GameWord = memo(function GameWord({ word, typed, active }: { word: string; typed: string; active: boolean }) {
  const { settings } = useSettings();
  return <span data-typing-area className="game-word" style={{ fontFamily: typingFont(settings.fontFamily) }}>
    <span data-typing-content>{[...word].map((char, index) => <span key={index} className="char" data-game-char={index} data-status={index < typed.length ? 'correct' : 'pending'}>{char}</span>)}<span className="char" data-game-char={word.length} style={{ width: 0 }}>{'\u200b'}</span></span>
    <Caret targetSelector={`[data-game-char="${typed.length}"]`} isActive={active && typed.length < word.length} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness}/>
  </span>;
});
