import { ChartNoAxesColumn, EyeOff, Gauge, GraduationCap, Gamepad2, House, Menu, PanelLeftClose, PanelLeftOpen, Repeat2, Search, Settings as SettingsIcon, Trophy } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { pathFor, type AppMode } from '../../app/routes';
import { AppLink } from '../../app/AppLink';
import { useSettings } from '../../core/settingsStore';
import { AccountPanel } from '../account/AccountPanel';
import { Horse, TypingHorseLogo } from '../brand/Horse';
import { ThemeSwitcher } from '../theme/ThemeSwitcher';

export { TypingHorseLogo } from '../brand/Horse';

const pages = [
  { mode: 'today', label: 'Today', icon: House },
  { mode: 'learn', label: 'Learn', icon: GraduationCap },
  { mode: 'practice', label: 'Practice', icon: Repeat2 },
  { mode: 'test', label: 'Test', icon: Gauge },
  { mode: 'games', label: 'Games', icon: Gamepad2 },
  { mode: 'leaderboards', label: 'Ranks', icon: Trophy },
  { mode: 'activity', label: 'Progress', icon: ChartNoAxesColumn },
] as const;

export function PageLoader({ page }: { page: string }) {
  return <div className="page-loader" role="status"><Horse gait="canter" moving/><span>Opening {page}</span></div>;
}

export type RailState = 'open' | 'slim' | 'hidden';
/** The menu makes room by itself where someone types, and stays as it was left once they have chosen. */
export function useRail(typing: boolean): RailState {
  const { settings } = useSettings();
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1120px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1120px)'), update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  if (typing && settings.layout === 'focus' && settings.menu === 'auto') return 'hidden';
  return settings.menu === 'auto' ? typing || narrow ? 'slim' : 'open' : settings.menu;
}

export function Header({ mode, rail, onNavigate, onSearch }: { mode: AppMode; rail: RailState; onNavigate: (mode: AppMode) => void; onSearch: () => void }) {
  const { updateSettings } = useSettings();
  // Real links, so they can be opened in a new tab; a plain click stays in the app.
  const link = (target: AppMode) => ({
    href: pathFor(target),
    'aria-current': mode === target ? 'page' as const : undefined,
    onClick: (event: MouseEvent) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return; event.preventDefault(); onNavigate(target); },
  });
  return <>
    {rail === 'hidden' && <button type="button" className="menu-button not-phone" aria-label="Show the menu" title="Show the menu" onClick={() => updateSettings({ menu: 'slim' })}><Menu size={22} aria-hidden="true"/></button>}
    <header className="app-header">
    <div className="rail-buttons not-phone">
      <button type="button" aria-label={rail === 'open' ? 'Make the menu small' : 'Open the menu'} title={rail === 'open' ? 'Make the menu small' : 'Open the menu'} onClick={() => updateSettings({ menu: rail === 'open' ? 'slim' : 'open' })}>{rail === 'open' ? <PanelLeftClose size={20}/> : <PanelLeftOpen size={20}/>}</button>
      <button type="button" aria-label="Hide the menu" title="Hide the menu" onClick={() => updateSettings({ menu: 'hidden' })}><EyeOff size={20}/></button>
    </div>
    <a className="brand" {...link('today')} aria-current={undefined} aria-label="TypingHorse, go to Today"><TypingHorseLogo/><span className="brand-name">TypingHorse</span></a>
    <nav className="main-nav" aria-label="Main">{pages.map(({ mode: target, label, icon: Icon }) => <a key={target} className={target === 'activity' || target === 'leaderboards' ? 'not-phone' : undefined} {...link(target)}><Icon aria-hidden="true"/><span>{label}</span></a>)}</nav>
    <div className="header-controls">
      <a className="rail-control only-phone" {...link('leaderboards')}><Trophy aria-hidden="true"/><span>Leaderboards</span></a>
      <a className="rail-control only-phone" {...link('activity')}><ChartNoAxesColumn aria-hidden="true"/><span>Progress</span></a>
      <button type="button" className="rail-control find-button" aria-haspopup="dialog" aria-label="Find anything" title="Ctrl K" onClick={onSearch}><Search aria-hidden="true"/><span>Find</span></button>
      <ThemeSwitcher/>
      <a className="rail-control" {...link('settings')}><SettingsIcon aria-hidden="true"/><span>Settings</span></a>
      <AccountPanel onProfile={() => onNavigate('profile')} onActivity={() => onNavigate('activity')}/>
    </div>
  </header></>;
}

export function Footer() {
  const base = import.meta.env.BASE_URL;
  return <footer className="app-footer"><span><AppLink to="guides">Guides</AppLink><a href={`${base}privacy`}>Privacy</a><a href={`${base}terms`}>Terms</a><a href={`${base}support`}>Support and feedback</a><a href={`${base}data/ATTRIBUTION.md`} target="_blank" rel="noreferrer">Credits</a></span><span className="footer-credit">Developed by <a href="https://github.com/sekhar-dev79" target="_blank" rel="noreferrer">Chandra Sekhar Pinninti</a></span></footer>;
}
