import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { applyTheme, defaultTheme, resolveSavedTheme, themes, type Theme } from '../themes/themes';

const KEY = 'typinghorse-theme';
interface ThemeContextValue {
  theme: Theme;
  themeName: string;
  /** True while no theme has been picked and the device decides. */
  followsDevice: boolean;
  setTheme: (name: string) => void;
  followDevice: () => void;
}
const ThemeContext = createContext<ThemeContextValue | null>(null);
const readSaved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<string | null>(() => resolveSavedTheme(readSaved()));
  const [prefersDark, setPrefersDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setPrefersDark(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const themeName = chosen ?? defaultTheme(prefersDark);
  const theme = themes[themeName]!;
  useLayoutEffect(() => {
    applyTheme(theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.rail);
    try { localStorage.setItem(KEY, chosen ?? 'auto'); } catch { /* The theme still applies for this visit. */ }
  }, [theme, chosen]);
  const setTheme = useCallback((name: string) => { if (themes[name]) setChosen(name); }, []);
  const followDevice = useCallback(() => setChosen(null), []);
  const value = useMemo(() => ({ theme, themeName, followsDevice: chosen === null, setTheme, followDevice }), [theme, themeName, chosen, setTheme, followDevice]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
