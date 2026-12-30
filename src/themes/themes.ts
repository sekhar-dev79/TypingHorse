/**
 * Every theme is drawn from something people type on, type with, or read what they typed on.
 * Colours are written by hand for each one; only shadows and the ink on top of a
 * strong colour are worked out, so text always stays readable.
 */
export type ThemeFamily = 'signature' | 'keys' | 'paper' | 'screen' | 'comfort';

export interface Theme {
  readonly name: string;
  readonly label: string;
  /** One line that tells people why they might pick it. */
  readonly note: string;
  readonly family: ThemeFamily;
  readonly group: 'dark' | 'light';

  readonly background: string;
  readonly backgroundSecondary: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;

  /** Text already typed correctly, a mistake, and an extra letter. */
  readonly correct: string;
  readonly incorrect: string;
  readonly extra: string;
  readonly caret: string;

  readonly accent: string;
  readonly accentHover: string;
  /** The second colour: saddle cloth, highlights, the next key. */
  readonly silk: string;
  readonly silkSoft: string;

  /** The coloured side rail and the ink on it. */
  readonly rail: string;
  readonly railInk: string;

  readonly border: string;
  readonly cardBg: string;
  readonly cardBorder: string;
  readonly surface: string;
  readonly surfaceHover: string;
  readonly divider: string;
  readonly shadowColor: string;
}

type Palette = {
  label: string; note: string; family: ThemeFamily; group: 'dark' | 'light';
  page: string; well: string; sheet: string; control: string; controlHover: string; line: string;
  ink: string; soft: string; faint: string;
  typed: string; wrong: string;
  accent: string; accentHover: string; silk: string; silkSoft: string;
  rail: string; railInk: string;
};

const palettes: Record<string, Palette> = {
  // ─── Signature ────────────────────────────────────────────────────────
  homeRow: {
    label: 'Home Row', note: 'Racing green and silk pink. The TypingHorse look.', family: 'signature', group: 'light',
    page: '#E6EFE8', well: '#D8E6DC', sheet: '#FFFFFF', control: '#F3F8F4', controlHover: '#E3EEE6', line: '#C5D8CB',
    ink: '#10291F', soft: '#3B5449', faint: '#4D665B', typed: '#0F6B4C', wrong: '#B8283A',
    accent: '#0F6B4C', accentHover: '#0A5239', silk: '#F29BBE', silkSoft: '#FBD9E6', rail: '#0E4A38', railInk: '#EAF5EE',
  },
  nightShift: {
    label: 'Night Shift', note: 'The same stable after dark.', family: 'signature', group: 'dark',
    page: '#0C1F19', well: '#081712', sheet: '#132D24', control: '#1A392E', controlHover: '#22483A', line: '#2B5345',
    ink: '#E8F4EE', soft: '#B9D2C6', faint: '#93B0A3', typed: '#6FD9AB', wrong: '#FF8A8F',
    accent: '#5CCB9C', accentHover: '#7FDCB4', silk: '#F29BBE', silkSoft: '#5A3345', rail: '#06120E', railInk: '#DCEEE4',
  },

  // ─── Keys ─────────────────────────────────────────────────────────────
  spacebar: {
    label: 'Spacebar', note: 'Cool grey keycaps with one blue one.', family: 'keys', group: 'light',
    page: '#E6E9EF', well: '#D7DCE5', sheet: '#FFFFFF', control: '#F3F5F9', controlHover: '#E4E8F0', line: '#C7CEDB',
    ink: '#1A2233', soft: '#434E64', faint: '#535E76', typed: '#2A57C8', wrong: '#B42335',
    accent: '#2A57C8', accentHover: '#1E439F', silk: '#FFC24B', silkSoft: '#FFEBC2', rail: '#26314A', railInk: '#EEF2FA',
  },
  capsLock: {
    label: 'Caps Lock', note: 'Loud orange keys on dark plastic.', family: 'keys', group: 'dark',
    page: '#1D1A1C', well: '#151315', sheet: '#292528', control: '#353034', controlHover: '#423C41', line: '#4C454A',
    ink: '#F7F1F0', soft: '#D3C8C8', faint: '#AFA2A3', typed: '#FF9A62', wrong: '#FF6F91',
    accent: '#FF8A4C', accentHover: '#FFA473', silk: '#7DD3C8', silkSoft: '#24504B', rail: '#F2622A', railInk: '#24100A',
  },
  escapeKey: {
    label: 'Escape Key', note: 'Warm white keys and one red way out.', family: 'keys', group: 'light',
    page: '#F0E9E1', well: '#E4DACF', sheet: '#FFFDFA', control: '#F8F3ED', controlHover: '#EEE5DB', line: '#D9CBBC',
    ink: '#2C2320', soft: '#58483F', faint: '#6B5A50', typed: '#8F2A1C', wrong: '#6D28A8',
    accent: '#B7331F', accentHover: '#942616', silk: '#F6B89B', silkSoft: '#FCE3D7', rail: '#8F2A1C', railInk: '#FFF1EA',
  },
  beigeBoard: {
    label: 'Beige Board', note: 'The office keyboard from 1989.', family: 'keys', group: 'light',
    page: '#D8D0BD', well: '#C9BFA8', sheet: '#F4EFE2', control: '#E9E2D1', controlHover: '#DDD4BF', line: '#BBB097',
    ink: '#2A2721', soft: '#4C473B', faint: '#524B3E', typed: '#2F5D62', wrong: '#A3281F',
    accent: '#2F5D62', accentHover: '#22474B', silk: '#A9B8A0', silkSoft: '#D9DFCF', rail: '#5A5443', railInk: '#F6F1E3',
  },

  // ─── Paper ────────────────────────────────────────────────────────────
  typewriter: {
    label: 'Typewriter', note: 'Ivory paper, black enamel, red ribbon.', family: 'paper', group: 'light',
    page: '#E3DDD0', well: '#D4CCBB', sheet: '#FCF9F1', control: '#F1ECE0', controlHover: '#E6DFCF', line: '#C9C0AD',
    ink: '#1C1A18', soft: '#47423B', faint: '#5C5449', typed: '#7A7064', wrong: '#B3261E',
    accent: '#23211F', accentHover: '#45403B', silk: '#E2604A', silkSoft: '#F7D5CC', rail: '#1F1D1C', railInk: '#F5EEDF',
  },
  inkRibbon: {
    label: 'Ink Ribbon', note: 'Violet ink on a dark roller.', family: 'paper', group: 'dark',
    page: '#1A1424', well: '#130E1B', sheet: '#261E34', control: '#322844', controlHover: '#3E3254', line: '#4A3D63',
    ink: '#F1EBFA', soft: '#CDC0E0', faint: '#A999C2', typed: '#C7A3FF', wrong: '#FF8577',
    accent: '#BB93FA', accentHover: '#D0B2FF', silk: '#FF9F7D', silkSoft: '#5B352F', rail: '#100B18', railInk: '#EADFF9',
  },
  carbonCopy: {
    label: 'Carbon Copy', note: 'Indigo letters pressed through to page two.', family: 'paper', group: 'light',
    page: '#E3E4F2', well: '#D3D5EA', sheet: '#FBFBFF', control: '#F1F1FA', controlHover: '#E3E4F4', line: '#C3C6E0',
    ink: '#1F1E40', soft: '#45456C', faint: '#57577F', typed: '#4438A6', wrong: '#B3243F',
    accent: '#4438A6', accentHover: '#342A85', silk: '#A9C5F2', silkSoft: '#DBE7FB', rail: '#2C2670', railInk: '#ECEBFF',
  },
  newsprint: {
    label: 'Newsprint', note: 'Black ink, grey stock, one spot colour.', family: 'paper', group: 'light',
    page: '#DAD7CF', well: '#CBC7BD', sheet: '#F3F0E9', control: '#E8E4DB', controlHover: '#DBD6CB', line: '#B7B2A6',
    ink: '#141311', soft: '#3D3A35', faint: '#55514A', typed: '#706B61', wrong: '#A8201A',
    accent: '#141311', accentHover: '#3D3A35', silk: '#E8A33D', silkSoft: '#F4DDB4', rail: '#2B2926', railInk: '#F3F0E9',
  },
  legalPad: {
    label: 'Legal Pad', note: 'Yellow paper, blue rules, a brown binding.', family: 'paper', group: 'light',
    page: '#F1DF96', well: '#E5CF79', sheet: '#FFF7D2', control: '#FBEEB6', controlHover: '#F4E39A', line: '#D9C168',
    ink: '#22304C', soft: '#43506B', faint: '#4F576B', typed: '#1E53A3', wrong: '#B22A22',
    accent: '#1E53A3', accentHover: '#153E7C', silk: '#EE8E7D', silkSoft: '#FAD6C5', rail: '#6B2C1D', railInk: '#FFF1D6',
  },
  correctionTape: {
    label: 'Correction Tape', note: 'Clean white over a soft pink desk.', family: 'paper', group: 'light',
    page: '#F6E4EA', well: '#EDD2DC', sheet: '#FFFFFF', control: '#FCF3F6', controlHover: '#F6E4EB', line: '#E3C3CF',
    ink: '#321824', soft: '#613E4D', faint: '#775363', typed: '#A02560', wrong: '#9A3B00',
    accent: '#A02560', accentHover: '#7F194B', silk: '#8FD6C6', silkSoft: '#D5F1EA', rail: '#66163E', railInk: '#FFEAF2',
  },

  // ─── Screens ──────────────────────────────────────────────────────────
  greenTerminal: {
    label: 'Green Terminal', note: 'Phosphor letters in a dark room.', family: 'screen', group: 'dark',
    page: '#06140C', well: '#030C07', sheet: '#0B2114', control: '#11301D', controlHover: '#183F27', line: '#225437',
    ink: '#C5F7D2', soft: '#93D6A7', faint: '#74B78A', typed: '#46E58A', wrong: '#FF8F7A',
    accent: '#3DDC84', accentHover: '#6CEBA4', silk: '#D8F36B', silkSoft: '#3C4A15', rail: '#020905', railInk: '#A9EFBC',
  },
  amberTerminal: {
    label: 'Amber Terminal', note: 'Warm monochrome, easy at night.', family: 'screen', group: 'dark',
    page: '#1B1006', well: '#120A03', sheet: '#2A1A0A', control: '#392410', controlHover: '#4A3017', line: '#5E3F20',
    ink: '#FFDFAE', soft: '#E0B77C', faint: '#C09A64', typed: '#FFB454', wrong: '#FF8170',
    accent: '#FFA62B', accentHover: '#FFBE61', silk: '#F2D7A0', silkSoft: '#57401C', rail: '#0E0702', railInk: '#FFD596',
  },
  codeEditor: {
    label: 'Code Editor', note: 'Blue-grey panes and syntax colours.', family: 'screen', group: 'dark',
    page: '#141A24', well: '#0E131B', sheet: '#1D2532', control: '#283243', controlHover: '#334055', line: '#3E4C63',
    ink: '#E4EAF4', soft: '#B6C1D4', faint: '#93A0B7', typed: '#8FD19E', wrong: '#FF8E9A',
    accent: '#78B4FF', accentHover: '#9CC8FF', silk: '#D3A6F0', silkSoft: '#47355C', rail: '#0B1018', railInk: '#D6E2F5',
  },
  wordProcessor: {
    label: 'Word Processor', note: 'White on blue, straight from floppy disk.', family: 'screen', group: 'dark',
    page: '#12248C', well: '#0C1A6B', sheet: '#1A30A8', control: '#263EBE', controlHover: '#334CD0', line: '#5067DA',
    ink: '#FFFFFF', soft: '#DCE3FF', faint: '#C3CDFF', typed: '#8FF0E4', wrong: '#FFB3A8',
    accent: '#7FE9DC', accentHover: '#A9F4EA', silk: '#FFD98A', silkSoft: '#4C4A8C', rail: '#0A1555', railInk: '#EEF1FF',
  },

  // ─── Easy on the eyes ─────────────────────────────────────────────────
  clearLight: {
    label: 'Clear Light', note: 'Highest contrast on white.', family: 'comfort', group: 'light',
    page: '#FFFFFF', well: '#EDEDED', sheet: '#FFFFFF', control: '#F4F4F4', controlHover: '#E4E4E4', line: '#6B6B6B',
    ink: '#000000', soft: '#1F1F1F', faint: '#3A3A3A', typed: '#0037A8', wrong: '#A80000',
    accent: '#0037A8', accentHover: '#002677', silk: '#FFD033', silkSoft: '#FFF0B8', rail: '#000000', railInk: '#FFFFFF',
  },
  clearDark: {
    label: 'Clear Dark', note: 'Highest contrast on black.', family: 'comfort', group: 'dark',
    page: '#000000', well: '#000000', sheet: '#0A0A0A', control: '#1A1A1A', controlHover: '#2B2B2B', line: '#9A9A9A',
    ink: '#FFFFFF', soft: '#EDEDED', faint: '#D0D0D0', typed: '#6FE3FF', wrong: '#FF9C94',
    accent: '#6FE3FF', accentHover: '#A6EEFF', silk: '#FFE45C', silkSoft: '#4D4400', rail: '#000000', railInk: '#FFFFFF',
  },
  blueOrange: {
    label: 'Blue & Orange', note: 'Right and wrong stay apart with colour blindness.', family: 'comfort', group: 'light',
    page: '#E4EBF2', well: '#D3DEE9', sheet: '#FFFFFF', control: '#F1F5F9', controlHover: '#E1E9F1', line: '#BECDDC',
    ink: '#0F2336', soft: '#395068', faint: '#4B627A', typed: '#0A5CA0', wrong: '#A84400',
    accent: '#0A5CA0', accentHover: '#07467B', silk: '#FFB45E', silkSoft: '#FFE4C4', rail: '#0D3A63', railInk: '#EAF3FC',
  },
  lateNight: {
    label: 'Late Night', note: 'Very little blue light before bed.', family: 'comfort', group: 'dark',
    page: '#1E130C', well: '#150C07', sheet: '#2B1C12', control: '#39271A', controlHover: '#483324', line: '#5A4231',
    ink: '#F2D6B8', soft: '#D2B08D', faint: '#B4926F', typed: '#F0A868', wrong: '#FF7F6B',
    accent: '#E8985A', accentHover: '#F4B27E', silk: '#C9B26A', silkSoft: '#4B3F1E', rail: '#120A05', railInk: '#EBCBA8',
  },
  eInk: {
    label: 'E-Ink', note: 'Soft greys with no colour to distract.', family: 'comfort', group: 'light',
    page: '#D9D9D5', well: '#CACAC5', sheet: '#EEEEEA', control: '#E2E2DD', controlHover: '#D4D4CE', line: '#ACACA5',
    ink: '#171717', soft: '#3E3E3C', faint: '#525250', typed: '#6A6A66', wrong: '#171717',
    accent: '#2B2B2A', accentHover: '#4A4A48', silk: '#A5A5A0', silkSoft: '#D0D0CB', rail: '#3A3A38', railInk: '#F1F1ED',
  },
};

const fromPalette = (name: string, p: Palette): Theme => ({
  name, label: p.label, note: p.note, family: p.family, group: p.group,
  background: p.page, backgroundSecondary: p.well,
  textPrimary: p.ink, textSecondary: p.soft, textMuted: p.faint,
  correct: p.typed, incorrect: p.wrong, extra: p.wrong, caret: p.silk,
  accent: p.accent, accentHover: p.accentHover, silk: p.silk, silkSoft: p.silkSoft,
  rail: p.rail, railInk: p.railInk,
  border: p.line, cardBg: p.sheet, cardBorder: p.line,
  surface: p.control, surfaceHover: p.controlHover, divider: p.line,
  shadowColor: p.group === 'dark' ? 'rgba(0, 0, 0, 0.35)' : `${p.ink}1F`,
});
export const themes: Record<string, Theme> = Object.fromEntries(Object.entries(palettes).map(([name, palette]) => [name, fromPalette(name, palette)]));

export const themeFamilies: { id: ThemeFamily; label: string }[] = [
  { id: 'signature', label: 'TypingHorse' },
  { id: 'keys', label: 'Keyboards' },
  { id: 'paper', label: 'Paper and ink' },
  { id: 'screen', label: 'Screens' },
  { id: 'comfort', label: 'Easy on the eyes' },
];

export const themeKeys = Object.keys(themes);
export const darkThemes = themeKeys.filter(key => themes[key]!.group === 'dark');
export const lightThemes = themeKeys.filter(key => themes[key]!.group === 'light');

export const defaultTheme = (prefersDark: boolean) => prefersDark ? 'nightShift' : 'homeRow';

/** Light themes from earlier versions, so a saved choice keeps its brightness. */
const retiredLight = new Set(['classicLight', 'snowWhite', 'hackerGreenLight', 'hackerOrangeLight', 'paperParchment', 'paperNotepad', 'paperCardstock', 'nordSnow', 'glacierLight', 'gruvboxLight', 'matchaLight', 'terracotta', 'vaporwaveLight', 'dayGlo', 'gameboyLight', 'famicomLight', 'neumorphLight', 'neumorphSand', 'neumorphCloud', 'toyBoxLight', 'spaceRanger', 'balloonHouse', 'eInkScreen', 'newspaper', 'sepiaFocus', 'quartzLight']);

/** Turns whatever is saved in the browser into a theme that exists. Null follows the device. */
export function resolveSavedTheme(saved: string | null): string | null {
  if (!saved || saved === 'auto') return null;
  if (themes[saved]) return saved;
  return retiredLight.has(saved) ? 'homeRow' : 'nightShift';
}

function channel(value: number) {
  const share = value / 255;
  return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}
export function luminance(hex: string): number {
  const value = parseInt(hex.slice(1, 7), 16);
  return 0.2126 * channel(value >> 16) + 0.7152 * channel(value >> 8 & 255) + 0.0722 * channel(value & 255);
}
export function contrast(first: string, second: string): number {
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
/** Picks the most readable ink for text sitting on a strong colour. */
export function inkOn(colour: string, theme: Theme): string {
  return [theme.textPrimary, theme.background, theme.cardBg, '#FFFFFF', '#111111'].sort((a, b) => contrast(colour, b) - contrast(colour, a))[0]!;
}

// ─── A theme of your own ────────────────────────────────────────────────
/** The colours someone picks. Everything else is mixed from them. */
export interface OwnColours { page: string; sheet: string; ink: string; accent: string; silk: string; wrong: string; rail: string }
export const ownColourNames: { key: keyof OwnColours; label: string; note: string }[] = [
  { key: 'page', label: 'Page', note: 'Behind everything' }, { key: 'sheet', label: 'Sheets', note: 'Behind the text you type' }, { key: 'ink', label: 'Text', note: 'What you read' },
  { key: 'accent', label: 'Main colour', note: 'Buttons, typed text, the horse' }, { key: 'silk', label: 'Second colour', note: 'Cursor and highlights' }, { key: 'wrong', label: 'Mistakes', note: 'Wrong letters' }, { key: 'rail', label: 'Menu', note: 'The bar at the side' },
];
export const coloursOf = (theme: Theme): OwnColours => ({ page: theme.background, sheet: theme.cardBg, ink: theme.textPrimary, accent: theme.accent, silk: theme.silk, wrong: theme.incorrect, rail: theme.rail });
export function mix(first: string, second: string, share: number): string {
  const a = parseInt(first.slice(1, 7), 16), b = parseInt(second.slice(1, 7), 16);
  return `#${[16, 8, 0].map(shift => Math.round((a >> shift & 255) * (1 - share) + (b >> shift & 255) * share).toString(16).padStart(2, '0')).join('')}`;
}
/** Moves a colour towards another, and no further than it has to, until it stands out from every colour it lies on. */
function readable(colour: string, on: string | string[], towards: string, least = 4.5): string {
  for (let step = 0; step <= 20; step++) { const next = mix(colour, towards, step / 20); if ([on].flat().every(under => contrast(next, under) >= least)) return next; }
  return towards;
}
/** Any seven colours make a theme that can be read. Text that would be too faint is strengthened. */
export function buildOwnTheme(colours: OwnColours): Theme {
  const { sheet, silk, rail } = colours, group = luminance(sheet) > .18 ? 'light' : 'dark', strongest = group === 'light' ? '#000000' : '#FFFFFF';
  // Headings lie on the page and the typing on a sheet, in the same ink. So a dark page cannot carry light sheets, or the other way round.
  const ink = readable(colours.ink, sheet, strongest, 7), page = readable(colours.page, ink, sheet, 6.5), well = mix(page, ink, .07), hover = mix(sheet, ink, .1);
  const accent = readable(colours.accent, [sheet, page], ink), wrong = readable(colours.wrong, [sheet, page], ink);
  return fromPalette('own', {
    label: 'My theme', note: 'The colours you picked.', family: 'signature', group, page, well, sheet, control: mix(sheet, ink, .04), controlHover: hover, line: mix(sheet, ink, .22),
    ink, soft: readable(mix(ink, sheet, .2), [hover, well], ink, 5), faint: readable(mix(ink, sheet, .34), [hover, well], ink), typed: accent, wrong, accent, accentHover: mix(accent, ink, .2), silk, silkSoft: mix(silk, sheet, .68),
    rail, railInk: contrast(rail, '#FFFFFF') > contrast(rail, '#111111') ? mix('#FFFFFF', rail, .08) : mix('#111111', rail, .08),
  });
}
/** Reads colours from storage, a file or a shared code. Anything that is not seven plain colours is refused. */
export function readOwnColours(value: unknown): OwnColours | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>, colours = ownColourNames.map(({ key }) => [key, row[key]] as const);
  return colours.every(([, colour]) => typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour)) ? Object.fromEntries(colours) as unknown as OwnColours : null;
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.style.colorScheme = theme.group === 'light' ? 'light' : 'dark';
  root.dataset.theme = theme.name;
  root.dataset.tone = theme.group;
  const tokens: Record<string, string> = {
    'background': theme.background,
    'background-secondary': theme.backgroundSecondary,
    'text-primary': theme.textPrimary,
    'text-secondary': theme.textSecondary,
    'text-muted': theme.textMuted,
    'correct': theme.correct,
    'incorrect': theme.incorrect,
    'on-incorrect': inkOn(theme.incorrect, theme),
    'extra': theme.extra,
    'caret': theme.caret,
    'accent': theme.accent,
    'accent-hover': theme.accentHover,
    'on-accent': inkOn(theme.accent, theme),
    'silk': theme.silk,
    'silk-soft': theme.silkSoft,
    'on-silk': inkOn(theme.silk, theme),
    'rail': theme.rail,
    'rail-ink': theme.railInk,
    'border': theme.border,
    'card-bg': theme.cardBg,
    'card-border': theme.cardBorder,
    'surface': theme.surface,
    'surface-hover': theme.surfaceHover,
    'divider': theme.divider,
    'shadow-color': theme.shadowColor,
    'shadow-subtle': `0 1px 2px ${theme.shadowColor}`,
    'shadow-floating': `0 18px 48px -12px ${theme.shadowColor}, 0 4px 14px -6px ${theme.shadowColor}`,
  };
  for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--th-${name}`, value);
}
