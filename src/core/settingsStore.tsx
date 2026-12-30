import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { cleanSettings, defaultSettings, readSettings, SETTINGS_VERSION, type Settings, type TypingFont } from './settings';

export * from './settings';

const KEY = 'typinghorse-settings';

const fonts: Record<Exclude<TypingFont, 'own'>, string> = {
  mono: "'Atkinson Hyperlegible Mono Variable', ui-monospace, monospace",
  sans: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif",
  typewriter: "'Courier Prime', 'Courier New', monospace",
  system: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  jetbrains: "'JetBrains Mono Variable', ui-monospace, monospace",
  lexend: "'Lexend Variable', system-ui, sans-serif",
  dyslexic: "'OpenDyslexic', system-ui, sans-serif",
  comic: "'Comic Neue', 'Comic Sans MS', cursive",
  book: "'Literata Variable', Georgia, serif",
};
/** These arrive only when someone picks them. */
const downloads: Partial<Record<TypingFont, () => Promise<unknown>>> = {
  jetbrains: () => import('@fontsource-variable/jetbrains-mono/wght.css'),
  lexend: () => import('@fontsource-variable/lexend/wght.css'),
  dyslexic: () => import('@fontsource/opendyslexic/400.css'),
  comic: () => import('@fontsource/comic-neue/400.css'),
  book: () => import('@fontsource-variable/literata/wght.css'),
};
/** The font to type in. A name typed by hand is quoted, so it cannot carry any other style with it. */
export const typingFont = ({ fontFamily, ownFont }: Pick<Settings, 'fontFamily' | 'ownFont'>) =>
  fontFamily !== 'own' ? fonts[fontFamily] ?? fonts.mono : ownFont.trim() ? `"${ownFont.replace(/["\\;{}]/g, '').trim()}", ${fonts.mono}` : fonts.mono;

interface SettingsContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  /** Replaces everything, for a saved set or an imported file. */
  loadSettings: (saved: unknown) => void;
}
const SettingsContext = createContext<SettingsContextValue | null>(null);
const reduce = (state: Settings, patch: Partial<Settings> | null): Settings => patch ? { ...state, ...patch } : defaultSettings;

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, dispatch] = useReducer(reduce, null, () => { try { return readSettings(localStorage.getItem(KEY)); } catch { return defaultSettings; } });
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...settings, version: SETTINGS_VERSION })); } catch { /* Settings still apply for this visit. */ }
  }, [settings]);
  useEffect(() => {
    document.documentElement.style.setProperty('--typing-font', typingFont({ fontFamily: settings.fontFamily, ownFont: settings.ownFont }));
    downloads[settings.fontFamily]?.().catch(() => { /* The fallback font is already in place. */ });
  }, [settings.fontFamily, settings.ownFont]);
  const updateSettings = useCallback((patch: Partial<Settings>) => dispatch(patch), []);
  const resetSettings = useCallback(() => dispatch(null), []);
  const loadSettings = useCallback((saved: unknown) => dispatch(cleanSettings(saved)), []);
  const value = useMemo(() => ({ settings, updateSettings, resetSettings, loadSettings }), [settings, updateSettings, resetSettings, loadSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}
