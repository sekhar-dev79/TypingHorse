import { Check, Palette, Star } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { buildOwnTheme, inkOn, themeFamilies, themeKeys, themes, type Theme } from '../../themes/themes';
import { Dialog } from '../ui/Dialog';

const ThemeMaker = lazy(() => import('./ThemeMaker'));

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
  const { themeName, setTheme, followsDevice, followDevice, favourites, toggleFavourite, ownColours } = useTheme();
  const [making, setMaking] = useState(false);
  const tile = (name: string) => <ThemeTile key={name} theme={themes[name]!} active={name === themeName} favourite={favourites.includes(name)} onPick={() => setTheme(name)} onFavourite={() => toggleFavourite(name)}/>;
  if (making) return <Suspense fallback={<p role="status">Opening the paint box…</p>}><ThemeMaker onClose={() => setMaking(false)}/></Suspense>;
  return <>
    <div className="theme-top">
      <label className="theme-device"><span><strong>Match my device</strong><small className="quiet"> Home Row by day, Night Shift in dark mode.</small></span><input type="checkbox" checked={followsDevice} onChange={event => event.target.checked ? followDevice() : setTheme(themeName)}/></label>
      <button type="button" className="secondary-button" onClick={() => setMaking(true)}><Palette size={18}/> {ownColours ? 'Change my own theme' : 'Make my own theme'}</button>
    </div>
    {(favourites.length > 0 || ownColours) && <section className="theme-family"><h3>Yours</h3><div className="theme-grid">{ownColours && <ThemeTile theme={buildOwnTheme(ownColours)} active={themeName === 'own'} onPick={() => setTheme('own')}/>}{favourites.map(tile)}</div></section>}
    {themeFamilies.map(family => <section className="theme-family" key={family.id}><h3>{family.label}</h3><div className="theme-grid">{themeKeys.filter(key => themes[key]!.family === family.id).map(tile)}</div></section>)}
  </>;
}

export function ThemeSwatch({ theme }: { theme: Theme }) {
  const cap = (top: string, ink: string) => ({ background: top, color: ink, boxShadow: `0 3px 0 color-mix(in srgb, ${top} 65%, #000)` });
  return <span className="theme-swatch" aria-hidden="true" style={{ background: theme.background, borderColor: theme.rail }}>
    <i style={cap(theme.cardBg, theme.textPrimary)}>f</i><i style={cap(theme.accent, inkOn(theme.accent, theme))}>g</i><i style={cap(theme.silk, inkOn(theme.silk, theme))}>h</i>
  </span>;
}
function ThemeTile({ theme, active, favourite, onPick, onFavourite }: { theme: Theme; active: boolean; favourite?: boolean; onPick: () => void; onFavourite?: () => void }) {
  return <div className="theme-tile" data-active={active}>
    <button type="button" className="theme-pick" aria-pressed={active} onClick={onPick}><ThemeSwatch theme={theme}/><span><strong>{theme.label}{active && <Check size={17} aria-hidden="true"/>}</strong><small>{theme.note}</small></span></button>
    {onFavourite && <button type="button" className="theme-star" aria-pressed={favourite} aria-label={`Keep ${theme.label} with my favourites`} title={favourite ? 'Take out of my favourites' : 'Keep with my favourites'} onClick={onFavourite}><Star size={17} fill={favourite ? 'currentColor' : 'none'}/></button>}
  </div>;
}
