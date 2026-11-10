import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";

// ─── Settings Types ───────────────────────────────────────────────────────

export type Difficulty = "normal" | "expert" | "master";
export type StopOnError = "off" | "letter" | "word";
export type ConfidenceMode = "off" | "on" | "max";
export type CaretStyle = "line" | "block" | "underline" | "outline";
export type CaretSmoothness = "off" | "normal" | "medium" | "high";
export type IndicateTypos = "off" | "below" | "replace";
export type TapeMode = "off" | "word" | "letter";
export type LiveStatsStyle = "text" | "mini" | "hidden";

export interface Settings {
  density: 'auto' | 'compact' | 'comfortable';
  visibleLines: number;
  lineHeight: number;
  fontFamily: 'mono' | 'system';
  focusHint: boolean;
  highlightWord: boolean;
  // Behavior
  difficulty: Difficulty;
  blindMode: boolean;
  stopOnError: StopOnError;
  confidenceMode: ConfidenceMode;
  quickEnd: boolean;
  freedomMode: boolean;
  smoothLineScroll: boolean;

  // Sound
  soundOnClick: boolean;
  soundOnError: boolean;
  soundVolume: number;

  // Appearance
  caretStyle: CaretStyle;
  caretSmoothness: CaretSmoothness;
  fontSize: number;
  flipTestColors: boolean;
  indicateTypos: IndicateTypos;
  tapeMode: TapeMode;
  tapeMargin: number;

  // Live Stats
  liveStatsStyle: LiveStatsStyle;
  liveStatsOpacity: number;

  // Thresholds
  minSpeed: number; // 0 = disabled
  minAccuracy: number; // 0 = disabled
}

export const defaultSettings: Settings = {
  density: 'auto', visibleLines: 3, lineHeight: 1.6, fontFamily: 'mono', focusHint: true, highlightWord: false,
  difficulty: "normal",
  blindMode: false,
  stopOnError: "off",
  confidenceMode: "off",
  quickEnd: false,
  freedomMode: false,
  smoothLineScroll: true,

  soundOnClick: false,
  soundOnError: false,
  soundVolume: 0.5,

  caretStyle: "line",
  caretSmoothness: "medium",
  fontSize: 2,
  flipTestColors: false,
  indicateTypos: "off",
  tapeMode: "off",
  tapeMargin: 50,

  liveStatsStyle: "text",
  liveStatsOpacity: 1,

  minSpeed: 0,
  minAccuracy: 0,
};

// ─── Local Storage Initialization ─────────────────────────────────────────

const STORAGE_KEY = "typinghorse-settings";

function initSettings(initialState: Settings): Settings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      // Merge stored settings with defaults so new settings get added safely
      return { ...initialState, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.error("Failed to load settings from localStorage", error);
  }
  return initialState;
}

// ─── Reducer ──────────────────────────────────────────────────────────────

type SettingsAction =
  | {
      type: "UPDATE";
      payload: Partial<Settings>;
    }
  | {
      type: "RESET";
    };

function settingsReducer(state: Settings, action: SettingsAction): Settings {
  switch (action.type) {
    case "UPDATE":
      return { ...state, ...action.payload };
    case "RESET":
      return defaultSettings;
    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────

interface SettingsContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  // Pass initSettings to useReducer to safely load from local storage on mount
  const [settings, dispatch] = useReducer(
    settingsReducer,
    defaultSettings,
    initSettings,
  );

  // Automatically save to local storage whenever settings change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
    }
  }, [settings]);

  useEffect(() => { document.documentElement.dataset.density = settings.density; }, [settings.density]);

  const updateSettings = (patch: Partial<Settings>) => {
    dispatch({ type: "UPDATE", payload: patch });
  };

  const resetSettings = () => {
    dispatch({ type: "RESET" });
  };

  return (
    <SettingsContext.Provider
      value={{ settings, updateSettings, resetSettings }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within SettingsProvider");
  }
  return ctx;
}
