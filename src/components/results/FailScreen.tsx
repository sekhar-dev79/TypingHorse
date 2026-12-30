import { RotateCcw } from 'lucide-react';
import type { EngineState } from '../../core/TypingEngine';
import { Horse } from '../brand/Horse';
import { RunReplay } from './RunReplay';
import { useRestartKeys } from './useRestartKeys';

export function FailScreen({ state, onRestart, onRepeat, modeLabel }: { state: EngineState; onRestart: () => void; onRepeat: () => void; modeLabel: string }) {
  useRestartKeys(onRestart);
  return <div className="result" data-session-result><section className="result-stopped">
    <Horse gait="walk" className="result-horse"/>
    <h1>The run stopped here</h1>
    <p>{state.failReason}</p>
    <p className="quiet">{modeLabel}. You were at {state.wpm} WPM with {state.accuracy}% accuracy. You can change this rule under Settings, Rules.</p>
    <button type="button" className="primary-button button-large" autoFocus onClick={onRestart}><RotateCcw size={20}/> Try again</button>
    <button type="button" className="text-button" onClick={onRepeat}>Try the same text</button>
  </section>{state.replay && state.totalTyped > 5 && <RunReplay log={state.replay} heading="Watch what happened"/>}</div>;
}
