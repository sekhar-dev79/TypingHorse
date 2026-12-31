import { CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { gameNames, gameRoutes, type AppMode } from '../../app/routes';
import { useNavigation } from '../../app/navigation';
import { useSettings, type Settings } from '../../core/settingsStore';
import { useTheme } from '../../hooks/useTheme';
import { themeKeys, themes } from '../../themes/themes';
import { hearSetting } from '../settings/SettingControl';
import { allSettings, backspaceChoices, settingValue } from '../settings/settingsList';
import { layoutChoices } from '../typing/ScreenTools';
import { Dialog } from '../ui/Dialog';

interface Entry { id: string; label: string; kind: string; now?: string; find?: string; on?: boolean; /** A list to pick from next. */ next?: () => Entry[]; run?: () => void; preview?: () => void }
const pages: [AppMode, string, string][] = [['test', 'Speed test', 'type start run'], ['practice', 'Practice', 'drill weak keys mistakes'], ['learn', 'Course', 'learn lessons touch typing'], ['games', 'All games', 'play'], ['leaderboards', 'Leaderboards', 'ranks places scores best riders'], ['activity', 'Progress', 'history results statistics key map'], ['today', 'Today', 'home plan goal'], ['settings', 'All settings', 'options'], ['profile', 'Goals', 'profile target'], ['support', 'Support and feedback', 'help contact']];
const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);
/** Names that begin with what was typed come first, then names that hold it, then other words for the same thing. */
function rank(entry: Entry, query: string): number {
  const label = entry.label.toLowerCase(), all = `${label} ${entry.kind} ${entry.find ?? ''}`.toLowerCase();
  if (!words(query).every(word => all.includes(word))) return -1;
  const text = query.trim().toLowerCase();
  return label.startsWith(text) ? 3 : words(text).every(word => label.split(' ').some(part => part.startsWith(word))) ? 2 : words(text).every(word => label.includes(word)) ? 1 : 0;
}

/** Goes to any page, game or theme and changes any setting, from the keyboard. */
export function FindWindow({ onClose }: { onClose: () => void }) {
  const { settings, updateSettings } = useSettings(), { themeName, setTheme, tryTheme, followDevice, ownColours } = useTheme(), { go, play } = useNavigation();
  const [query, setQuery] = useState(''), [active, setActive] = useState(0), [inside, setInside] = useState<{ title: string; entries: Entry[] } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const entries = useMemo<Entry[]>(() => {
    const themeEntries = (): Entry[] => [{ id: 'device', label: 'Match my device', kind: 'Theme', run: followDevice }, ...(ownColours ? [{ id: 'own', label: 'My theme', kind: 'Theme', on: themeName === 'own', run: () => setTheme('own'), preview: () => tryTheme('own') }] : []), ...themeKeys.map(name => ({ id: name, label: themes[name]!.label, kind: themes[name]!.group === 'dark' ? 'Dark theme' : 'Light theme', find: `${themes[name]!.note} theme`, on: name === themeName, run: () => setTheme(name), preview: () => tryTheme(name) }))];
    const setting = allSettings.filter(item => item.type !== 'text' && (!item.when || item.when(settings))).map((item): Entry => {
      const value = settings[item.key], set = (next: unknown) => { updateSettings({ [item.key]: next } as Partial<Settings>); hearSetting(item.key, next, settings); };
      const base = { id: item.key, label: item.label, kind: item.section, find: `${item.find ?? ''} ${item.note ?? ''}` };
      if (item.type === 'toggle') return { ...base, now: value ? 'On' : 'Off', run: () => set(!value) };
      if (item.type === 'range') return { ...base, now: item.show(Number(value), settings), next: () => Array.from({ length: Math.round((item.max - item.min) / item.step) + 1 }, (_, index) => { const step = Math.round((item.min + index * item.step) * 100) / 100; return { id: String(step), label: item.show(step, settings), kind: '', on: step === value, run: () => set(step) }; }) };
      if (item.type === 'choice') return { ...base, now: item.options.find(option => option.value === String(value))?.label, next: () => item.options.map(option => ({ id: option.value, label: option.label, kind: option.note ?? '', on: option.value === String(value), run: () => set(settingValue(item, option.value)) })) };
      return { ...base, run: () => go('settings') };
    });
    return [
      ...pages.map(([mode, label, find]): Entry => ({ id: `page-${mode}`, label, find, kind: 'Page', run: () => go(mode) })),
      { id: 'layout', label: 'Layout of the typing screen', kind: 'Typing screen', find: 'wide side focus', now: layoutChoices.find(choice => choice.value === settings.layout)?.label, next: () => layoutChoices.map(choice => ({ id: choice.value, label: choice.label, kind: choice.note, on: choice.value === settings.layout, run: () => updateSettings({ layout: choice.value }) })) },
      { id: 'theme', label: 'Theme', kind: 'Look', find: 'colours', now: themes[themeName]?.label ?? 'My theme', next: themeEntries },
      ...gameRoutes.map((id): Entry => ({ id: `game-${id}`, label: gameNames[id], kind: 'Game', find: 'play', run: () => play(id) })),
      ...setting,
      { id: 'backspace', label: 'Backspace reaches', kind: 'Rules', find: 'confidence freedom mode', next: () => backspaceChoices.map(choice => ({ id: choice.value, label: choice.label, kind: choice.note, run: () => updateSettings(choice.rules) })) },
      ...themeEntries().slice(1),
    ];
  }, [settings, updateSettings, themeName, ownColours, setTheme, tryTheme, followDevice, go, play]);
  const pool = inside?.entries ?? entries;
  const shown = useMemo(() => {
    if (!query.trim()) return inside ? pool : pool.slice(0, 11);
    return pool.map(entry => ({ entry, score: rank(entry, query) })).filter(row => row.score >= 0).sort((a, b) => b.score - a.score).slice(0, 60).map(row => row.entry);
  }, [pool, query, inside]);
  const at = Math.min(active, shown.length - 1), current = shown[at];
  useEffect(() => { list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }); }, [at, shown]);
  // A theme can be seen before it is picked.
  useEffect(() => { if (current?.preview) current.preview(); else tryTheme(null); }, [current, tryTheme]);
  useEffect(() => () => { if (settings.randomTheme === 'off') tryTheme(null); }, [tryTheme, settings.randomTheme]);
  function choose(entry: Entry | undefined) {
    if (!entry) return;
    if (entry.next) { const options = entry.next(); setInside({ title: entry.label, entries: options }); setQuery(''); setActive(Math.max(0, options.findIndex(option => option.on))); return; }
    entry.run?.(); onClose();
  }
  return <Dialog title={inside ? inside.title : 'Find anything'} description={inside ? undefined : 'A page, a game, a theme or any setting.'} onClose={onClose}>
    <div className="find">
      <label className="find-field"><Search size={20} aria-hidden="true"/><span className="sr-only">{inside ? 'Search these choices' : 'Search'}</span><input data-autofocus type="text" role="combobox" aria-expanded="true" aria-controls="find-list" aria-activedescendant={current ? `find-${at}` : undefined} autoComplete="off" spellCheck={false} value={query} placeholder={inside ? 'Filter' : 'Try cursor, sound or dark'} onChange={event => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (shown.length) setActive((at + (event.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length); }
          else if (event.key === 'Enter') { event.preventDefault(); choose(current); }
          else if (inside && (event.key === 'Backspace' && !query || event.key === 'Escape')) { event.preventDefault(); event.stopPropagation(); setInside(null); setQuery(''); setActive(0); }
        }}/></label>
      <div ref={list} id="find-list" role="listbox" aria-label="Results" className="find-list">{shown.map((entry, index) => <div key={entry.id} id={`find-${index}`} role="option" aria-selected={index === at} data-active={index === at} onPointerMove={() => { if (index !== at) setActive(index); }} onMouseDown={event => event.preventDefault()} onClick={() => choose(entry)}><span><strong>{entry.label}</strong>{entry.kind && <small>{entry.kind}</small>}</span>{entry.on ? <b>In use</b> : entry.now ? <b>{entry.now}</b> : null}{index === at && <CornerDownLeft size={16} aria-hidden="true"/>}</div>)}</div>
      {!shown.length && <p className="quiet" role="status">Nothing matches. Try another word.</p>}
      <p className="find-help quiet"><kbd className="key">↑</kbd> <kbd className="key">↓</kbd> to move, <kbd className="key">Enter</kbd> to choose{inside && <>, <kbd className="key">Esc</kbd> to go back</>}</p>
    </div>
  </Dialog>;
}
