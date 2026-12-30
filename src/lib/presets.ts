import { cleanSettings, SETTINGS_VERSION, type Settings } from '../core/settings';
import { readOwnColours, themes, type OwnColours } from '../themes/themes';

const KEY = 'th-presets';
export const MOST_PRESETS = 12;
export interface Preset { id: string; name: string; theme: string | null; settings: Settings }

export function readPresets(saved: string | null): Preset[] {
  try {
    const rows: unknown = JSON.parse(saved ?? '[]');
    return !Array.isArray(rows) ? [] : rows.slice(0, MOST_PRESETS).filter(row => row && typeof row === 'object' && typeof row.name === 'string').map((row, index) => ({
      id: String(row.id ?? index), name: String(row.name).slice(0, 40), theme: typeof row.theme === 'string' ? row.theme : null, settings: cleanSettings({ ...row.settings, version: SETTINGS_VERSION }),
    }));
  } catch { return []; }
}
export const loadPresets = () => { try { return readPresets(localStorage.getItem(KEY)); } catch { return []; } };
export const storePresets = (presets: Preset[]) => { try { localStorage.setItem(KEY, JSON.stringify(presets)); return true; } catch { return false; } };

/** One file with the settings, the theme and the saved sets. */
export const settingsFile = (settings: Settings, theme: string | null, own: OwnColours | null, presets: Preset[]) => JSON.stringify({ app: 'TypingHorse', kind: 'settings', settings: { ...settings, version: SETTINGS_VERSION }, theme, ownTheme: own, presets }, null, 2);
export function readSettingsFile(text: string): { settings: Settings; theme: string | null; own: OwnColours | null; presets: Preset[] } | null {
  try {
    const file = JSON.parse(text) as Record<string, unknown>;
    if (file.app !== 'TypingHorse' || file.kind !== 'settings') return null;
    const own = readOwnColours(file.ownTheme), theme = typeof file.theme === 'string' && (themes[file.theme] || (file.theme === 'own' && own)) ? file.theme : null;
    return { settings: cleanSettings(file.settings), theme, own, presets: readPresets(JSON.stringify(file.presets ?? [])) };
  } catch { return null; }
}
