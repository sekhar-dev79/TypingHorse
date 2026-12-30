import { useEffect, useId, useState, type ReactNode } from 'react';
import { playClick, playError } from '../../core/SoundEngine';
import { useSettings, type ClickSound, type ErrorSound, type Settings } from '../../core/settingsStore';
import { Segmented } from '../ui/Segmented';
import { settingValue, type SettingItem } from './settingsList';
import { ThemedSelect } from './ThemedSelect';

/** Lets people hear a sound the moment they pick it. */
export function hearSetting(key: keyof Settings, value: unknown, settings: Settings) {
  if (key === 'clickSound') playClick(value as ClickSound, settings.soundVolume, 'a');
  if (key === 'errorSound') playError(value as ErrorSound, settings.soundVolume);
  if (key === 'soundVolume') playClick(settings.clickSound === 'off' ? 'soft' : settings.clickSound, value as number, 'a');
}

export function SettingControl({ item }: { item: SettingItem }) {
  const { settings, updateSettings } = useSettings(), id = useId();
  const value = settings[item.key], [text, setText] = useState(String(value));
  useEffect(() => { if (item.type === 'text') setText(String(value)); }, [item.type, value]);
  const set = (next: unknown) => { updateSettings({ [item.key]: next } as Partial<Settings>); hearSetting(item.key, next, settings); };
  if (item.type === 'toggle') return <label className="settings-row settings-toggle"><span>{item.label}{item.note && <small>{item.note}</small>}</span><input type="checkbox" role="switch" className="switch" checked={value === true} onChange={event => set(event.target.checked)}/></label>;
  if (item.type === 'range') return <div className="settings-row settings-slider"><label htmlFor={id}>{item.label}{item.note && <small>{item.note}</small>}</label><output htmlFor={id}>{item.show(Number(value), settings)}</output><input id={id} type="range" min={item.min} max={item.max} step={item.step} value={Number(value)} aria-valuetext={item.show(Number(value), settings)} onChange={event => set(Number(event.target.value))}/></div>;
  if (item.type === 'text') return <div className="settings-row settings-text"><label htmlFor={id}>{item.label}{item.note && <small>{item.note}</small>}</label><input id={id} type="text" value={text} maxLength={60} placeholder={item.placeholder} onChange={event => setText(event.target.value)} onBlur={() => set(text.trim())} onKeyDown={event => { if (event.key === 'Enter') set(text.trim()); }}/></div>;
  const picked = item.options.find(option => option.value === String(value));
  if (item.menu) return <Row label={item.label} note={item.note} side><ThemedSelect hideLabel label={item.label} value={String(value)} options={item.options.map(option => ({ value: option.value, label: option.label, description: option.note }))} onChange={next => set(settingValue(item, next))}/></Row>;
  return <Row label={item.label} note={item.note ?? picked?.note}><Segmented label={item.label} value={String(value)} onChange={next => set(settingValue(item, next))} options={item.options.map(option => ({ value: option.value, label: option.label, title: option.note }))}/></Row>;
}
export function Row({ label, note, side = false, children }: { label: string; note?: string; side?: boolean; children: ReactNode }) {
  return <div className="settings-row" data-side={side || undefined}><div><p>{label}</p>{note && <small>{note}</small>}</div>{children}</div>;
}
