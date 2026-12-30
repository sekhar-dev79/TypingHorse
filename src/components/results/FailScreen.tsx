import { RotateCcw } from 'lucide-react';
import type { EngineState } from '../../core/TypingEngine';
import { Horse } from '../brand/Horse';
import { useRestartKeys } from './useRestartKeys';

export function FailScreen({ state, onRestart, modeLabel }: { state: EngineState; onRestart: () => void; modeLabel: string }) {
  useRestartKeys(onRestart);
  return <section className="result result-stopped" data-session-result>
    <Horse gait="walk" className="result-horse"/>
    <h1>The run stopped here</h1>
    <p>{state.failReason}</p>
    <p className="quiet">{modeLabel}. You were at {state.wpm} WPM with {state.accuracy}% accuracy. You can change this rule under Settings, Challenge.</p>
    <button type="button" className="primary-button button-large" autoFocus onClick={onRestart}><RotateCcw size={20}/> Try again</button>
  </section>;
}
