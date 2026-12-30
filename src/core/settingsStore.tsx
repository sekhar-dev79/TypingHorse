import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';

export type Difficulty = 'normal' | 'expert' | 'master';
export type StopOnError = 'off' | 'letter' | 'word';
export type ConfidenceMode = 'off' | 'on' | 'max';
export type CaretStyle = 'keycap' | 'line' | 'block' | 'underline' | 'outline';
export type CaretSmoothness = 'off' | 'normal' | 'medium' | 'high';
export type IndicateTypos = 'off' | 'below' | 'replace';
export type LiveStatsStyle = 'text' | 'mini' | 'hidden';
export type TypingFont = 'mono' | 'sans' | 'typewriter' | 'system';
export type Pace = 'off' | 'best' | 'target';

// The stored names stay as they were, so saved settings and past results keep their meaning.
export interface Settings {
  visibleLines: number;
  lineHeight: number;
  fontSize: number;
  fontFamily: TypingFont;
  highlightWord: boolean;
  /** Fades typed text instead of colouring it. */
  flipTestColors: boolean;
  indicateTypos: IndicateTypos;
  caretStyle: CaretStyle;
  caretSmoothness: CaretSmoothness;
  smoothLineScroll: boolean;
  focusHint: boolean;
  showTrack: boolean;
  liveStatsStyle: LiveStatsStyle;

  pace: Pace;
  paceTarget: number;

  difficulty: Difficulty;
  blindMode: boolean;
  stopOnError: StopOnError;
  confidenceMode: ConfidenceMode;
  freedomMode: boolean;
  quickEnd: boolean;
  /** Zero turns a limit off. */
  minSpeed: number;
  minAccuracy: number;

  soundOnClick: boolean;
  soundOnError: boolean;
  soundVolume: number;
}

export const defaultSettings: Settings = {
  visibleLines: 4, lineHeight: 1.9, fontSize: 1.5, fontFamily: 'mono', highlightWord: true, flipTestColors: false, indicateTypos: 'off',
  caretStyle: 'keycap', caretSmoothness: 'normal', smoothLineScroll: true, focusHint: true, showTrack: true, liveStatsStyle: 'text',
  pace: 'off', paceTarget: 40,
  difficulty: 'normal', blindMode: false, stopOnError: 'off', confidenceMode: 'off', freedomMode: false, quickEnd: false, minSpeed: 0, minAccuracy: 0,
  soundOnClick: false, soundOnError: false, soundVolume: 0.5,
};

const KEY = 'typinghorse-settings';
const VERSION = 2;
/** The look changed with version 2. Rules and sounds that someone chose earlier are kept. */
const refreshed = ['visibleLines', 'lineHeight', 'fontSize', 'fontFamily', 'highlightWord', 'flipTestColors', 'caretStyle', 'caretSmoothness', 'liveStatsStyle'] as const;

export function readSettings(stored: string | null): Settings {
  if (!stored) return defaultSettings;
  try {
    const saved: unknown = JSON.parse(stored);
    if (!saved || typeof saved !== 'object') return defaultSettings;
    const values = { ...(saved as Record<string, unknown>) };
    if (values.version !== VERSION) for (const name of refreshed) delete values[name];
    // Anything missing, unknown or of the wrong type falls back to the default.
    return Object.fromEntries(Object.entries(defaultSettings).map(([name, fallback]) => [name, typeof values[name] === typeof fallback ? values[name] : fallback])) as unknown as Settings;
  } catch { return defaultSettings; }
}

const fonts: Record<TypingFont, string> = {
  mono: "'Atkinson Hyperlegible Mono Variable', ui-monospace, monospace",
  sans: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif",
  typewriter: "'Courier Prime', 'Courier New', monospace",
  system: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};
export const typingFont = (font: TypingFont) => fonts[font] ?? fonts.mono;

interface SettingsContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
}
const SettingsContext = createContext<SettingsContextValue | null>(null);
const reduce = (state: Settings, patch: Partial<Settings> | null): Settings => patch ? { ...state, ...patch } : defaultSettings;

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, dispatch] = useReducer(reduce, null, () => { try { return readSettings(localStorage.getItem(KEY)); } catch { return defaultSettings; } });
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...settings, version: VERSION })); } catch { /* Settings still apply for this visit. */ }
  }, [settings]);
  useEffect(() => { document.documentElement.style.setProperty('--typing-font', typingFont(settings.fontFamily)); }, [settings.fontFamily]);
  const updateSettings = useCallback((patch: Partial<Settings>) => dispatch(patch), []);
  const resetSettings = useCallback(() => dispatch(null), []);
  const value = useMemo(() => ({ settings, updateSettings, resetSettings }), [settings, updateSettings, resetSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}
