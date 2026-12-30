import type { LayoutId } from './layouts';

export type Difficulty = 'normal' | 'expert' | 'master';
export type StopOnError = 'off' | 'letter' | 'word';
export type DeleteOnError = 'off' | 'letter' | 'word';
export type ConfidenceMode = 'off' | 'on' | 'max';
export type CaretStyle = 'keycap' | 'line' | 'block' | 'underline' | 'outline' | 'none';
export type CaretSmoothness = 'off' | 'normal' | 'medium' | 'high';
export type IndicateTypos = 'off' | 'below' | 'replace' | 'both';
export type LiveStatsStyle = 'text' | 'mini' | 'hidden';
export type TypingFont = 'mono' | 'sans' | 'typewriter' | 'system' | 'jetbrains' | 'lexend' | 'dyslexic' | 'comic' | 'book' | 'own';
export type Pace = 'off' | 'best' | 'average' | 'last' | 'today' | 'target';
export type RunLayout = 'wide' | 'side' | 'focus';
export type MenuState = 'auto' | 'open' | 'slim' | 'hidden';
export type TypedEffect = 'keep' | 'fade' | 'hide' | 'dots';
export type ScrollStyle = 'lines' | 'letter' | 'word';
export type KeyboardView = 'off' | 'next' | 'press' | 'still';
export type SpeedUnit = 'wpm' | 'cpm' | 'wps' | 'cps' | 'wph';
export type RestartKey = 'both' | 'esc' | 'tab' | 'enter' | 'off';
export type RandomTheme = 'off' | 'any' | 'light' | 'dark' | 'favourites';
export type ClickSound = 'off' | 'soft' | 'thock' | 'clicky' | 'typewriter' | 'hoof' | 'pop' | 'bubble' | 'wood' | 'marimba' | 'piano' | 'harp' | 'chip' | 'drum' | 'beep';
export type Scenery = 'auto' | 'best' | 'light';
export type ErrorSound = 'off' | 'low' | 'thud' | 'buzz' | 'knock' | 'glass';

// The stored names stay as they were, so saved settings and past results keep their meaning.
export interface Settings {
  // The typing screen
  layout: RunLayout;
  menu: MenuState;
  /** The options panel in the side layout. */
  sidePanel: boolean;
  keyboardView: KeyboardView;
  /** The letters on the keys. With `remap` on, a standard keyboard types as if it had them. */
  keyLayout: LayoutId;
  remap: boolean;
  keyTips: boolean;
  capsWarning: boolean;
  focusHint: boolean;
  showTrack: boolean;
  showRecord: boolean;

  // Text
  visibleLines: number;
  showAllLines: boolean;
  lineHeight: number;
  fontSize: number;
  fontFamily: TypingFont;
  /** The name of a font installed on this device. */
  ownFont: string;
  /** Longest line in letters. Zero uses all the room there is. */
  textWidth: number;
  highlightWord: boolean;
  /** How many words after the current one are marked as well. */
  lookAhead: number;
  typedEffect: TypedEffect;
  colourful: boolean;
  indicateTypos: IndicateTypos;
  hideExtra: boolean;
  scrollStyle: ScrollStyle;
  /** Where the cursor stands when the text runs on one line, in percent from the left. */
  scrollMargin: number;
  smoothLineScroll: boolean;

  // Cursor and pace
  caretStyle: CaretStyle;
  caretSmoothness: CaretSmoothness;
  pace: Pace;
  paceTarget: number;
  paceInText: boolean;
  /** Typing the same text again is a race against the run before. */
  raceRepeat: boolean;

  // Numbers
  liveStatsStyle: LiveStatsStyle;
  showSpeed: boolean;
  showAccuracy: boolean;
  showBurst: boolean;
  showProgress: boolean;
  statsOpacity: number;
  speedUnit: SpeedUnit;
  decimals: boolean;
  chartFromZero: boolean;
  openReplay: boolean;

  // Rules
  difficulty: Difficulty;
  blindMode: boolean;
  stopOnError: StopOnError;
  deleteOnError: DeleteOnError;
  confidenceMode: ConfidenceMode;
  freedomMode: boolean;
  strictSpace: boolean;
  oppositeShift: boolean;
  quickEnd: boolean;
  /** Zero turns a limit off. */
  minSpeed: number;
  minAccuracy: number;
  minBurst: number;
  restartKey: RestartKey;
  keepText: boolean;
  plainLetters: boolean;
  britishSpelling: boolean;

  // Sound
  clickSound: ClickSound;
  errorSound: ErrorSound;
  soundVolume: number;
  /** Seconds before the end of a timed run. Zero is silent. */
  timeWarning: number;

  // 3D games
  gameSounds: boolean;
  scenery: Scenery;

  // Look
  randomTheme: RandomTheme;
  wallpaperFit: 'cover' | 'contain' | 'tile';
  wallpaperDim: number;
  wallpaperBlur: number;
  /** A name saved with every run, such as "new keyboard". */
  runLabel: string;
}

export const defaultSettings: Settings = {
  layout: 'wide', menu: 'auto', sidePanel: true, keyboardView: 'off', keyLayout: 'qwerty', remap: false, keyTips: true, capsWarning: true, focusHint: true, showTrack: true, showRecord: true,
  visibleLines: 4, showAllLines: false, lineHeight: 1.9, fontSize: 1.5, fontFamily: 'mono', ownFont: '', textWidth: 0, highlightWord: true, lookAhead: 0, typedEffect: 'keep', colourful: false,
  indicateTypos: 'off', hideExtra: false, scrollStyle: 'lines', scrollMargin: 40, smoothLineScroll: true,
  caretStyle: 'keycap', caretSmoothness: 'normal', pace: 'off', paceTarget: 40, paceInText: true, raceRepeat: true,
  liveStatsStyle: 'text', showSpeed: true, showAccuracy: true, showBurst: false, showProgress: true, statsOpacity: 1, speedUnit: 'wpm', decimals: false, chartFromZero: true, openReplay: false,
  difficulty: 'normal', blindMode: false, stopOnError: 'off', deleteOnError: 'off', confidenceMode: 'off', freedomMode: false, strictSpace: false, oppositeShift: false, quickEnd: false,
  minSpeed: 0, minAccuracy: 0, minBurst: 0, restartKey: 'both', keepText: false, plainLetters: false, britishSpelling: false,
  clickSound: 'off', errorSound: 'off', soundVolume: 0.5, timeWarning: 0, gameSounds: true, scenery: 'auto',
  randomTheme: 'off', wallpaperFit: 'cover', wallpaperDim: 75, wallpaperBlur: 0, runLabel: '',
};

/** Every choice a setting can hold. Anything else in storage or in an imported file is ignored. */
export const settingChoices: { [K in keyof Settings]?: readonly Settings[K][] } = {
  layout: ['wide', 'side', 'focus'], menu: ['auto', 'open', 'slim', 'hidden'], keyboardView: ['off', 'next', 'press', 'still'], keyLayout: ['qwerty', 'dvorak', 'colemak', 'colemakdh', 'workman', 'azerty', 'qwertz'],
  fontFamily: ['mono', 'sans', 'typewriter', 'system', 'jetbrains', 'lexend', 'dyslexic', 'comic', 'book', 'own'], typedEffect: ['keep', 'fade', 'hide', 'dots'], indicateTypos: ['off', 'below', 'replace', 'both'],
  scrollStyle: ['lines', 'letter', 'word'], caretStyle: ['keycap', 'line', 'block', 'underline', 'outline', 'none'], caretSmoothness: ['off', 'normal', 'medium', 'high'], pace: ['off', 'best', 'average', 'last', 'today', 'target'],
  liveStatsStyle: ['text', 'mini', 'hidden'], speedUnit: ['wpm', 'cpm', 'wps', 'cps', 'wph'], difficulty: ['normal', 'expert', 'master'], stopOnError: ['off', 'letter', 'word'], deleteOnError: ['off', 'letter', 'word'], confidenceMode: ['off', 'on', 'max'],
  restartKey: ['both', 'esc', 'tab', 'enter', 'off'], clickSound: ['off', 'soft', 'thock', 'clicky', 'typewriter', 'hoof', 'pop', 'bubble', 'wood', 'marimba', 'piano', 'harp', 'chip', 'drum', 'beep'], errorSound: ['off', 'low', 'thud', 'buzz', 'knock', 'glass'],
  randomTheme: ['off', 'any', 'light', 'dark', 'favourites'], scenery: ['auto', 'best', 'light'], wallpaperFit: ['cover', 'contain', 'tile'],
};
export const settingRange: { [K in keyof Settings]?: readonly [number, number] } = {
  visibleLines: [1, 8], lineHeight: [1.2, 3], fontSize: [.75, 4], textWidth: [0, 140], lookAhead: [0, 3], scrollMargin: [10, 75], paceTarget: [5, 300], statsOpacity: [.25, 1],
  minSpeed: [0, 300], minAccuracy: [0, 100], minBurst: [0, 300], soundVolume: [0, 1], timeWarning: [0, 30], wallpaperDim: [30, 95], wallpaperBlur: [0, 30],
};

export const SETTINGS_VERSION = 3;
/** The look changed with version 2. Rules and sounds that someone chose earlier are kept. */
const refreshed = ['visibleLines', 'lineHeight', 'fontSize', 'fontFamily', 'highlightWord', 'flipTestColors', 'caretStyle', 'caretSmoothness', 'liveStatsStyle'];

/** Takes what was saved, or what someone imports, and keeps only what makes sense. */
export function cleanSettings(saved: unknown): Settings {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaultSettings;
  const values = { ...(saved as Record<string, unknown>) }, version = typeof values.version === 'number' ? values.version : 1;
  if (version < 2) for (const name of refreshed) delete values[name];
  if (version < 3) {
    if (values.soundOnClick === true) values.clickSound = 'soft';
    if (values.soundOnError === true) values.errorSound = 'low';
    if (values.flipTestColors === true) values.typedEffect = 'fade';
  }
  return Object.fromEntries(Object.entries(defaultSettings).map(([name, fallback]) => {
    const key = name as keyof Settings, value = values[name], choices = settingChoices[key] as readonly unknown[] | undefined, range = settingRange[key];
    if (typeof value !== typeof fallback || (choices && !choices.includes(value))) return [name, fallback];
    if (typeof value === 'number') return [name, !Number.isFinite(value) ? fallback : range ? Math.min(range[1], Math.max(range[0], value)) : value];
    return [name, typeof value === 'string' && !choices ? value.slice(0, 60) : value];
  })) as unknown as Settings;
}
export function readSettings(stored: string | null): Settings {
  if (!stored) return defaultSettings;
  try { return cleanSettings(JSON.parse(stored)); } catch { return defaultSettings; }
}

/** Speed in the unit someone prefers. Everything is measured and stored in WPM. */
const units: Record<SpeedUnit, { factor: number; label: string; places: number }> = {
  wpm: { factor: 1, label: 'WPM', places: 0 }, cpm: { factor: 5, label: 'CPM', places: 0 }, wps: { factor: 1 / 60, label: 'WPS', places: 2 }, cps: { factor: 5 / 60, label: 'CPS', places: 1 }, wph: { factor: 60, label: 'WPH', places: 0 },
};
export const unitLabel = (unit: SpeedUnit) => units[unit].label;
export function speedIn(wpm: number, unit: SpeedUnit, decimals = false): string {
  const { factor, places } = units[unit], digits = decimals ? Math.max(2, places) : places;
  return (wpm * factor).toFixed(digits);
}
