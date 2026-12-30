import { Check, Palette } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { inkOn, themeFamilies, themeKeys, themes, type Theme } from '../../themes/themes';
import { Dialog } from '../ui/Dialog';

export function ThemeSwitcher() {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="rail-control" aria-haspopup="dialog" aria-label={`Theme: ${theme.label}`} onClick={() => setOpen(true)}><Palette/><span>Theme</span></button>
    {open && <Dialog wide title="Choose a theme" description="Each one comes from something people type on, or read what they typed on." onClose={() => setOpen(false)}><ThemeGallery/></Dialog>}
  </>;
}

/** Picking a theme applies it at once and leaves the gallery open, so themes can be compared. */
export function ThemeGallery() {
  const { themeName, setTheme, followsDevice, followDevice } = useTheme();
  return <>
    <label className="theme-device"><span><strong>Match my device</strong><small className="quiet"> Home Row by day, Night Shift in dark mode.</small></span><input type="checkbox" checked={followsDevice} onChange={event => event.target.checked ? followDevice() : setTheme(themeName)}/></label>
    {themeFamilies.map(family => <section className="theme-family" key={family.id}><h3>{family.label}</h3><div className="theme-grid">
      {themeKeys.filter(key => themes[key]!.family === family.id).map(key => <ThemeTile key={key} theme={themes[key]!} active={key === themeName} onPick={() => setTheme(key)}/>)}
    </div></section>)}
  </>;
}

function ThemeTile({ theme, active, onPick }: { theme: Theme; active: boolean; onPick: () => void }) {
  const cap = (top: string, ink: string) => ({ background: top, color: ink, boxShadow: `0 3px 0 color-mix(in srgb, ${top} 65%, #000)` });
  return <button type="button" className="theme-tile" aria-pressed={active} onClick={onPick}>
    <span className="theme-swatch" aria-hidden="true" style={{ background: theme.background, borderColor: theme.rail }}>
      <i style={cap(theme.cardBg, theme.textPrimary)}>f</i><i style={cap(theme.accent, inkOn(theme.accent, theme))}>g</i><i style={cap(theme.silk, inkOn(theme.silk, theme))}>h</i>
    </span>
    <span><strong>{theme.label}{active && <Check size={17} aria-hidden="true"/>}</strong><small>{theme.note}</small></span>
  </button>;
}
