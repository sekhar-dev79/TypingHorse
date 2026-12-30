import { ChartNoAxesColumn, Gauge, GraduationCap, Gamepad2, House, Repeat2, Settings as SettingsIcon } from 'lucide-react';
import type { MouseEvent } from 'react';
import { pathFor, type AppMode } from '../../app/routes';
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
  { mode: 'activity', label: 'Progress', icon: ChartNoAxesColumn },
] as const;

export function PageLoader({ page }: { page: string }) {
  return <div className="page-loader" role="status"><Horse gait="canter" moving/><span>Opening {page}</span></div>;
}

export function Header({ mode, onNavigate }: { mode: AppMode; onNavigate: (mode: AppMode) => void }) {
  // Real links, so they can be opened in a new tab; a plain click stays in the app.
  const link = (target: AppMode) => ({
    href: pathFor(target),
    'aria-current': mode === target ? 'page' as const : undefined,
    onClick: (event: MouseEvent) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return; event.preventDefault(); onNavigate(target); },
  });
  return <header className="app-header">
    <a className="brand" {...link('today')} aria-current={undefined} aria-label="TypingHorse, go to Today"><TypingHorseLogo/><span className="brand-name">TypingHorse</span></a>
    <nav className="main-nav" aria-label="Main">{pages.map(({ mode: target, label, icon: Icon }) => <a key={target} className={target === 'activity' ? 'not-phone' : undefined} {...link(target)}><Icon aria-hidden="true"/><span>{label}</span></a>)}</nav>
    <div className="header-controls">
      <a className="rail-control only-phone" {...link('activity')}><ChartNoAxesColumn aria-hidden="true"/><span>Progress</span></a>
      <ThemeSwitcher/>
      <a className="rail-control" {...link('settings')}><SettingsIcon aria-hidden="true"/><span>Settings</span></a>
      <AccountPanel onProfile={() => onNavigate('profile')} onActivity={() => onNavigate('activity')}/>
    </div>
  </header>;
}

export function Footer() {
  const base = import.meta.env.BASE_URL;
  return <footer className="app-footer"><span><a href={`${base}privacy`}>Privacy</a><a href={`${base}terms`}>Terms</a><a href={`${base}support`}>Support and feedback</a><a href={`${base}data/ATTRIBUTION.md`} target="_blank" rel="noreferrer">Vocabulary credits</a></span><span className="footer-credit">Developed by <a href="https://github.com/sekhar-dev79" target="_blank" rel="noreferrer">Chandra Sekhar Pinninti</a></span></footer>;
}
