import { useEffect } from 'react';
import type { EngineState } from '../../core/TypingEngine';

/** Says each word as it comes up, in the browser's own voice. */
export function useSpokenWords(state: EngineState, enabled: boolean, language: string, volume: number) {
  const { currentWordIndex: index, revision, isFinished } = state, word = state.words[index]?.chars.filter(char => char.status !== 'extra').map(char => char.char).join('');
  useEffect(() => {
    if (!enabled || isFinished || !word || !('speechSynthesis' in window)) return;
    const speech = new SpeechSynthesisUtterance(word);
    speech.lang = language; speech.volume = Math.max(.3, volume); speech.rate = 1.05;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
  }, [enabled, index, revision, isFinished, word, language, volume]);
  useEffect(() => { if (enabled) return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }; }, [enabled]);
}
