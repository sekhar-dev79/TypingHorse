import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import type { RandomTheme } from '../core/settings';
import { applyTheme, buildOwnTheme, darkThemes, defaultTheme, lightThemes, readOwnColours, resolveSavedTheme, themeKeys, themes, type OwnColours, type Theme } from '../themes/themes';

const KEY = 'typinghorse-theme', OWN = 'th-own-theme', FAVOURITES = 'th-favourite-themes';
interface ThemeContextValue {
  theme: Theme;
  themeName: string;
  /** True while no theme has been picked and the device decides. */
  followsDevice: boolean;
  setTheme: (name: string) => void;
  followDevice: () => void;
  /** Shows a theme without choosing it. Null goes back to the chosen one. */
  tryTheme: (name: string | null) => void;
  ownColours: OwnColours | null;
  saveOwn: (colours: OwnColours) => void;
  favourites: string[];
  toggleFavourite: (name: string) => void;
  /** A different theme for the next run. The chosen one comes back when this is turned off. */
  surprise: (kind: RandomTheme) => void;
}
const ThemeContext = createContext<ThemeContextValue | null>(null);
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* It still applies for this visit. */ } };
const parse = (value: string | null): unknown => { try { return JSON.parse(value ?? 'null'); } catch { return null; } };

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [ownColours, setOwnColours] = useState(() => readOwnColours(parse(read(OWN))));
  const [chosen, setChosen] = useState<string | null>(() => { const saved = read(KEY); return saved === 'own' && readOwnColours(parse(read(OWN))) ? 'own' : resolveSavedTheme(saved); });
  const [favourites, setFavourites] = useState<string[]>(() => { const saved = parse(read(FAVOURITES)); return Array.isArray(saved) ? saved.filter(name => typeof name === 'string' && themes[name]) : []; });
  const [trial, setTrial] = useState<string | null>(null);
  const [prefersDark, setPrefersDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setPrefersDark(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const own = useMemo(() => ownColours ? buildOwnTheme(ownColours) : null, [ownColours]);
  const known = useCallback((name: string | null) => name === 'own' ? own : name ? themes[name] ?? null : null, [own]);
  const picked = known(chosen) ?? themes[defaultTheme(prefersDark)]!, theme = known(trial) ?? picked, themeName = picked.name;
  useLayoutEffect(() => {
    applyTheme(theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.rail);
  }, [theme]);
  useEffect(() => write(KEY, chosen ?? 'auto'), [chosen]);
  const setTheme = useCallback((name: string) => { if (themes[name] || name === 'own') { setChosen(name); setTrial(null); } }, []);
  const followDevice = useCallback(() => { setChosen(null); setTrial(null); }, []);
  const saveOwn = useCallback((colours: OwnColours) => { setOwnColours(colours); write(OWN, JSON.stringify(colours)); setChosen('own'); setTrial(null); }, []);
  const toggleFavourite = useCallback((name: string) => setFavourites(list => { const next = list.includes(name) ? list.filter(item => item !== name) : [...list, name]; write(FAVOURITES, JSON.stringify(next)); return next; }), []);
  const surprise = useCallback((kind: RandomTheme) => {
    if (kind === 'off') { setTrial(null); return; }
    const pool = kind === 'light' ? lightThemes : kind === 'dark' ? darkThemes : kind === 'favourites' && favourites.length > 1 ? favourites : themeKeys;
    setTrial(now => { const other = pool.filter(name => name !== (now ?? themeName)); return other[Math.floor(Math.random() * other.length)] ?? null; });
  }, [favourites, themeName]);
  const value = useMemo(() => ({ theme, themeName, followsDevice: chosen === null, setTheme, followDevice, tryTheme: setTrial, ownColours, saveOwn, favourites, toggleFavourite, surprise }), [theme, themeName, chosen, setTheme, followDevice, ownColours, saveOwn, favourites, toggleFavourite, surprise]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
