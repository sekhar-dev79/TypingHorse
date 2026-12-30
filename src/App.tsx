import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { gameFromLocation, gameNames, gameRoutes, modeFromLocation, pageMeta, pathFor, type AppMode, type GameRoute } from './app/routes';
import { Footer, Header, PageLoader } from './components/layout/Layout';
import { SettingsProvider } from './core/settingsStore';
import { AccountProvider } from './hooks/useAccount';
import { ThemeProvider } from './hooks/useTheme';
import type { DrillFocus } from './lib/focus';

const TodayPage = lazy(() => import('./components/today/TodayPage'));
const TypingTest = lazy(() => import('./components/test/TypingTest'));
const TypingPractice = lazy(() => import('./components/practice/TypingPractice').then(module => ({ default: module.TypingPractice })));
const Learn = lazy(() => import('./components/learn/Learn').then(module => ({ default: module.Learn })));
const TypingGames = lazy(() => import('./components/games/TypingGames').then(module => ({ default: module.TypingGames })));
const ActivityPage = lazy(() => import('./components/account/ActivityPage'));
const ProfilePage = lazy(() => import('./components/account/ProfilePage'));
const SettingsPage = lazy(() => import('./components/settings/SettingsPanel').then(module => ({ default: module.SettingsPage })));
const LegalPage = lazy(() => import('./components/legal/LegalPages').then(module => ({ default: module.LegalPage })));

export default function App() {
  const [mode, setMode] = useState<AppMode>(modeFromLocation);
  const [game, setGame] = useState<GameRoute | null>(gameFromLocation);
  const [visit, setVisit] = useState(0);
  const [drill, setDrill] = useState<DrillFocus | null>(null);
  const current = useRef(mode), previous = useRef<AppMode>('today');
  const main = useRef<HTMLElement>(null);

  const show = useCallback((next: AppMode, nextGame: GameRoute | null) => {
    if (next !== current.current) previous.current = current.current;
    current.current = next;
    setMode(next); setGame(nextGame);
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
    const page = game ? { title: gameNames[game], description: pageMeta.games.description } : pageMeta[mode];
    document.title = `${page.title} · TypingHorse`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://typinghorse.com${mode === 'today' ? '/' : pathFor(mode, game ?? undefined)}`);
  }, [mode, game]);

  return <ThemeProvider><SettingsProvider><AccountProvider>
    <div className="app-shell">
      <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); main.current?.focus(); }}>Skip to the page</a>
      <Header mode={mode} onNavigate={navigate}/>
      <div className="app-body">
        <main id="main" ref={main} tabIndex={-1} className="app-main">
          <Suspense fallback={<PageLoader page={game ? gameNames[game] : pageMeta[mode].title}/>}>
            {mode === 'today' && <TodayPage onNavigate={navigate} onGame={navigateGame} onPractise={practise}/>}
            {mode === 'learn' && <Learn key={visit} onNavigate={navigate}/>}
            {mode === 'practice' && <TypingPractice key={visit} focus={drill} onPractise={practise}/>}
            {mode === 'test' && <TypingTest key={visit} onPractise={practise}/>}
            {mode === 'games' && <TypingGames activeGame={game} onGameSelect={navigateGame} onLibrary={leaveGame}/>}
            {mode === 'activity' && <ActivityPage onProfile={() => navigate('profile')} onPractise={practise}/>}
            {mode === 'profile' && <ProfilePage onActivity={() => navigate('activity')} onLearn={() => navigate('learn')}/>}
            {mode === 'settings' && <SettingsPage onBack={() => navigate(previous.current)}/>}
            {(mode === 'privacy' || mode === 'terms' || mode === 'support') && <LegalPage page={mode} onNavigate={navigate}/>}
          </Suspense>
        </main>
        <Footer/>
      </div>
    </div>
  </AccountProvider></SettingsProvider></ThemeProvider>;
}
