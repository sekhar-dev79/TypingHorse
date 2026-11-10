import { useSettings } from '../../core/settingsStore';
import { Caret } from '../typing/Caret';
import { memo } from 'react';

export const GameWord = memo(function GameWord({ word, typed, active }: { word: string; typed: string; active: boolean }) {
  const { settings } = useSettings();
  return <span data-typing-area className="game-word" style={{fontFamily: settings.fontFamily === 'mono' ? "'JetBrains Mono', monospace" : 'Inter, sans-serif'}}>
    <span data-typing-content>{[...word].map((char,index) => <span key={index} data-game-char={index} style={{display:'inline-block', color:index < typed.length ? 'var(--th-accent)' : undefined, opacity:index < typed.length ? 1 : .65}}>{char}</span>)}<span data-game-char={word.length} style={{display:'inline-block',width:0}}>{'\u200b'}</span></span>
    <Caret targetSelector={`[data-game-char="${typed.length}"]`} isActive={active} caretStyle={settings.caretStyle} caretSmoothness={settings.caretSmoothness}/>
  </span>;
});
