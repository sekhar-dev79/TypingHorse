import type { ReactNode } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import { ThemeSwitcher } from '../theme/ThemeSwitcher';
import { AccountPanel } from '../account/AccountPanel';

export function TypingHorseLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="11" fill="currentColor" opacity=".12" /><path d="M12 30h18M15 26c0-6 7-7 8-12l-5 3-5-2 4-5 2-5 4 5 5 2 3 7-4 3 2 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="24" cy="14" r="1" fill="currentColor" /></svg>;
}
export function PageLoader({ page }: { page: string }) {
  return <div className="page-loader" role="status" aria-live="polite" aria-label={`Loading ${page}`}>
    <span className="page-loader-emblem"><span className="page-loader-orbit"/><TypingHorseLogo className="page-loader-logo"/></span>
    <span className="page-loader-name">TypingHorse</span>
    <span className="page-loader-destination">{page}</span>
  </div>;
}
export function Header({ children, onHome, onActivity, onProfile, onSettings }: { children?: ReactNode; onHome: () => void; onActivity: () => void; onProfile: () => void; onSettings: () => void }) {
  return <header className="app-header"><div className="header-inner"><button className="brand" onClick={onHome} aria-label="TypingHorse home"><TypingHorseLogo /><span>typing<span className="brand-accent">horse</span><small>MAKE EVERY KEYSTROKE COUNT</small></span></button><div className="header-nav">{children}</div><div className="header-controls"><ThemeSwitcher /><button onClick={onSettings} className="p-2.5 rounded-xl transition-all duration-300 hover:bg-(--th-surface) hover:text-(--th-accent) active:scale-90 text-(--th-text-secondary) border border-transparent hover:border-(--th-divider)" title="Settings" aria-label="Open settings"><SettingsIcon size={18}/></button><AccountPanel onProfile={onProfile} onActivity={onActivity} /></div></div></header>;
}
export function Footer() {
  return <footer className="app-footer"><span>Built for your next personal best.</span><span className="footer-legal"><a href={`${import.meta.env.BASE_URL}privacy`}>Privacy</a><a href={`${import.meta.env.BASE_URL}terms`}>Terms</a><a href={`${import.meta.env.BASE_URL}support`}>Support &amp; feedback</a><a href={`${import.meta.env.BASE_URL}data/ATTRIBUTION.md`} target="_blank" rel="noreferrer">Vocabulary credits</a></span><span className="footer-credit">Developed by <a href="https://github.com/sekhar-dev79" target="_blank" rel="noreferrer">Chandra Sekhar Pinninti</a></span></footer>;
}
