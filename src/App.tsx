import { useAttemptRecorder } from './hooks/useAttemptRecorder';
import { AccountProvider } from "./hooks/useAccount";
import { VocabularyTest } from "./components/settings/VocabularyTest";
import { RotateCcw } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Footer, Header, PageLoader } from "./components/layout/Layout";
import { ModeBar, SessionContext } from "./components/settings/SessionControls";
import { LiveStats } from "./components/stats/LiveStats";
import { TypingDisplay } from "./components/typing/TypingDisplay";
import { SettingsProvider, useSettings } from "./core/settingsStore";
import type { EngineConfig } from "./core/TypingEngine";
import { ThemeProvider } from "./hooks/useTheme";
import { useTimer } from "./hooks/useTimer";
import type { TestMode } from "./hooks/useTypingEngine";
import { useTypingEngine } from "./hooks/useTypingEngine";
import type { TextType } from "./utils/wordGenerator";

const ProfilePage = lazy(() => import('./components/account/ProfilePage'));
const ActivityPage = lazy(() => import('./components/account/ActivityPage'));
const TypingGames = lazy(() => import('./components/games/TypingGames').then(module => ({ default: module.TypingGames })));
const Learn = lazy(() => import('./components/learn/Learn').then(module => ({ default: module.Learn })));
const TypingPractice = lazy(() => import('./components/practice/TypingPractice').then(module => ({ default: module.TypingPractice })));
const ResultScreen = lazy(() => import('./components/results/ResultScreen').then(module => ({ default: module.ResultScreen })));
const FailScreen = lazy(() => import('./components/results/FailScreen').then(module => ({ default: module.FailScreen })));
const SettingsPage = lazy(() => import('./components/settings/SettingsPanel').then(module => ({ default: module.SettingsPage })));
const LegalPage = lazy(() => import('./components/legal/LegalPages').then(module => ({ default: module.LegalPage })));
export type AppMode = "test" | "practice" | "games" | "learn" | "activity" | "profile" | "settings" | "privacy" | "terms" | "support";
const appModes: AppMode[] = ["test", "practice", "games", "learn", "activity", "profile", "settings", "privacy", "terms", "support"];
const gameRoutes = ["reflex", "race", "kingdom", "rhythm", "proofreader", "vault", "garden", "dispatch"] as const;
type GameRoute = typeof gameRoutes[number];
const gamePageLabels: Record<GameRoute, string> = { reflex: 'Orbit Arena', race: 'Typing Race', kingdom: 'Kingdom Trail', rhythm: 'Rhythm Trail', proofreader: 'Proofreader', vault: 'Code Vault', garden: 'Key Garden', dispatch: 'Dispatch Desk' };
function modeFromLocation(): AppMode {
  if (/^#race=[A-F0-9]{12}$/i.test(window.location.hash)) return "games";
  const segments = window.location.pathname.split("/").filter(Boolean);
  if (segments.includes("games")) return "games";
  const candidate = segments[segments.length - 1] as AppMode | undefined;
  if (candidate && appModes.includes(candidate)) return candidate;
  return (localStorage.getItem("th-appMode") as AppMode) || "test";
}
function gameFromLocation(): GameRoute | null {
  if (/^#race=[A-F0-9]{12}$/i.test(window.location.hash)) return "race";
  const segments = window.location.pathname.split("/").filter(Boolean);
  const gameIndex = segments.lastIndexOf("games");
  const candidate = segments[gameIndex + 1];
  return gameRoutes.includes(candidate as GameRoute) ? candidate as GameRoute : null;
}

function TypingTest({ pool, vocabulary }: { pool: readonly string[]; vocabulary: string }) {
  const { settings } = useSettings();

  // ─── Local Storage Initialization for Mode Bar ──────────────────────────
  const [testMode, setTestMode] = useState<TestMode>(() => {
    return (localStorage.getItem("th-testMode") as TestMode) || "time";
  });
  const [duration, setDuration] = useState<number>(() => {
    const stored = localStorage.getItem("th-duration");
    return stored ? parseInt(stored, 10) : 30;
  });
  const [wordCount, setWordCount] = useState<number>(() => {
    const stored = localStorage.getItem("th-wordCount");
    return stored ? parseInt(stored, 10) : 25;
  });
  const [textType, setTextType] = useState<TextType>(() => {
    return (localStorage.getItem("th-textType") as TextType) || "words";
  });

  // Save to local storage whenever they change
  useEffect(() => localStorage.setItem("th-testMode", testMode), [testMode]);
  useEffect(
    () => localStorage.setItem("th-duration", duration.toString()),
    [duration],
  );
  useEffect(
    () => localStorage.setItem("th-wordCount", wordCount.toString()),
    [wordCount],
  );
  useEffect(() => localStorage.setItem("th-textType", textType), [textType]);
  // ────────────────────────────────────────────────────────────────────────

  const testModeRef = useRef(testMode);
  const durationRef = useRef(duration);
  const wordCountRef = useRef(wordCount);
  const textTypeRef = useRef(textType);

  testModeRef.current = testMode;
  durationRef.current = duration;
  wordCountRef.current = wordCount;
  textTypeRef.current = textType;

  // Build engine config from settings
  const engineConfig: Partial<EngineConfig> = useMemo(
    () => ({
      difficulty: settings.difficulty,
      stopOnError: settings.stopOnError,
      confidenceMode: settings.confidenceMode,
      quickEnd: settings.quickEnd,
      freedomMode: settings.freedomMode,
      blindMode: settings.blindMode,
      minSpeed: settings.minSpeed,
      minAccuracy: settings.minAccuracy,
    }),
    [
      settings.difficulty,
      settings.stopOnError,
      settings.confidenceMode,
      settings.quickEnd,
      settings.freedomMode,
      settings.blindMode,
      settings.minSpeed,
      settings.minAccuracy,
    ],
  );

  const { state, processKey, restart } = useTypingEngine(
    duration,
    wordCount,
    textType,
    testMode,
    engineConfig,
    pool,
  );

  const handleTimerFinish = useCallback(() => {}, []);

  const { timeLeft, startTimer, resetTimer } = useTimer(
    testMode === "time" ? duration : 9999,
    handleTimerFinish,
  );

  useEffect(() => {
    if (state.isStarted && !state.isFinished && !state.isFailed) {
      startTimer();
    }
  }, [state.isStarted, state.isFinished, state.isFailed, startTimer]);

  const doRestart = useCallback(
    (overrides?: {
      testMode?: TestMode;
      duration?: number;
      wordCount?: number;
      textType?: TextType;
    }) => {
      const m = overrides?.testMode ?? testModeRef.current;
      const d = overrides?.duration ?? durationRef.current;
      const w = overrides?.wordCount ?? wordCountRef.current;
      const tt = overrides?.textType ?? textTypeRef.current;

      restart({ duration: d, wordCount: w, textType: tt, testMode: m });
      resetTimer(m === "time" ? d : 9999);
    },
    [restart, resetTimer],
  );

  const handleTestModeChange = useCallback(
    (mode: TestMode) => {
      setTestMode(mode);
      testModeRef.current = mode;
      doRestart({ testMode: mode });
    },
    [doRestart],
  );

  const handleDurationChange = useCallback(
    (d: number) => {
      setDuration(d);
      durationRef.current = d;
      doRestart({ duration: d });
    },
    [doRestart],
  );

  const handleWordCountChange = useCallback(
    (w: number) => {
      setWordCount(w);
      wordCountRef.current = w;
      doRestart({ wordCount: w });
    },
    [doRestart],
  );

  const handleTextTypeChange = useCallback(
    (tt: TextType) => {
      setTextType(tt);
      textTypeRef.current = tt;
      doRestart({ textType: tt });
    },
    [doRestart],
  );

  const modeLabel = testMode === "time" ? `${duration}s` : `${wordCount} words`;
  const textLabel =
    textType === "words"
      ? ""
      : textType === "numbers"
        ? " · numbers"
        : textType === "alphanumeric"
          ? " · alpha-numeric"
          : " · punctuation";

  const diffBadge =
    settings.difficulty !== "normal" ? settings.difficulty : null;
  const configuration = { ...engineConfig, vocabulary, testMode, duration: testMode === 'time' ? duration : null, wordCount: testMode === 'words' ? wordCount : null, textType };
  const recordedId = useAttemptRecorder(state, 'test', vocabulary + ' · ' + modeLabel + textLabel, { configuration, settings });

  return (
    <>
      {/* ─── HUD AREA (Stable Height to prevent jumps) ──────────────── */}
      {/*  Hide the entire HUD wrapper when the test is over */}
        {!state.isFinished && !state.isFailed && (
          <div className="typing-hud w-full min-h-40 relative" data-started={state.isStarted}>
            {/* ModeBar: Only visible when idle */}
              <div className="typing-controls py-4" aria-hidden={state.isStarted}>
                <ModeBar
                  testMode={testMode}
                  duration={duration}
                  wordCount={wordCount}
                  textType={textType}
                  onTestModeChange={handleTestModeChange}
                  onDurationChange={handleDurationChange}
                  onWordCountChange={handleWordCountChange}
                  onTextTypeChange={handleTextTypeChange}
                  disabled={state.isStarted}
                />
              </div>

            {/* Difficulty Badge */}
            {diffBadge && !state.isStarted && (
              <div className="absolute bottom-0 animate-fade-in-up">
                <span
                  className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border ${
                    diffBadge === "master"
                      ? "bg-(--th-incorrect)/10 text-(--th-incorrect) border-(--th-incorrect)/20"
                      : "bg-(--th-accent)/10 text-(--th-accent) border-(--th-accent)/20"
                  }`}
                >
                  {diffBadge} Mode Active
                </span>
              </div>
            )}

            {/* Live Stats */}
            <LiveStats
              state={state}
              timeLeft={timeLeft}
              testMode={testMode}
              totalWords={testMode === "words" ? wordCount : 0}
            />
          </div>
        )}

        {!state.isFinished && !state.isFailed && <SessionContext vocabulary={vocabulary} format={modeLabel} textType={textType}/>}
        {/* ─── TYPING ARENA ─────────────────────────────────────────── */}
        <div className="w-full mt-0 flex flex-col gap-8">
          {state.isFailed ? (
            <FailScreen managed state={state} configuration={configuration} onRestart={doRestart} modeLabel={`${vocabulary} · ${modeLabel}${textLabel}`} />
          ) : state.isFinished ? (
            <ResultScreen managed sessionId={recordedId}
              state={state}
              configuration={configuration}
              modeLabel={vocabulary + " · " + modeLabel + textLabel}
              onRestart={() => doRestart()}
            />
          ) : (
            <div className="w-full flex flex-col gap-8">
              <TypingDisplay
                state={state}
                processKey={processKey}
                onQuickRestart={() => doRestart()}
                settings={settings}
              />

              {/* Contextual Restart Hint */}
              <div className="flex justify-center h-6">
                {state.isStarted ? (
                  <button
                    onClick={() => doRestart()}
                    className="flex items-center gap-2 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest text-(--th-text-muted) hover:text-(--th-text-primary) hover:bg-(--th-surface) transition-all"
                  >
                    <RotateCcw size={12} /> Restart (Esc / Tab)
                  </button>
                ) : (
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-(--th-text-muted) animate-pulse-soft">
                    Press any key to begin
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
    </>
  );
}

export default function App() {
  const [testSession, setTestSession] = useState(0);
  const [appMode, setAppMode] = useState<AppMode>(modeFromLocation);
  const [activeGame, setActiveGame] = useState<GameRoute | null>(gameFromLocation);
  const appModeRef = useRef(appMode);
  const previousModeRef = useRef<AppMode>('test');

  const navigate = useCallback((mode: AppMode, replace = false) => {
    if (mode !== appModeRef.current) previousModeRef.current = appModeRef.current;
    const nextPath = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${mode}` || `/${mode}`;
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history[replace ? "replaceState" : "pushState"]({ mode }, "", nextPath);
    }
    appModeRef.current = mode;
    setAppMode(mode);
    setActiveGame(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const navigateGame = useCallback((gameId: string) => {
    if (!gameRoutes.includes(gameId as GameRoute)) return;
    const game = gameId as GameRoute;
    const base = import.meta.env.BASE_URL.replace(/\/$/, "");
    const nextPath = `${base}/games/${game}`;
    if (window.location.pathname !== nextPath) window.history.pushState({ mode: "games", game }, "", nextPath);
    if (appModeRef.current !== "games") previousModeRef.current = appModeRef.current;
    appModeRef.current = "games";
    setAppMode("games");
    setActiveGame(game);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const returnToGameLibrary = useCallback(() => {
    if (window.location.pathname.includes("/games/") && window.history.state?.game) {
      window.history.back();
      return;
    }
    navigate("games", true);
  }, [navigate]);

  useEffect(() => {
    localStorage.setItem("th-appMode", appMode);
  }, [appMode]);
  useEffect(() => {
    const restore = () => {
      const restored = modeFromLocation();
      if (restored !== appModeRef.current) previousModeRef.current = appModeRef.current;
      appModeRef.current = restored;
      setAppMode(restored);
      setActiveGame(gameFromLocation());
    };
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    if (window.location.pathname === import.meta.env.BASE_URL.replace(/\/$/, "") || window.location.pathname === "/") navigate(modeFromLocation(), true);
    return () => { window.removeEventListener("popstate", restore); window.removeEventListener("hashchange", restore); };
  }, [navigate]);
  const goHome = () => {
    navigate('test');
    setTestSession(value => value + 1);
  };
  const loadingPage = appMode === 'games' && activeGame ? gamePageLabels[activeGame] : ({ test: 'Typing test', practice: 'Practice', learn: 'Learning', games: 'Games', activity: 'Activity', profile: 'Profile', settings: 'Settings', privacy: 'Privacy', terms: 'Terms', support: 'Support & feedback' } satisfies Record<AppMode, string>)[appMode];

  return (
    <ThemeProvider>
      <SettingsProvider>
      <AccountProvider>
        <div className="app-shell min-h-screen flex flex-col bg-(--th-background) transition-colors duration-300">
          <Header onProfile={() => navigate('profile')} onHome={goHome} onSettings={() => navigate('settings')} onActivity={() => navigate('activity')}>
            <nav className="main-nav" aria-label="Main navigation">
              {(["test", "learn", "practice", "games", "activity"] as AppMode[]).map(mode => <button key={mode} aria-current={appMode === mode ? "page" : undefined} onClick={() => mode === 'test' ? goHome() : navigate(mode)} className={appMode === mode ? "active" : ""}>{mode}</button>)}
            </nav>
          </Header>

          <main className="flex-1 flex flex-col items-center w-full max-w-5xl mx-auto px-6 sm:px-10">
            <Suspense fallback={<PageLoader page={loadingPage}/> }>
            {appMode === "test" && <VocabularyTest key={testSession}>{(pool, label) => <TypingTest pool={pool} vocabulary={label} />}</VocabularyTest>}
            {appMode === "learn" && <Learn onProfile={() => navigate('profile')} />}
            {appMode === "practice" && <VocabularyTest practice>{(pool, label) => <TypingPractice pool={pool} vocabulary={label} />}</VocabularyTest>}
            {appMode === "games" && <TypingGames activeGame={activeGame} onGameSelect={navigateGame} onLibrary={returnToGameLibrary} />}
            {appMode === "activity" && <ActivityPage onProfile={() => navigate('profile')} />}
            {appMode === 'profile' && <ProfilePage onActivity={() => navigate('activity')} onLearn={() => navigate('learn')}/>}
            {appMode === 'settings' && <SettingsPage onBack={() => navigate(previousModeRef.current)} />}
            {(appMode === 'privacy' || appMode === 'terms' || appMode === 'support') && <LegalPage page={appMode} onNavigate={navigate} />}
            </Suspense>
          </main>

          <Footer />
        </div>
      </AccountProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

