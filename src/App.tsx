import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavigationProvider } from './app/navigation';
import { detailFromLocation, gameFromLocation, gameNames, gameRoutes, modeFromLocation, pathFor, type AppMode, type GameRoute } from './app/routes';
import { fullTitle, pageInfo, SITE } from './app/pages';
import { Fallen } from './components/layout/Fallen';
import { Footer, Header, PageLoader, useRail } from './components/layout/Layout';
import { SettingsProvider, useSettings } from './core/settingsStore';
import { AccountProvider } from './hooks/useAccount';
import { ThemeProvider } from './hooks/useTheme';
import type { DrillFocus } from './lib/focus';
import { useWallpaper } from './lib/wallpaper';

const TodayPage = lazy(() => import('./components/today/TodayPage'));
const TypingTest = lazy(() => import('./components/test/TypingTest'));
const TypingPractice = lazy(() => import('./components/practice/TypingPractice').then(module => ({ default: module.TypingPractice })));
const Learn = lazy(() => import('./components/learn/Learn').then(module => ({ default: module.Learn })));
const TypingGames = lazy(() => import('./components/games/TypingGames').then(module => ({ default: module.TypingGames })));
const ActivityPage = lazy(() => import('./components/account/ActivityPage'));
const ProfilePage = lazy(() => import('./components/account/ProfilePage'));
const SettingsPage = lazy(() => import('./components/settings/SettingsPanel').then(module => ({ default: module.SettingsPage })));
const FindWindow = lazy(() => import('./components/layout/FindWindow').then(module => ({ default: module.FindWindow })));
const LeaderboardsPage = lazy(() => import('./components/leaderboards/LeaderboardsPage'));
const GuidesPage = lazy(() => import('./components/guides/GuidesPage'));
const LegalPage = lazy(() => import('./components/legal/LegalPages').then(module => ({ default: module.LegalPage })));

export default function App() {
  const [mode, setMode] = useState<AppMode>(modeFromLocation);
  const [game, setGame] = useState<GameRoute | null>(gameFromLocation);
  const [visit, setVisit] = useState(0), [detail, setDetail] = useState(detailFromLocation), page = pageInfo(mode, game, detail);
  const [drill, setDrill] = useState<DrillFocus | null>(null);
  const current = useRef(mode), previous = useRef<AppMode>('today');
  const main = useRef<HTMLElement>(null);

  const show = useCallback((next: AppMode, nextGame: GameRoute | null) => {
    if (next !== current.current) previous.current = current.current;
    current.current = next;
    setMode(next); setGame(nextGame); setDetail(detailFromLocation());
    // Choosing the page you are already on starts it afresh.
    setVisit(value => value + 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const navigate = useCallback((next: AppMode, replace = false) => {
    const path = pathFor(next);
    if (window.location.pathname !== path || window.location.hash) window.history[replace ? 'replaceState' : 'pushState']({ mode: next }, '', path);
    if (next !== 'practice') setDrill(null);
    show(next, null);
  }, [show]);
  const navigateGame = useCallback((id: string) => {
    if (!gameRoutes.includes(id as GameRoute)) return;
    const path = pathFor('games', id);
    if (window.location.pathname !== path) window.history.pushState({ mode: 'games', game: id }, '', path);
    show('games', id as GameRoute);
  }, [show]);
  const openDaily = useCallback(() => {
    const path = pathFor('test', 'daily');
    if (window.location.pathname !== path) window.history.pushState({ mode: 'test' }, '', path);
    show('test', null);
  }, [show]);
  const open = useCallback((to: string) => {
    const path = import.meta.env.BASE_URL + to;
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    show(modeFromLocation(), gameFromLocation());
  }, [show]);
  const leaveGame = useCallback(() => {
    if (window.location.pathname.includes('/games/') && window.history.state?.game) window.history.back();
    else navigate('games', true);
  }, [navigate]);
  const practise = useCallback((focus: DrillFocus | null) => { navigate('practice'); setDrill(focus); }, [navigate]);

  useEffect(() => {
    const restore = () => show(modeFromLocation(), gameFromLocation());
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    return () => { window.removeEventListener('popstate', restore); window.removeEventListener('hashchange', restore); };
  }, [show]);
  useEffect(() => {
    document.title = fullTitle(page);
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE + page.path);
  }, [page.path]);

  const navigation = useMemo(() => ({ go: navigate, play: navigateGame, practise, daily: openDaily, open }), [navigate, navigateGame, practise, openDaily, open]);
  const typing = mode === 'test' || mode === 'practice' || game !== null;

  return <ThemeProvider><SettingsProvider><AccountProvider><NavigationProvider value={navigation}>
    <Shell mode={mode} typing={typing} onNavigate={navigate} onSkip={() => main.current?.focus()}>
      <div className="app-body">
        <main id="main" ref={main} tabIndex={-1} className="app-main" data-wide={typing || undefined}>
          <Fallen visit={visit}><Suspense fallback={<PageLoader page={game ? gameNames[game] : page.title}/>}>
            {mode === 'today' && <TodayPage onNavigate={navigate} onGame={navigateGame} onPractise={practise}/>}
            {mode === 'learn' && <Learn key={visit} onNavigate={navigate}/>}
            {mode === 'practice' && <TypingPractice key={visit} focus={drill} onPractise={practise}/>}
            {mode === 'test' && <TypingTest key={visit} detail={detail} onPractise={practise}/>}
            {mode === 'games' && <TypingGames activeGame={game} onGameSelect={navigateGame} onLibrary={leaveGame}/>}
            {mode === 'leaderboards' && <LeaderboardsPage/>}
            {mode === 'guides' && <GuidesPage slug={detail}/>}
            {mode === 'activity' && <ActivityPage onProfile={() => navigate('profile')} onPractise={practise}/>}
            {mode === 'profile' && <ProfilePage onActivity={() => navigate('activity')} onLearn={() => navigate('learn')}/>}
            {mode === 'settings' && <SettingsPage onBack={() => navigate(previous.current)}/>}
            {(mode === 'privacy' || mode === 'terms' || mode === 'support') && <LegalPage page={mode} onNavigate={navigate}/>}
          </Suspense></Fallen>
        </main>
        <Footer/>
      </div>
    </Shell>
  </NavigationProvider></AccountProvider></SettingsProvider></ThemeProvider>;
}

/** The frame around every page: the menu, the picture behind it all, and the Find window. */
function Shell({ mode, typing, onNavigate, onSkip, children }: { mode: AppMode; typing: boolean; onNavigate: (mode: AppMode) => void; onSkip: () => void; children: ReactNode }) {
  const { settings } = useSettings(), rail = useRail(typing), picture = useWallpaper();
  const [finding, setFinding] = useState(false);
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || document.querySelector('[role="dialog"]')) return;
      event.preventDefault(); setFinding(true);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);
  return <div className="app-shell" data-rail={rail}>
    {picture && <div className="wallpaper" aria-hidden="true"><i data-fit={settings.wallpaperFit} style={{ backgroundImage: `url(${picture})`, filter: settings.wallpaperBlur ? `blur(${settings.wallpaperBlur}px)` : undefined }}/><b style={{ opacity: settings.wallpaperDim / 100 }}/></div>}
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); onSkip(); }}>Skip to the page</a>
    <Header mode={mode} rail={rail} onNavigate={onNavigate} onSearch={() => setFinding(true)}/>
    {children}
    {finding && <Suspense fallback={null}><FindWindow onClose={() => setFinding(false)}/></Suspense>}
  </div>;
}
