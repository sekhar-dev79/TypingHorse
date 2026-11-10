import type { EngineState } from '../core/TypingEngine';

// Do not store thousands of generated words the user never reached.
export function typingSessionData(state: EngineState) {
  return {
    ...state,
    words: state.words.slice(0, Math.min(state.words.length, state.currentWordIndex + 1)),
    wpmSamples: [...state.wpmSamples],
    timeline: [...state.timeline],
    keyErrors: [...state.keyErrors],
  };
}
