import { Keyboard as KeyboardIcon, Maximize, Minimize, PanelRight, PanelTop, SlidersHorizontal, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigation } from '../../app/navigation';
import { useSettings, type RunLayout } from '../../core/settingsStore';

export const layoutChoices: { value: RunLayout; label: string; note: string; icon: typeof PanelTop }[] = [
  { value: 'wide', label: 'Wide', note: 'Choices on top, text across the whole page', icon: PanelTop },
  { value: 'side', label: 'Side panel', note: 'Choices and live numbers beside the text', icon: PanelRight },
  { value: 'focus', label: 'Focus', note: 'Only the text, with everything else put away', icon: Square },
];

/** Small switches for the typing screen, always in the same corner. */
export function ScreenTools() {
  const { settings, updateSettings } = useSettings(), { go } = useNavigation();
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const update = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', update); return () => document.removeEventListener('fullscreenchange', update); }, []);
  const keys = settings.keyboardView !== 'off';
  return <div className="screen-tools" role="group" aria-label="Typing screen">
    <span className="tool-set">{layoutChoices.map(({ value, label, note, icon: Icon }) => <button type="button" key={value} aria-pressed={settings.layout === value} aria-label={`${label} layout`} title={`${label}: ${note.toLowerCase()}`} onClick={() => updateSettings({ layout: value })}><Icon size={19}/></button>)}</span>
    <button type="button" aria-pressed={keys} aria-label="Keyboard on screen" title={keys ? 'Hide the keyboard' : 'Show a keyboard under the text'} onClick={() => updateSettings({ keyboardView: keys ? 'off' : 'next' })}><KeyboardIcon size={19}/></button>
    {document.fullscreenEnabled && <button type="button" aria-pressed={full} aria-label="Full screen" title={full ? 'Leave full screen' : 'Full screen'} onClick={() => { void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* The browser said no. */ }); }}>{full ? <Minimize size={19}/> : <Maximize size={19}/>}</button>}
    <button type="button" aria-label="All settings" title="All settings" onClick={() => go('settings')}><SlidersHorizontal size={19}/></button>
  </div>;
}
