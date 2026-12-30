import type { ReactNode } from 'react';
import { useSettings } from '../../core/settingsStore';
import type { useVocabulary } from '../../hooks/useVocabulary';
import { vocabularyOptions } from '../../hooks/useVocabulary';
import { ThemedSelect } from '../settings/ThemedSelect';

export interface TextChoice<T extends string> { value: T; label: string; sample: ReactNode }

/** Kinds of text, each with a taste of what you would type. */
export function TextChoices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly TextChoice<T>[]; onChange: (value: T) => void }) {
  return <fieldset className="setup-group"><legend>{label}</legend><div className="text-choices">{options.map(option => <button type="button" key={option.value} aria-pressed={option.value === value} onClick={() => onChange(option.value)}><strong>{option.label}</strong><span>{option.sample}</span></button>)}</div></fieldset>;
}

export function SetupGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="setup-group"><p className="setup-label">{label}</p>{children}</div>;
}

export function VocabularyChoice({ vocabulary }: { vocabulary: ReturnType<typeof useVocabulary> }) {
  return <SetupGroup label="Words from">
    <ThemedSelect label="Words from" hideLabel value={vocabulary.level} onChange={vocabulary.setLevel} options={vocabularyOptions}/>
    {!vocabulary.ready && <p className="quiet" role="status">{vocabulary.failed ? <>That list did not load, so you have everyday words for now. <button type="button" className="text-button" onClick={vocabulary.retry}>Try again</button></> : 'Fetching the word list…'}</p>}
  </SetupGroup>;
}

/** A second horse to chase. */
export function PaceChoice() {
  const { settings, updateSettings } = useSettings();
  const value = settings.pace === 'target' ? String(settings.paceTarget) : settings.pace;
  const targets = [...new Set([20, 30, 40, 50, 60, 80, 100, 120, settings.paceTarget])].sort((a, b) => a - b);
  return <SetupGroup label="Pace horse">
    <ThemedSelect label="Pace horse" hideLabel value={value} onChange={next => updateSettings(next === 'off' || next === 'best' ? { pace: next } : { pace: 'target', paceTarget: Number(next) })}
      options={[{ value: 'off', label: 'Ride alone', description: 'No second horse' }, { value: 'best', label: 'My best', description: 'Your record for this exact setup' }, ...targets.map(target => ({ value: String(target), label: `${target} WPM` }))]}/>
  </SetupGroup>;
}
