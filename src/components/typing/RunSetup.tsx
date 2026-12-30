import { Sparkles } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { speedIn, unitLabel, useSettings, type Pace } from '../../core/settingsStore';
import { twistKinds, twists as allTwists, type Twist } from '../../data/twists';
import type { useVocabulary } from '../../hooks/useVocabulary';
import { vocabularyOptions } from '../../hooks/useVocabulary';
import { ThemedSelect, type SelectOption } from '../settings/ThemedSelect';
import { Dialog } from '../ui/Dialog';

export interface TextChoice<T extends string> { value: T; label: string; sample: ReactNode; group?: string }

/** Kinds of text, each with a taste of what you would type: a list beside the text, or a menu above it. */
export function TextChoices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly TextChoice<T>[]; onChange: (value: T) => void }) {
  const { settings } = useSettings();
  if (settings.layout !== 'side' || options.length > 9) return <SetupSelect label={label} value={value} onChange={next => onChange(next as T)} options={options.map(option => ({ value: option.value, label: option.label, description: option.sample, group: option.group }))}/>;
  return <fieldset className="setup-group"><legend>{label}</legend><div className="text-choices">{options.map(option => <button type="button" key={option.value} aria-pressed={option.value === value} onClick={() => onChange(option.value)}><strong>{option.label}</strong><span>{option.sample}</span></button>)}</div></fieldset>;
}

export function SetupGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="setup-group"><p className="setup-label">{label}</p>{children}</div>;
}
/** A menu with its name above it in the side panel, and inside it in a row of choices. */
function SetupSelect({ label, value, options, onChange, children }: { label: string; value: string; options: readonly SelectOption[]; onChange: (value: string) => void; children?: ReactNode }) {
  const { settings } = useSettings();
  if (settings.layout === 'side') return <SetupGroup label={label}><ThemedSelect label={label} hideLabel value={value} options={options} onChange={onChange}/>{children}</SetupGroup>;
  return <div className="setup-group"><ThemedSelect label={label} value={value} options={options} onChange={onChange}/>{children}</div>;
}

const vocabularyGroups = vocabularyOptions.map((option, index) => ({ ...option, group: index < 8 ? 'English' : 'Other languages' }));
export function VocabularyChoice({ vocabulary }: { vocabulary: ReturnType<typeof useVocabulary> }) {
  return <SetupSelect label="Words from" value={vocabulary.level} onChange={vocabulary.setLevel} options={vocabularyGroups}>
    {!vocabulary.ready && <p className="quiet" role="status">{vocabulary.failed ? <>That list did not load, so you have everyday words for now. <button type="button" className="text-button" onClick={vocabulary.retry}>Try again</button></> : 'Fetching the word list…'}</p>}
  </SetupSelect>;
}

/** A length that is not on the buttons. */
export function OtherLength({ value, usual, unit, min, max, onChange }: { value: number; usual: readonly number[]; unit: string; min: number; max: number; onChange: (value: number) => void }) {
  const [open, setOpen] = useState(false), [draft, setDraft] = useState('');
  const other = !usual.includes(value), number = Number(draft), valid = Number.isInteger(number) && number >= min && number <= max;
  return <>
    <button type="button" className="other-length" aria-pressed={other} onClick={() => { setDraft(String(value)); setOpen(true); }}>{other ? `${value} ${unit === 'seconds' ? 's' : unit}` : 'Other…'}</button>
    {open && <Dialog title={`How many ${unit}?`} description={`Any whole number from ${min} to ${max.toLocaleString('en')}.`} onClose={() => setOpen(false)}>
      <form className="other-form" onSubmit={event => { event.preventDefault(); if (valid) { onChange(number); setOpen(false); } }}>
        <input data-autofocus type="text" inputMode="numeric" className="text-field" aria-label={`Number of ${unit}`} value={draft} onChange={event => setDraft(event.target.value.replace(/\D/g, '').slice(0, 5))}/>
        <button type="submit" className="primary-button" disabled={!valid}>Use {valid ? `${number} ${unit}` : 'this'}</button>
      </form>
    </Dialog>}
  </>;
}

const paces: { value: Pace; label: string; description: string }[] = [
  { value: 'off', label: 'Ride alone', description: 'No second horse' }, { value: 'best', label: 'My best', description: 'Your record for this exact setup' }, { value: 'average', label: 'My average', description: 'Your last ten runs with this setup' },
  { value: 'last', label: 'My last run', description: 'The speed you had a moment ago' }, { value: 'today', label: 'Best of today', description: 'The record you set today' },
];
/** A second horse to chase. */
export function PaceChoice() {
  const { settings, updateSettings } = useSettings(), unit = settings.speedUnit;
  const value = settings.pace === 'target' ? String(settings.paceTarget) : settings.pace;
  const targets = [...new Set([20, 30, 40, 50, 60, 80, 100, 120, 150, settings.paceTarget])].sort((a, b) => a - b);
  return <SetupSelect label="Pace" value={value} onChange={next => updateSettings(paces.some(pace => pace.value === next) ? { pace: next as Pace } : { pace: 'target', paceTarget: Number(next) })}
      options={[...paces, ...targets.map(target => ({ value: String(target), label: `${speedIn(target, unit)} ${unitLabel(unit)}`, group: 'A set speed' }))]}/>;
}

/** Playful changes to the test. One of each kind can be on. */
export function TwistChoice({ active, onChange }: { active: readonly Twist[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false), ids = active.map(twist => twist.id);
  const toggle = (twist: Twist) => onChange(ids.includes(twist.id) ? ids.filter(id => id !== twist.id) : [...active.filter(other => other.kind !== twist.kind).map(other => other.id), twist.id]);
  const side = useSettings().settings.layout === 'side';
  return <SetupGroup label="Twists">
    <button type="button" className="twist-button" aria-haspopup="dialog" data-on={active.length > 0} onClick={() => setOpen(true)}><Sparkles size={17} aria-hidden="true"/><span>{active.length ? active.map(twist => twist.label).join(' + ') : side ? 'None' : 'Twists'}</span></button>
    {open && <Dialog wide title="Add a twist" description="Make an ordinary test strange. Pick up to one from each row. Runs with a twist keep their own records." onClose={() => setOpen(false)}>
      {twistKinds.map(kind => <section className="twist-row" key={kind.id}><h3>{kind.label}</h3><div>{allTwists.filter(twist => twist.kind === kind.id).map(twist => <button type="button" key={twist.id} aria-pressed={ids.includes(twist.id)} onClick={() => toggle(twist)}><strong>{twist.label}</strong><span>{twist.note}</span></button>)}</div></section>)}
      <div className="button-row"><button type="button" className="primary-button" onClick={() => setOpen(false)}>Done</button>{active.length > 0 && <button type="button" className="text-button" onClick={() => onChange([])}>Take all twists off</button>}</div>
    </Dialog>}
  </SetupGroup>;
}
