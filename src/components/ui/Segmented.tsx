import type { ReactNode } from 'react';

/** One choice out of a few, all visible at once. */
export function Segmented<T extends string | number>({ label, value, options, onChange, disabled }: { label: string; value: T; options: readonly { value: T; label: ReactNode; title?: string }[]; onChange: (value: T) => void; disabled?: boolean }) {
  return <fieldset className="segmented" aria-label={label} disabled={disabled}>{options.map(option => <button type="button" key={option.value} title={option.title} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}</fieldset>;
}
