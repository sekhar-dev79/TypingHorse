import type { EngineState } from '../core/TypingEngine';
import { clearedIn } from './mistakes';

// Do not store thousands of generated words the user never reached, or text someone pasted in.
export function typingSessionData(state: EngineState, keepText = true, book: ReadonlySet<string> = new Set()) {
  const words = state.words.slice(0, Math.min(state.words.length, state.currentWordIndex + 1));
  return {
    ...state,
    words: keepText ? words : [],
    // The recording holds the text as well.
    replay: keepText ? state.replay : null,
    missedWords: keepText ? state.missedWords : [],
    slowWords: keepText ? state.slowWords : [],
    clearedWords: clearedIn(words, state.missedWords, book),
    wpmSamples: [...state.wpmSamples],
    timeline: [...state.timeline],
    keyErrors: [...state.keyErrors],
  };
}
