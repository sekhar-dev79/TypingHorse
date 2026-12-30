import { ArrowLeft, ImagePlus, RotateCcw, Search } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { typingFont, useSettings, type RandomTheme, type Settings } from '../../core/settingsStore';
import type { CharState, WordState } from '../../core/TypingEngine';
import { useTheme } from '../../hooks/useTheme';
import { loadPresets, MOST_PRESETS, readSettingsFile, settingsFile, storePresets, type Preset } from '../../lib/presets';
import { removeWallpaper, saveWallpaper, useWallpaper } from '../../lib/wallpaper';
import { download } from '../account/RunDetails';
import { ThemeGallery } from '../theme/ThemeSwitcher';
import { layoutChoices } from '../typing/ScreenTools';
import { Word } from '../typing/Word';
import { Segmented } from '../ui/Segmented';
import { Row, SettingControl } from './SettingControl';
import { backspaceChoices, backspaceValue, settingSections, type SettingItem } from './settingsList';
import './settings.css';

const BACKSPACE = 'Backspace reaches';
const matches = (query: string, ...texts: (string | undefined)[]) => { const all = texts.join(' ').toLowerCase(); return query.toLowerCase().split(/\s+/).filter(Boolean).every(word => all.includes(word)); };
const itemMatches = (query: string, item: SettingItem) => matches(query, item.label, item.note, item.find, ...(item.type === 'choice' ? item.options.map(option => option.label) : []));

export function SettingsPage({ onBack }: { onBack: () => void }) {
  const { settings, updateSettings: update, resetSettings } = useSettings();
  const [query, setQuery] = useState(''), search = query.trim();
  const sections = useMemo(() => settingSections.map(section => ({ ...section, items: section.items.filter(item => (search || !item.when || item.when(settings)) && (!search || matches(search, section.title) || itemMatches(search, item))) })), [search, settings]);
  const showBackspace = !search || matches(search, BACKSPACE, 'Rules correct delete confidence freedom mode', ...backspaceChoices.map(choice => choice.label));
  const shows = (title: string, words: string) => !search || matches(search, title, words);
  const showLayout = shows('Layout', 'wide side panel focus screen'), showTheme = shows('Theme', 'colours colors dark light own custom'), showPicture = shows('Background picture', 'wallpaper image custom random theme'), showSets = shows('Saved sets', 'preset import export backup file');
  const found = showLayout || showTheme || showPicture || showSets || showBackspace || sections.some(section => section.items.length);
  const jump = (id: string) => document.getElementById(`settings-${id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

  return <section className="settings-page" aria-labelledby="settings-title">
    <header className="page-heading"><div><h1 id="settings-title">Settings</h1><p>Changes apply at once and stay on this device. Press <kbd className="key">Ctrl</kbd> <kbd className="key">K</kbd> anywhere to find a setting.</p></div><div className="button-row"><button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={18}/> Back</button><button type="button" className="text-button" onClick={resetSettings}><RotateCcw size={17}/> Use the defaults</button></div></header>
    <div className="settings-bar">
      <label className="settings-search"><Search size={19} aria-hidden="true"/><span className="sr-only">Search the settings</span><input type="search" value={query} placeholder="Search, for example cursor or sound" onChange={event => setQuery(event.target.value)}/></label>
      {!search && <nav aria-label="Parts of the settings">{[['layout', 'Layout'], ['theme', 'Theme'], ...settingSections.map(section => [section.id, section.title]), ['picture', 'Background'], ['sets', 'Saved sets']].map(([id, title]) => <button type="button" key={id} onClick={() => jump(id!)}>{title}</button>)}</nav>}
    </div>
    {!search && <Preview settings={settings}/>}
    {!found && <div className="sheet settings-none"><p>No setting matches <strong>{search}</strong>.</p><button type="button" className="text-button" onClick={() => setQuery('')}>Show all settings</button></div>}
    {showLayout && <Section id="layout" title="Layout" note="How the typing screen is arranged. The small buttons above the text switch between them too."><div className="layout-choices">{layoutChoices.map(({ value, label, note }) => <button type="button" key={value} aria-pressed={settings.layout === value} onClick={() => update({ layout: value })}><LayoutPicture kind={value}/><strong>{label}{value === 'wide' && <small> Recommended</small>}</strong><span>{note}</span></button>)}</div></Section>}
    {showTheme && <Section id="theme" title="Theme"><ThemeGallery/></Section>}
    <div className="settings-sections">
      {sections.map(section => { const backspace = section.id === 'rules' && showBackspace; return (section.items.length > 0 || backspace) && <Section key={section.id} id={section.id} title={section.title} note={section.intro}>
        {backspace && <Row label={BACKSPACE} note={backspaceChoices.find(choice => choice.value === backspaceValue(settings))?.note}><Segmented label={BACKSPACE} value={backspaceValue(settings)} onChange={value => update(backspaceChoices.find(choice => choice.value === value)!.rules)} options={backspaceChoices}/></Row>}
        {section.items.map(item => <SettingControl key={item.key} item={item}/>)}
      </Section>; })}
      {showPicture && <Section id="picture" title="Background and surprises"><Background/></Section>}
      {showSets && <Section id="sets" title="Saved sets" note="Keep different settings side by side, such as one set for tests and one for practice."><Presets/></Section>}
    </div>
  </section>;
}

const surprises: { value: RandomTheme; label: string }[] = [{ value: 'off', label: 'Off' }, { value: 'any', label: 'Any' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'favourites', label: 'My favourites' }];
function Background() {
  const { settings, updateSettings: update } = useSettings(), { surprise } = useTheme();
  const picture = useWallpaper(), file = useRef<HTMLInputElement>(null), [message, setMessage] = useState('');
  return <>
    <Row label="A new theme for every run" note="Your own theme comes back when you turn this off."><Segmented label="A new theme for every run" value={settings.randomTheme} options={surprises} onChange={randomTheme => { update({ randomTheme }); surprise(randomTheme); }}/></Row>
    <div className="settings-row"><div><p>Background picture</p><small>It stays in this browser and is never uploaded.</small></div>
      <div className="button-row picture-row">{picture && <img src={picture} alt="Your background picture"/>}<button type="button" className="secondary-button" onClick={() => file.current?.click()}><ImagePlus size={18}/> {picture ? 'Another picture' : 'Choose a picture'}</button>{picture && <button type="button" className="text-button" onClick={removeWallpaper}>Take it away</button>}
        <input ref={file} type="file" accept="image/*" hidden aria-label="Background picture" onChange={event => { const chosen = event.target.files?.[0]; event.target.value = ''; if (chosen) void saveWallpaper(chosen).then(problem => setMessage(problem ?? '')); }}/></div>
      {message && <p role="alert" className="form-error">{message}</p>}
    </div>
    {picture && <><SettingControl item={{ key: 'wallpaperFit', type: 'choice', label: 'Fit', options: [{ value: 'cover', label: 'Fill the screen' }, { value: 'contain', label: 'Whole picture' }, { value: 'tile', label: 'Repeat' }] }}/>
      <SettingControl item={{ key: 'wallpaperDim', type: 'range', label: 'Fade it into the page', min: 30, max: 95, step: 5, show: value => `${value}%` }}/><SettingControl item={{ key: 'wallpaperBlur', type: 'range', label: 'Blur', min: 0, max: 30, step: 2, show: value => value ? String(value) : 'None' }}/></>}
  </>;
}

function Presets() {
  const { settings, loadSettings } = useSettings(), { themeName, followsDevice, setTheme, ownColours, saveOwn } = useTheme();
  const [presets, setPresets] = useState(loadPresets), [name, setName] = useState(''), [message, setMessage] = useState(''), file = useRef<HTMLInputElement>(null);
  const theme = followsDevice ? null : themeName;
  const keep = (next: Preset[]) => { setPresets(next); if (!storePresets(next)) setMessage('This browser is out of storage, so the set lasts only for this visit.'); };
  function save() { const title = name.trim() || `Set ${presets.length + 1}`; keep([...presets.filter(row => row.name !== title), { id: crypto.randomUUID(), name: title, theme, settings }].slice(-MOST_PRESETS)); setName(''); setMessage(`Saved as ${title}.`); }
  function use(preset: Preset) { loadSettings({ ...preset.settings, version: 3 }); if (preset.theme) setTheme(preset.theme); setMessage(`${preset.name} is in use.`); }
  async function open(chosen: File) {
    const saved = readSettingsFile(await chosen.text());
    if (!saved) { setMessage('That file does not hold TypingHorse settings.'); return; }
    loadSettings({ ...saved.settings, version: 3 }); if (saved.own) saveOwn(saved.own); if (saved.theme) setTheme(saved.theme);
    if (saved.presets.length) keep([...presets.filter(row => !saved.presets.some(other => other.name === row.name)), ...saved.presets].slice(-MOST_PRESETS));
    setMessage('The settings from that file are in use.');
  }
  return <>
    <form className="preset-form" onSubmit={event => { event.preventDefault(); save(); }}><label><span className="sr-only">Name for this set</span><input type="text" value={name} maxLength={40} placeholder="Name, such as Quiet practice" onChange={event => setName(event.target.value)}/></label><button type="submit" className="secondary-button">Save what I have now</button></form>
    {presets.length > 0 && <ul className="preset-list">{presets.map(preset => <li key={preset.id}><strong>{preset.name}</strong><span className="button-row"><button type="button" className="text-button" aria-label={`Use ${preset.name}`} onClick={() => use(preset)}>Use</button><button type="button" className="text-button" aria-label={`Delete ${preset.name}`} onClick={() => keep(presets.filter(row => row.id !== preset.id))}>Delete</button></span></li>)}</ul>}
    <div className="button-row"><button type="button" className="text-button" onClick={() => download(settingsFile(settings, theme, ownColours, presets), 'typinghorse-settings.json', 'application/json')}>Download my settings</button><button type="button" className="text-button" onClick={() => file.current?.click()}>Load settings from a file</button><input ref={file} type="file" accept=".json,application/json" hidden aria-label="Settings file" onChange={event => { const chosen = event.target.files?.[0]; event.target.value = ''; if (chosen) void open(chosen); }}/></div>
    <p role="status" className="quiet">{message}</p>
  </>;
}

/** A small drawing of each layout. */
export function LayoutPicture({ kind }: { kind: 'wide' | 'side' | 'focus' }) {
  const line = (x: number, y: number, width: number, on = false) => <rect key={`${x}-${y}`} x={x} y={y} width={width} height="5" rx="2.5" fill={on ? 'var(--th-accent)' : 'var(--th-text-muted)'} opacity={on ? 1 : .55}/>;
  return <svg viewBox="0 0 160 96" aria-hidden="true"><rect width="160" height="96" rx="8" fill="var(--th-background)"/>
    {kind !== 'focus' && <path d="M8 0h7v96H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8Z" fill="var(--th-rail)"/>}
    {kind === 'wide' && <>{[24, 58, 92].map(x => <rect key={x} x={x} y="10" width="29" height="11" rx="4" fill="var(--th-silk)"/>)}<rect x="24" y="29" width="127" height="57" rx="6" fill="var(--th-card-bg)" stroke="var(--th-divider)"/>{line(33, 42, 46, true)}{line(84, 42, 57)}{line(33, 55, 108)}{line(33, 68, 84)}</>}
    {kind === 'side' && <><rect x="24" y="10" width="86" height="76" rx="6" fill="var(--th-card-bg)" stroke="var(--th-divider)"/>{line(32, 24, 30, true)}{line(67, 24, 34)}{line(32, 37, 69)}{line(32, 50, 60)}{line(32, 63, 66)}{[10, 30, 50].map(y => <rect key={y} x="118" y={y} width="33" height="14" rx="4" fill="var(--th-silk)"/>)}</>}
    {kind === 'focus' && <>{line(22, 32, 50, true)}{line(78, 32, 60)}{line(22, 46, 116)}{line(22, 60, 92)}</>}
  </svg>;
}

const char = (value: string, status: CharState['status'], typed?: string): CharState => ({ char: value, status, typed });
/** A frozen moment of typing that shows every choice below. */
function Preview({ settings }: { settings: Settings }) {
  const words = useMemo<WordState[]>(() => {
    const sample = 'Settle in, breathe out, and let your fingers find the next word on their own.'.split(' ');
    return sample.map((word, index) => ({ completed: index < 4, chars: [...word].map((letter, position) => index < 3 || (index === 3 && position !== 1) || (index === 4 && position < 1) ? char(letter, 'correct', letter) : index === 3 ? char(letter, 'incorrect', 'm') : char(letter, 'pending')) }));
  }, []);
  return <div className="settings-preview run-sheet" role="img" aria-label="Preview of the typing text"><div className="typing-area" data-highlight={settings.highlightWord || undefined} data-look-ahead={settings.highlightWord ? settings.lookAhead : undefined} data-typed={settings.typedEffect} data-colourful={settings.colourful || undefined} data-blind={settings.blindMode || undefined} style={{ fontSize: `${settings.fontSize}rem`, lineHeight: settings.lineHeight, fontFamily: typingFont(settings), maxWidth: settings.textWidth ? `${settings.textWidth}ch` : undefined }}>
    <div className="typing-content">{words.map((word, index) => <span className="word-slot" key={index}>{index === 4 ? <span className="word" data-current>{word.chars.map((letter, position) => <span className="char" data-status={letter.status} key={position}>{position === 1 && settings.caretStyle !== 'none' && <i className="preview-caret" data-style={settings.caretStyle}/>}<b>{letter.char}</b></span>)}</span> : <Word word={word} wordIndex={index} current={false} ahead={index > 4 ? index - 4 : undefined} indicateTypos={settings.indicateTypos}/>}<span className="gap"> </span></span>)}</div>
  </div></div>;
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return <section id={`settings-${id}`} className="sheet settings-section" aria-labelledby={`settings-${id}-title`}><h2 id={`settings-${id}-title`}>{title}</h2>{note && <p className="quiet">{note}</p>}{children}</section>;
}
