import type { EngineState } from '../core/TypingEngine';

// Do not store thousands of generated words the user never reached, or text someone pasted in.
export function typingSessionData(state: EngineState, keepText = true) {
  return {
    ...state,
    words: !keepText ? [] : state.words.slice(0, Math.min(state.words.length, state.currentWordIndex + 1)),
    wpmSamples: [...state.wpmSamples],
    timeline: [...state.timeline],
    keyErrors: [...state.keyErrors],
  };
}
