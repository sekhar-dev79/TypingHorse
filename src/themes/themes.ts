export interface Theme {
  readonly name: string;
  readonly label: string;
  readonly group: "dark" | "light";
  readonly preview: string;

  // Basic colors
  readonly background: string;
  readonly backgroundSecondary: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textMuted: string;

  // States
  readonly correct: string;
  readonly incorrect: string;
  readonly extra: string;

  // Highlights & accents
  readonly caret: string;
  readonly caretGlow: string;
  readonly accent: string;
  readonly accentHover: string;

  // Structural borders & cards
  readonly border: string;
  readonly cardBg: string;
  readonly cardBorder: string;

  // Extended tokens for V2 Classic Design
  readonly shadowColor: string;
  readonly surface: string;
  readonly surfaceHover: string;
  readonly divider: string;
}

export const themes: Record<string, Theme> = {

  // ─── 1. MINIMAL & CLASSIC ─────────────────────────────────────────────
  classicDark: {
    name: 'classicDark', label: 'Classic Dark', group: 'dark', preview: '#e2b714',
    background: '#0d0d12', backgroundSecondary: '#14141c', textPrimary: '#eaeaea', textSecondary: '#a0a0ab', textMuted: '#51515e',
    correct: '#eaeaea', incorrect: '#e64f5d', extra: '#a23f4b',
    caret: '#e2b714', caretGlow: 'rgba(226, 183, 20, 0.4)', accent: '#e2b714', accentHover: '#f5c61d',
    border: '#2a2a35', cardBg: '#14141c', cardBorder: '#23232e', shadowColor: 'rgba(0,0,0,0.5)', surface: '#181822', surfaceHover: '#20202d', divider: '#2a2a35'
  },
  classicLight: {
    name: 'classicLight', label: 'Classic Light', group: 'light', preview: '#007aff',
    background: '#ffffff', backgroundSecondary: '#f2f2f7', textPrimary: '#111111', textSecondary: '#666666', textMuted: '#999999',
    correct: '#111111', incorrect: '#ff3b30', extra: '#c91f16',
    caret: '#007aff', caretGlow: 'rgba(0, 122, 255, 0.2)', accent: '#007aff', accentHover: '#005bb5',
    border: '#e5e5ea', cardBg: '#f2f2f7', cardBorder: '#d1d1d6', shadowColor: 'rgba(0,0,0,0.05)', surface: '#ffffff', surfaceHover: '#f9f9f9', divider: '#e5e5ea'
  },
  midnight: {
    name: 'midnight', label: 'Midnight Blue', group: 'dark', preview: '#3b82f6',
    background: '#0f172a', backgroundSecondary: '#1e293b', textPrimary: '#f8fafc', textSecondary: '#94a3b8', textMuted: '#475569',
    correct: '#f8fafc', incorrect: '#ef4444', extra: '#991b1b',
    caret: '#3b82f6', caretGlow: 'rgba(59, 130, 246, 0.4)', accent: '#3b82f6', accentHover: '#60a5fa',
    border: '#334155', cardBg: '#1e293b', cardBorder: '#334155', shadowColor: 'rgba(0,0,0,0.4)', surface: '#0f172a', surfaceHover: '#1e293b', divider: '#334155'
  },
  snowWhite: {
    name: 'snowWhite', label: 'Snow White', group: 'light', preview: '#10b981',
    background: '#f8fafc', backgroundSecondary: '#ffffff', textPrimary: '#0f172a', textSecondary: '#64748b', textMuted: '#cbd5e1',
    correct: '#0f172a', incorrect: '#ef4444', extra: '#b91c1c',
    caret: '#10b981', caretGlow: 'rgba(16, 185, 129, 0.2)', accent: '#10b981', accentHover: '#059669',
    border: '#e2e8f0', cardBg: '#ffffff', cardBorder: '#e2e8f0', shadowColor: 'rgba(0,0,0,0.03)', surface: '#f8fafc', surfaceHover: '#f1f5f9', divider: '#e2e8f0'
  },
  stealth: {
    name: 'stealth', label: 'Stealth Grey', group: 'dark', preview: '#a3a3a3',
    background: '#171717', backgroundSecondary: '#262626', textPrimary: '#e5e5e5', textSecondary: '#737373', textMuted: '#404040',
    correct: '#e5e5e5', incorrect: '#dc2626', extra: '#991b1b',
    caret: '#a3a3a3', caretGlow: 'rgba(163, 163, 163, 0.4)', accent: '#a3a3a3', accentHover: '#d4d4d4',
    border: '#404040', cardBg: '#262626', cardBorder: '#404040', shadowColor: 'rgba(0,0,0,0.6)', surface: '#171717', surfaceHover: '#262626', divider: '#404040'
  },
  // ─── 2. HACKER & TERMINAL (Multi-Color) ────────────────────────────────
  hackerGreenDark: {
    name: 'hackerGreenDark', label: 'Hacker Green (Dark)', group: 'dark', preview: '#00ff00',
    background: '#050505', backgroundSecondary: '#0a0a0a', textPrimary: '#00ff00', textSecondary: '#008800', textMuted: '#003300',
    correct: '#00ff00', incorrect: '#ff0000', extra: '#880000',
    caret: '#00ff00', caretGlow: 'rgba(0, 255, 0, 0.5)', accent: '#00ff00', accentHover: '#55ff55',
    border: '#004400', cardBg: '#0a0a0a', cardBorder: '#004400', shadowColor: 'rgba(0,255,0,0.1)', surface: '#050505', surfaceHover: '#0a0a0a', divider: '#003300'
  },
  hackerGreenLight: {
    name: 'hackerGreenLight', label: 'Hacker Green (Light)', group: 'light', preview: '#00aa00',
    background: '#f0f4f0', backgroundSecondary: '#ffffff', textPrimary: '#111111', textSecondary: '#444444', textMuted: '#aaaaaa',
    correct: '#111111', incorrect: '#cc0000', extra: '#880000',
    caret: '#00aa00', caretGlow: 'rgba(0, 170, 0, 0.2)', accent: '#00aa00', accentHover: '#007700',
    border: '#bfe0bf', cardBg: '#ffffff', cardBorder: '#bfe0bf', shadowColor: 'rgba(0,170,0,0.05)', surface: '#f0f4f0', surfaceHover: '#e0ece0', divider: '#bfe0bf'
  },
  hackerRedDark: {
    name: 'hackerRedDark', label: 'Hacker Red (Dark)', group: 'dark', preview: '#ff003c',
    background: '#0a0202', backgroundSecondary: '#140505', textPrimary: '#ff003c', textSecondary: '#8a0020', textMuted: '#3d000e',
    correct: '#ff003c', incorrect: '#00ff41', extra: '#008f11',
    caret: '#ff003c', caretGlow: 'rgba(255, 0, 60, 0.5)', accent: '#ff003c', accentHover: '#ff4d79',
    border: '#4a0011', cardBg: '#140505', cardBorder: '#4a0011', shadowColor: 'rgba(255,0,60,0.1)', surface: '#0a0202', surfaceHover: '#140505', divider: '#3d000e'
  },
  hackerBlueDark: {
    name: 'hackerBlueDark', label: 'Hacker Blue (Dark)', group: 'dark', preview: '#00e5ff',
    background: '#02060a', backgroundSecondary: '#050e14', textPrimary: '#00e5ff', textSecondary: '#007b8a', textMuted: '#00363d',
    correct: '#00e5ff', incorrect: '#ff0055', extra: '#8a002e',
    caret: '#00e5ff', caretGlow: 'rgba(0, 229, 255, 0.5)', accent: '#00e5ff', accentHover: '#66eeff',
    border: '#004f59', cardBg: '#050e14', cardBorder: '#004f59', shadowColor: 'rgba(0,229,255,0.1)', surface: '#02060a', surfaceHover: '#050e14', divider: '#00363d'
  },
  hackerOrangeLight: {
    name: 'hackerOrangeLight', label: 'Hacker Amber (Light)', group: 'light', preview: '#d97700',
    background: '#fff9f0', backgroundSecondary: '#ffffff', textPrimary: '#1a1a1a', textSecondary: '#595959', textMuted: '#cccccc',
    correct: '#1a1a1a', incorrect: '#d90000', extra: '#8a0000',
    caret: '#d97700', caretGlow: 'rgba(217, 119, 0, 0.2)', accent: '#d97700', accentHover: '#a65b00',
    border: '#ffe0b3', cardBg: '#ffffff', cardBorder: '#ffe0b3', shadowColor: 'rgba(217,119,0,0.05)', surface: '#fff9f0', surfaceHover: '#ffeecc', divider: '#ffe0b3'
  },

  // ─── 3. REALISTIC PAPER & STATIONERY ──────────────────────────────────
  paperParchment: {
    name: 'paperParchment', label: 'Old Parchment', group: 'light', preview: '#5c4b37',
    background: '#f4ebd8', backgroundSecondary: '#fdf8ec', textPrimary: '#3b2f21', textSecondary: '#7a6652', textMuted: '#b8a691',
    correct: '#3b2f21', incorrect: '#a62b2b', extra: '#6e1c1c',
    caret: '#5c4b37', caretGlow: 'rgba(92, 75, 55, 0.2)', accent: '#5c4b37', accentHover: '#33291e',
    border: '#d1c2a3', cardBg: '#fdf8ec', cardBorder: '#e6d8b8', shadowColor: 'rgba(59,47,33,0.08)', surface: '#f4ebd8', surfaceHover: '#e8dcbf', divider: '#d1c2a3'
  },
  paperNotepad: {
    name: 'paperNotepad', label: 'Lined Notepad', group: 'light', preview: '#3b82f6',
    background: '#fefdeb', backgroundSecondary: '#ffffff', textPrimary: '#1a1a1a', textSecondary: '#5e85c9', textMuted: '#e5e7eb',
    correct: '#1a1a1a', incorrect: '#ef4444', extra: '#991b1b',
    caret: '#3b82f6', caretGlow: 'rgba(59, 130, 246, 0.2)', accent: '#3b82f6', accentHover: '#2563eb',
    border: '#e8eaed', cardBg: '#ffffff', cardBorder: '#e8eaed', shadowColor: 'rgba(0,0,0,0.04)', surface: '#fefdeb', surfaceHover: '#f5f4e1', divider: '#e2e8f0'
  },
  paperBlueprint: {
    name: 'paperBlueprint', label: 'Blueprint', group: 'dark', preview: '#ffffff',
    background: '#1a4173', backgroundSecondary: '#214e8a', textPrimary: '#ffffff', textSecondary: '#8eb5e0', textMuted: '#4a7db5',
    correct: '#ffffff', incorrect: '#ff8080', extra: '#cc3333',
    caret: '#ffffff', caretGlow: 'rgba(255, 255, 255, 0.4)', accent: '#ffffff', accentHover: '#e0e0e0',
    border: '#356396', cardBg: '#214e8a', cardBorder: '#356396', shadowColor: 'rgba(0,0,0,0.3)', surface: '#1a4173', surfaceHover: '#214e8a', divider: '#4a7db5'
  },
  paperCardstock: {
    name: 'paperCardstock', label: 'Thick Cardstock', group: 'light', preview: '#2a2a2a',
    background: '#e8e8e6', backgroundSecondary: '#f2f2f0', textPrimary: '#2a2a2a', textSecondary: '#707070', textMuted: '#b3b3b3',
    correct: '#2a2a2a', incorrect: '#bd3333', extra: '#8a2020',
    caret: '#2a2a2a', caretGlow: 'rgba(42, 42, 42, 0.15)', accent: '#2a2a2a', accentHover: '#000000',
    border: '#cccccc', cardBg: '#f2f2f0', cardBorder: '#d9d9d9', shadowColor: 'rgba(0,0,0,0.06)', surface: '#e8e8e6', surfaceHover: '#dcdcd9', divider: '#cccccc'
  },
  paperCharcoal: {
    name: 'paperCharcoal', label: 'Charcoal Sketch', group: 'dark', preview: '#d4d4d4',
    background: '#242424', backgroundSecondary: '#2e2e2e', textPrimary: '#d4d4d4', textSecondary: '#8c8c8c', textMuted: '#525252',
    correct: '#d4d4d4', incorrect: '#ff6666', extra: '#b30000',
    caret: '#ffffff', caretGlow: 'rgba(255, 255, 255, 0.3)', accent: '#ffffff', accentHover: '#e6e6e6',
    border: '#404040', cardBg: '#2e2e2e', cardBorder: '#404040', shadowColor: 'rgba(0,0,0,0.5)', surface: '#242424', surfaceHover: '#2e2e2e', divider: '#404040'
  },

  // ─── 4. NORD & COLD TONES ─────────────────────────────────────────────
  nordDeep: {
    name: 'nordDeep', label: 'Nord Deep', group: 'dark', preview: '#81a1c1',
    background: '#242933', backgroundSecondary: '#2e3440', textPrimary: '#eceff4', textSecondary: '#d8dee9', textMuted: '#4c566a',
    correct: '#eceff4', incorrect: '#bf616a', extra: '#d08770',
    caret: '#81a1c1', caretGlow: 'rgba(129, 161, 193, 0.4)', accent: '#81a1c1', accentHover: '#88c0d0',
    border: '#3b4252', cardBg: '#2e3440', cardBorder: '#3b4252', shadowColor: 'rgba(0,0,0,0.3)', surface: '#242933', surfaceHover: '#2e3440', divider: '#434c5e'
  },
  nordSnow: {
    name: 'nordSnow', label: 'Nord Snow', group: 'light', preview: '#5e81ac',
    background: '#eceff4', backgroundSecondary: '#f9fbfd', textPrimary: '#2e3440', textSecondary: '#4c566a', textMuted: '#d8dee9',
    correct: '#2e3440', incorrect: '#bf616a', extra: '#d08770',
    caret: '#5e81ac', caretGlow: 'rgba(94, 129, 172, 0.2)', accent: '#5e81ac', accentHover: '#81a1c1',
    border: '#d8dee9', cardBg: '#f9fbfd', cardBorder: '#e5e9f0', shadowColor: 'rgba(46,52,64,0.05)', surface: '#eceff4', surfaceHover: '#e5e9f0', divider: '#d8dee9'
  },
  glacierLight: {
    name: 'glacierLight', label: 'Glacier Ice', group: 'light', preview: '#0284c7',
    background: '#f0f9ff', backgroundSecondary: '#ffffff', textPrimary: '#082f49', textSecondary: '#0ea5e9', textMuted: '#bae6fd',
    correct: '#082f49', incorrect: '#e11d48', extra: '#9f1239',
    caret: '#0284c7', caretGlow: 'rgba(2, 132, 199, 0.2)', accent: '#0284c7', accentHover: '#0369a1',
    border: '#e0f2fe', cardBg: '#ffffff', cardBorder: '#e0f2fe', shadowColor: 'rgba(8,47,73,0.04)', surface: '#f0f9ff', surfaceHover: '#e0f2fe', divider: '#bae6fd'
  },
  arcticOcean: {
    name: 'arcticOcean', label: 'Arctic Ocean', group: 'dark', preview: '#38bdf8',
    background: '#082f49', backgroundSecondary: '#0c4a6e', textPrimary: '#f0f9ff', textSecondary: '#7dd3fc', textMuted: '#0369a1',
    correct: '#f0f9ff', incorrect: '#f43f5e', extra: '#be123c',
    caret: '#38bdf8', caretGlow: 'rgba(56, 189, 248, 0.4)', accent: '#38bdf8', accentHover: '#7dd3fc',
    border: '#0ea5e9', cardBg: '#0c4a6e', cardBorder: '#0ea5e9', shadowColor: 'rgba(0,0,0,0.4)', surface: '#082f49', surfaceHover: '#0c4a6e', divider: '#0369a1'
  },
  frostbite: {
    name: 'frostbite', label: 'Frostbite', group: 'dark', preview: '#e0e7ff',
    background: '#1e1b4b', backgroundSecondary: '#312e81', textPrimary: '#e0e7ff', textSecondary: '#818cf8', textMuted: '#4338ca',
    correct: '#e0e7ff', incorrect: '#fb7185', extra: '#e11d48',
    caret: '#c7d2fe', caretGlow: 'rgba(199, 210, 254, 0.4)', accent: '#c7d2fe', accentHover: '#e0e7ff',
    border: '#4f46e5', cardBg: '#312e81', cardBorder: '#4f46e5', shadowColor: 'rgba(0,0,0,0.5)', surface: '#1e1b4b', surfaceHover: '#312e81', divider: '#4338ca'
  },

  // ─── 5. WARM & EARTH TONES ────────────────────────────────────────────
  gruvboxDark: {
    name: 'gruvboxDark', label: 'Gruvbox Dark', group: 'dark', preview: '#d79921',
    background: '#1d2021', backgroundSecondary: '#282828', textPrimary: '#ebdbb2', textSecondary: '#a89984', textMuted: '#504945',
    correct: '#ebdbb2', incorrect: '#fb4934', extra: '#cc241d',
    caret: '#d79921', caretGlow: 'rgba(215, 153, 33, 0.4)', accent: '#d79921', accentHover: '#fabd2f',
    border: '#3c3836', cardBg: '#282828', cardBorder: '#3c3836', shadowColor: 'rgba(0,0,0,0.4)', surface: '#1d2021', surfaceHover: '#282828', divider: '#504945'
  },
  gruvboxLight: {
    name: 'gruvboxLight', label: 'Gruvbox Light', group: 'light', preview: '#b57614',
    background: '#fbf1c7', backgroundSecondary: '#fdf4c1', textPrimary: '#3c3836', textSecondary: '#7c6f64', textMuted: '#a89984',
    correct: '#3c3836', incorrect: '#9d0006', extra: '#af3a03',
    caret: '#b57614', caretGlow: 'rgba(181, 118, 20, 0.2)', accent: '#b57614', accentHover: '#d79921',
    border: '#d5c4a1', cardBg: '#fdf4c1', cardBorder: '#ebdbb2', shadowColor: 'rgba(60,56,54,0.06)', surface: '#fbf1c7', surfaceHover: '#ebdbb2', divider: '#d5c4a1'
  },
  forestNight: {
    name: 'forestNight', label: 'Forest Night', group: 'dark', preview: '#a3be8c',
    background: '#1b231c', backgroundSecondary: '#222d24', textPrimary: '#d8e2d4', textSecondary: '#8da388', textMuted: '#4b5e48',
    correct: '#d8e2d4', incorrect: '#e06c75', extra: '#be5046',
    caret: '#a3be8c', caretGlow: 'rgba(163, 190, 140, 0.4)', accent: '#a3be8c', accentHover: '#b5d09f',
    border: '#364538', cardBg: '#222d24', cardBorder: '#364538', shadowColor: 'rgba(0,0,0,0.4)', surface: '#1b231c', surfaceHover: '#222d24', divider: '#425445'
  },
  matchaLight: {
    name: 'matchaLight', label: 'Matcha Light', group: 'light', preview: '#689d6a',
    background: '#f4f6f0', backgroundSecondary: '#ffffff', textPrimary: '#2b3328', textSecondary: '#6e7a68', textMuted: '#aab5a5',
    correct: '#2b3328', incorrect: '#cc241d', extra: '#9d0006',
    caret: '#689d6a', caretGlow: 'rgba(104, 157, 106, 0.2)', accent: '#689d6a', accentHover: '#8ec07c',
    border: '#d3decb', cardBg: '#ffffff', cardBorder: '#d3decb', shadowColor: 'rgba(43,51,40,0.04)', surface: '#f4f6f0', surfaceHover: '#e4eadf', divider: '#c3cec0'
  },
  terracotta: {
    name: 'terracotta', label: 'Terracotta Day', group: 'light', preview: '#c85a17',
    background: '#fff5ec', backgroundSecondary: '#ffffff', textPrimary: '#3d1c04', textSecondary: '#b36b32', textMuted: '#e0b899',
    correct: '#3d1c04', incorrect: '#d11141', extra: '#9e0d31',
    caret: '#c85a17', caretGlow: 'rgba(200, 90, 23, 0.2)', accent: '#c85a17', accentHover: '#a34710',
    border: '#f5d6c6', cardBg: '#ffffff', cardBorder: '#f5d6c6', shadowColor: 'rgba(61,28,4,0.04)', surface: '#fff5ec', surfaceHover: '#fae6d9', divider: '#f5d6c6'
  },

  // ─── 6. NEON & CYBERPUNK ──────────────────────────────────────────────
  cyberpunk: {
    name: 'cyberpunk', label: 'Cyberpunk', group: 'dark', preview: '#fce205',
    background: '#0f0f1c', backgroundSecondary: '#1a1a2e', textPrimary: '#00f0ff', textSecondary: '#fce205', textMuted: '#5e4879',
    correct: '#00f0ff', incorrect: '#ff003c', extra: '#a10026',
    caret: '#fce205', caretGlow: 'rgba(252, 226, 5, 0.6)', accent: '#fce205', accentHover: '#ff003c',
    border: '#3a0ca3', cardBg: '#1a1a2e', cardBorder: '#3a0ca3', shadowColor: 'rgba(0,240,255,0.2)', surface: '#0f0f1c', surfaceHover: '#1a1a2e', divider: '#4a00e0'
  },
  outrun: {
    name: 'outrun', label: 'Outrun Night', group: 'dark', preview: '#ff00ff',
    background: '#0a0014', backgroundSecondary: '#140028', textPrimary: '#00ffff', textSecondary: '#ff00ff', textMuted: '#4d0099',
    correct: '#00ffff', incorrect: '#ff3300', extra: '#b32400',
    caret: '#ff00ff', caretGlow: 'rgba(255, 0, 255, 0.6)', accent: '#ff00ff', accentHover: '#00ffff',
    border: '#6600cc', cardBg: '#140028', cardBorder: '#6600cc', shadowColor: 'rgba(255,0,255,0.2)', surface: '#0a0014', surfaceHover: '#140028', divider: '#4d0099'
  },
  vaporwaveLight: {
    name: 'vaporwaveLight', label: 'Vaporwave Day', group: 'light', preview: '#ff71ce',
    background: '#f2f4ff', backgroundSecondary: '#ffffff', textPrimary: '#1a1423', textSecondary: '#ff71ce', textMuted: '#b9a8d1',
    correct: '#1a1423', incorrect: '#ff1e56', extra: '#b80028',
    caret: '#05d9e8', caretGlow: 'rgba(5, 217, 232, 0.3)', accent: '#05d9e8', accentHover: '#ff71ce',
    border: '#d4b3ff', cardBg: '#ffffff', cardBorder: '#d4b3ff', shadowColor: 'rgba(5,217,232,0.1)', surface: '#f2f4ff', surfaceHover: '#e6ebff', divider: '#d4b3ff'
  },
  neonTokyo: {
    name: 'neonTokyo', label: 'Neon Tokyo', group: 'dark', preview: '#ff4d4d',
    background: '#050514', backgroundSecondary: '#0a0a29', textPrimary: '#ffffff', textSecondary: '#4d4dff', textMuted: '#1a1a66',
    correct: '#ffffff', incorrect: '#ff4d4d', extra: '#cc0000',
    caret: '#ff4d4d', caretGlow: 'rgba(255, 77, 77, 0.5)', accent: '#ff4d4d', accentHover: '#ff1a1a',
    border: '#3333cc', cardBg: '#0a0a29', cardBorder: '#3333cc', shadowColor: 'rgba(255,77,77,0.2)', surface: '#050514', surfaceHover: '#0a0a29', divider: '#1a1a66'
  },
  dayGlo: {
    name: 'dayGlo', label: 'Day-Glo', group: 'light', preview: '#ff00aa',
    background: '#ffffff', backgroundSecondary: '#f7f7f7', textPrimary: '#000000', textSecondary: '#ff00aa', textMuted: '#cccccc',
    correct: '#000000', incorrect: '#ff0000', extra: '#cc0000',
    caret: '#00ddff', caretGlow: 'rgba(0, 221, 255, 0.3)', accent: '#00ddff', accentHover: '#ff00aa',
    border: '#eeeeee', cardBg: '#f7f7f7', cardBorder: '#e0e0e0', shadowColor: 'rgba(0,221,255,0.1)', surface: '#ffffff', surfaceHover: '#f0f0f0', divider: '#eeeeee'
  },

  // ─── 7. PIXEL & RETRO GAMING ──────────────────────────────────────────
  arcadeDark: {
    name: 'arcadeDark', label: 'Arcade Cabinet', group: 'dark', preview: '#ff0055',
    background: '#000000', backgroundSecondary: '#111111', textPrimary: '#ffffff', textSecondary: '#aaaaaa', textMuted: '#444444',
    correct: '#ffffff', incorrect: '#ff0055', extra: '#aa0033',
    caret: '#00eeff', caretGlow: 'rgba(0, 238, 255, 0.5)', accent: '#00eeff', accentHover: '#ff0055',
    border: '#333333', cardBg: '#111111', cardBorder: '#333333', shadowColor: 'rgba(0,238,255,0.2)', surface: '#000000', surfaceHover: '#111111', divider: '#222222'
  },
  gameboyLight: {
    name: 'gameboyLight', label: 'Retro Pocket', group: 'light', preview: '#0f380f',
    background: '#9bbc0f', backgroundSecondary: '#8bac0f', textPrimary: '#0f380f', textSecondary: '#306230', textMuted: '#8bac0f',
    correct: '#0f380f', incorrect: '#ff3333', extra: '#990000',
    caret: '#0f380f', caretGlow: 'rgba(15, 56, 15, 0.2)', accent: '#0f380f', accentHover: '#306230',
    border: '#306230', cardBg: '#8bac0f', cardBorder: '#306230', shadowColor: 'rgba(15,56,15,0.1)', surface: '#9bbc0f', surfaceHover: '#8bac0f', divider: '#306230'
  },
  famicomLight: {
    name: 'famicomLight', label: 'Famicom Day', group: 'light', preview: '#9e0b0f',
    background: '#f8f4e6', backgroundSecondary: '#ffffff', textPrimary: '#222222', textSecondary: '#d4af37', textMuted: '#cccccc',
    correct: '#222222', incorrect: '#9e0b0f', extra: '#660000',
    caret: '#9e0b0f', caretGlow: 'rgba(158, 11, 15, 0.2)', accent: '#9e0b0f', accentHover: '#d4af37',
    border: '#e6dfc3', cardBg: '#ffffff', cardBorder: '#e6dfc3', shadowColor: 'rgba(158,11,15,0.05)', surface: '#f8f4e6', surfaceHover: '#efe9cc', divider: '#e6dfc3'
  },
  dosClassic: {
    name: 'dosClassic', label: 'DOS Prompt', group: 'dark', preview: '#aaaaaa',
    background: '#000000', backgroundSecondary: '#0000aa', textPrimary: '#aaaaaa', textSecondary: '#555555', textMuted: '#000055',
    correct: '#aaaaaa', incorrect: '#ff5555', extra: '#aa0000',
    caret: '#aaaaaa', caretGlow: 'rgba(170, 170, 170, 0.4)', accent: '#aaaaaa', accentHover: '#ffffff',
    border: '#0000aa', cardBg: '#0000aa', cardBorder: '#5555ff', shadowColor: 'rgba(0,0,0,0.5)', surface: '#000000', surfaceHover: '#0000aa', divider: '#555555'
  },
  crtMonitor: {
    name: 'crtMonitor', label: 'CRT Phosphor', group: 'dark', preview: '#ffb000',
    background: '#1a1000', backgroundSecondary: '#291900', textPrimary: '#ffb000', textSecondary: '#b37b00', textMuted: '#4d3500',
    correct: '#ffb000', incorrect: '#ff3333', extra: '#b30000',
    caret: '#ffb000', caretGlow: 'rgba(255, 176, 0, 0.5)', accent: '#ffb000', accentHover: '#ffd666',
    border: '#4d3500', cardBg: '#291900', cardBorder: '#4d3500', shadowColor: 'rgba(255,176,0,0.1)', surface: '#1a1000', surfaceHover: '#291900', divider: '#4d3500'
  },

  // ─── 8. NEUMORPHIC & SOFT UI ──────────────────────────────────────────
  neumorphDark: {
    name: 'neumorphDark', label: 'Neumorph Dark', group: 'dark', preview: '#00d2ff',
    background: '#292d32', backgroundSecondary: '#292d32', textPrimary: '#e0e5ec', textSecondary: '#9ba4b5', textMuted: '#525a6a',
    correct: '#e0e5ec', incorrect: '#ff4b4b', extra: '#c22a2a',
    caret: '#00d2ff', caretGlow: 'rgba(0, 210, 255, 0.4)', accent: '#00d2ff', accentHover: '#3a7bd5',
    border: '#292d32', cardBg: '#292d32', cardBorder: '#292d32', shadowColor: '5px 5px 10px rgba(0,0,0,0.3), -5px -5px 10px rgba(70,70,70,0.1)', surface: '#292d32', surfaceHover: '#30343a', divider: '#3a4049'
  },
  neumorphLight: {
    name: 'neumorphLight', label: 'Neumorph Pearl', group: 'light', preview: '#3a7bd5',
    background: '#e0e5ec', backgroundSecondary: '#e0e5ec', textPrimary: '#2d3436', textSecondary: '#636e72', textMuted: '#b2bec3',
    correct: '#2d3436', incorrect: '#d63031', extra: '#a01b1b',
    caret: '#3a7bd5', caretGlow: 'rgba(58, 123, 213, 0.2)', accent: '#3a7bd5', accentHover: '#00d2ff',
    border: '#e0e5ec', cardBg: '#e0e5ec', cardBorder: '#e0e5ec', shadowColor: '5px 5px 10px rgb(163,177,198,0.4), -5px -5px 10px rgba(255,255,255,0.6)', surface: '#e0e5ec', surfaceHover: '#ebf0f5', divider: '#d1d8e0'
  },
  neumorphSand: {
    name: 'neumorphSand', label: 'Neumorph Sand', group: 'light', preview: '#d9a05b',
    background: '#e6ded5', backgroundSecondary: '#e6ded5', textPrimary: '#362f2d', textSecondary: '#8a7f76', textMuted: '#c4b8ab',
    correct: '#362f2d', incorrect: '#b83b3b', extra: '#8a2020',
    caret: '#d9a05b', caretGlow: 'rgba(217, 160, 91, 0.2)', accent: '#d9a05b', accentHover: '#c48b47',
    border: '#e6ded5', cardBg: '#e6ded5', cardBorder: '#e6ded5', shadowColor: '5px 5px 10px rgba(181,171,159,0.5), -5px -5px 10px rgba(255,255,255,0.4)', surface: '#e6ded5', surfaceHover: '#efe8df', divider: '#c4b8ab'
  },
  neumorphSlate: {
    name: 'neumorphSlate', label: 'Neumorph Slate', group: 'dark', preview: '#6ee7b7',
    background: '#1f2937', backgroundSecondary: '#1f2937', textPrimary: '#f3f4f6', textSecondary: '#9ca3af', textMuted: '#4b5563',
    correct: '#f3f4f6', incorrect: '#f87171', extra: '#b91c1c',
    caret: '#6ee7b7', caretGlow: 'rgba(110, 231, 183, 0.4)', accent: '#6ee7b7', accentHover: '#34d399',
    border: '#1f2937', cardBg: '#1f2937', cardBorder: '#1f2937', shadowColor: '5px 5px 10px rgba(0,0,0,0.4), -5px -5px 10px rgba(55,65,81,0.2)', surface: '#1f2937', surfaceHover: '#374151', divider: '#374151'
  },
  neumorphCloud: {
    name: 'neumorphCloud', label: 'Neumorph Cloud', group: 'light', preview: '#818cf8',
    background: '#f3f4f6', backgroundSecondary: '#f3f4f6', textPrimary: '#111827', textSecondary: '#6b7280', textMuted: '#d1d5db',
    correct: '#111827', incorrect: '#ef4444', extra: '#991b1b',
    caret: '#818cf8', caretGlow: 'rgba(129, 140, 248, 0.2)', accent: '#818cf8', accentHover: '#6366f1',
    border: '#f3f4f6', cardBg: '#f3f4f6', cardBorder: '#f3f4f6', shadowColor: '5px 5px 10px rgba(209,213,219,0.5), -5px -5px 10px rgba(255,255,255,0.8)', surface: '#f3f4f6', surfaceHover: '#ffffff', divider: '#e5e7eb'
  },

  // ─── 9. PLAYFUL & ANIMATED ────────────────────────────────────────────
  toyBoxLight: {
    name: 'toyBoxLight', label: 'Toy Box', group: 'light', preview: '#ffcc00',
    background: '#ffffff', backgroundSecondary: '#f0f8ff', textPrimary: '#002244', textSecondary: '#0066cc', textMuted: '#99ccff',
    correct: '#002244', incorrect: '#ff3333', extra: '#cc0000',
    caret: '#ffcc00', caretGlow: 'rgba(255, 204, 0, 0.3)', accent: '#ffcc00', accentHover: '#ff9900',
    border: '#cce6ff', cardBg: '#f0f8ff', cardBorder: '#cce6ff', shadowColor: 'rgba(0,102,204,0.06)', surface: '#ffffff', surfaceHover: '#e6f2ff', divider: '#99ccff'
  },
  monsterFur: {
    name: 'monsterFur', label: 'Monster Fur', group: 'dark', preview: '#00ffcc',
    background: '#2b0057', backgroundSecondary: '#400080', textPrimary: '#ffffff', textSecondary: '#b366ff', textMuted: '#6600cc',
    correct: '#ffffff', incorrect: '#ff0066', extra: '#cc0052',
    caret: '#00ffcc', caretGlow: 'rgba(0, 255, 204, 0.5)', accent: '#00ffcc', accentHover: '#00ccaa',
    border: '#5c00b3', cardBg: '#400080', cardBorder: '#5c00b3', shadowColor: 'rgba(0,0,0,0.3)', surface: '#2b0057', surfaceHover: '#400080', divider: '#6600cc'
  },
  spaceRanger: {
    name: 'spaceRanger', label: 'Space Ranger', group: 'light', preview: '#66ff00',
    background: '#f2f2f2', backgroundSecondary: '#ffffff', textPrimary: '#333333', textSecondary: '#6600cc', textMuted: '#cccccc',
    correct: '#333333', incorrect: '#ff0000', extra: '#990000',
    caret: '#66ff00', caretGlow: 'rgba(102, 255, 0, 0.3)', accent: '#66ff00', accentHover: '#00ccff',
    border: '#d9d9d9', cardBg: '#ffffff', cardBorder: '#d9d9d9', shadowColor: 'rgba(102,0,204,0.05)', surface: '#f2f2f2', surfaceHover: '#e6e6e6', divider: '#cccccc'
  },
  balloonHouse: {
    name: 'balloonHouse', label: 'Balloon House', group: 'light', preview: '#ff66b3',
    background: '#e6f7ff', backgroundSecondary: '#ffffff', textPrimary: '#003366', textSecondary: '#3399ff', textMuted: '#99d6ff',
    correct: '#003366', incorrect: '#ff3333', extra: '#cc0000',
    caret: '#ff66b3', caretGlow: 'rgba(255, 102, 179, 0.3)', accent: '#ff66b3', accentHover: '#ffcc00',
    border: '#b3e0ff', cardBg: '#ffffff', cardBorder: '#b3e0ff', shadowColor: 'rgba(0,51,102,0.04)', surface: '#e6f7ff', surfaceHover: '#ccf0ff', divider: '#99d6ff'
  },
  deepOcean: {
    name: 'deepOcean', label: 'Deep Ocean', group: 'dark', preview: '#ff6600',
    background: '#001a33', backgroundSecondary: '#002b5e', textPrimary: '#e6f2ff', textSecondary: '#3399ff', textMuted: '#004080',
    correct: '#e6f2ff', incorrect: '#ff3333', extra: '#cc0000',
    caret: '#ff6600', caretGlow: 'rgba(255, 102, 0, 0.5)', accent: '#ff6600', accentHover: '#ff9933',
    border: '#004080', cardBg: '#002b5e', cardBorder: '#004080', shadowColor: 'rgba(0,0,0,0.5)', surface: '#001a33', surfaceHover: '#002b5e', divider: '#004080'
  },

  // ─── 10. MONOCHROMATIC & HIGH FOCUS ───────────────────────────────────
  pureBlack: {
    name: 'pureBlack', label: 'Pure Black', group: 'dark', preview: '#ffffff',
    background: '#000000', backgroundSecondary: '#0a0a0a', textPrimary: '#ffffff', textSecondary: '#888888', textMuted: '#333333',
    correct: '#ffffff', incorrect: '#ff3333', extra: '#cc0000',
    caret: '#ffffff', caretGlow: 'rgba(255, 255, 255, 0.4)', accent: '#ffffff', accentHover: '#cccccc',
    border: '#222222', cardBg: '#0a0a0a', cardBorder: '#222222', shadowColor: 'rgba(255,255,255,0.05)', surface: '#000000', surfaceHover: '#111111', divider: '#333333'
  },
  eInkScreen: {
    name: 'eInkScreen', label: 'E-Ink Display', group: 'light', preview: '#000000',
    background: '#ffffff', backgroundSecondary: '#f5f5f5', textPrimary: '#000000', textSecondary: '#555555', textMuted: '#aaaaaa',
    correct: '#000000', incorrect: '#d90000', extra: '#8a0000',
    caret: '#000000', caretGlow: 'rgba(0, 0, 0, 0.1)', accent: '#000000', accentHover: '#333333',
    border: '#dddddd', cardBg: '#f5f5f5', cardBorder: '#dddddd', shadowColor: 'rgba(0,0,0,0.05)', surface: '#ffffff', surfaceHover: '#eeeeee', divider: '#cccccc'
  },
  graphite: {
    name: 'graphite', label: 'Graphite Pencil', group: 'dark', preview: '#cccccc',
    background: '#1a1a1a', backgroundSecondary: '#242424', textPrimary: '#cccccc', textSecondary: '#777777', textMuted: '#444444',
    correct: '#cccccc', incorrect: '#ff6666', extra: '#b30000',
    caret: '#cccccc', caretGlow: 'rgba(204, 204, 204, 0.3)', accent: '#cccccc', accentHover: '#ffffff',
    border: '#333333', cardBg: '#242424', cardBorder: '#333333', shadowColor: 'rgba(0,0,0,0.4)', surface: '#1a1a1a', surfaceHover: '#242424', divider: '#444444'
  },
  newspaper: {
    name: 'newspaper', label: 'Morning Paper', group: 'light', preview: '#111111',
    background: '#f2efe9', backgroundSecondary: '#ffffff', textPrimary: '#111111', textSecondary: '#595959', textMuted: '#a6a6a6',
    correct: '#111111', incorrect: '#cc0000', extra: '#880000',
    caret: '#111111', caretGlow: 'rgba(17, 17, 17, 0.15)', accent: '#111111', accentHover: '#444444',
    border: '#d9d4cc', cardBg: '#ffffff', cardBorder: '#d9d4cc', shadowColor: 'rgba(0,0,0,0.04)', surface: '#f2efe9', surfaceHover: '#e6e2d8', divider: '#cccccc'
  },
  sepiaFocus: {
    name: 'sepiaFocus', label: 'Sepia Focus', group: 'light', preview: '#4a3f35',
    background: '#fcf8f2', backgroundSecondary: '#ffffff', textPrimary: '#2b241e', textSecondary: '#8c7d6b', textMuted: '#cccccc',
    correct: '#2b241e', incorrect: '#cc3333', extra: '#990000',
    caret: '#4a3f35', caretGlow: 'rgba(74, 63, 53, 0.15)', accent: '#4a3f35', accentHover: '#2b241e',
    border: '#e6dfd3', cardBg: '#ffffff', cardBorder: '#e6dfd3', shadowColor: 'rgba(43,36,30,0.03)', surface: '#fcf8f2', surfaceHover: '#f5eedc', divider: '#e6dfd3'
  },
  
  // ─── MINIMAL / CLASSIC PAIR ──────────────────────────────────────────
  obsidian: {
    name: "obsidian",
    label: "Obsidian Classic",
    group: "dark",
    preview: "#e2b714",
    background: "#0d0d12",
    backgroundSecondary: "#14141c",
    textPrimary: "#eaeaea",
    textSecondary: "#a0a0ab",
    textMuted: "#51515e",
    correct: "#eaeaea",
    incorrect: "#e64f5d",
    extra: "#a23f4b",
    caret: "#e2b714",
    caretGlow: "rgba(226, 183, 20, 0.4)",
    accent: "#e2b714",
    accentHover: "#f5c61d",
    border: "#2a2a35",
    cardBg: "#14141c",
    cardBorder: "#23232e",
    shadowColor: "rgba(0,0,0,0.5)",
    surface: "#181822",
    surfaceHover: "#20202d",
    divider: "#2a2a35",
  },
  quartzLight: {
    name: "quartzLight",
    label: "Quartz Clean",
    group: "light",
    preview: "#007aff",
    background: "#f2f2f7",
    backgroundSecondary: "#ffffff",
    textPrimary: "#1c1c1e",
    textSecondary: "#8e8e93",
    textMuted: "#c7c7cc",
    correct: "#1c1c1e",
    incorrect: "#ff3b30",
    extra: "#c91f16",
    caret: "#007aff",
    caretGlow: "rgba(0, 122, 255, 0.25)",
    accent: "#007aff",
    accentHover: "#005bb5",
    border: "#e5e5ea",
    cardBg: "#ffffff",
    cardBorder: "#e5e5ea",
    shadowColor: "rgba(0, 0, 0, 0.05)",
    surface: "#ffffff",
    surfaceHover: "#f2f2f7",
    divider: "#d1d1d6",
  },
};

export const themeKeys = Object.keys(themes) as Array<keyof typeof themes>;

export const darkThemes = themeKeys.filter((k) => themes[k]?.group === "dark");
export const lightThemes = themeKeys.filter(
  (k) => themes[k]?.group === "light",
);

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.style.colorScheme = theme.group === 'light' ? 'light' : 'dark';
  root.dataset.theme = theme.name;
  root.style.setProperty("--th-background", theme.background);
  root.style.setProperty(
    "--th-background-secondary",
    theme.backgroundSecondary,
  );
  root.style.setProperty("--th-text-primary", theme.textPrimary);
  root.style.setProperty("--th-text-secondary", `color-mix(in srgb, ${theme.textPrimary} 78%, ${theme.background})`);
  root.style.setProperty("--th-text-muted", `color-mix(in srgb, ${theme.textPrimary} 60%, ${theme.background})`);
  root.style.setProperty("--th-correct", theme.correct);
  root.style.setProperty("--th-incorrect", theme.incorrect);
  root.style.setProperty("--th-extra", theme.extra);
  root.style.setProperty("--th-caret", theme.caret);
  root.style.setProperty("--th-caret-glow", theme.caretGlow);
  root.style.setProperty("--th-accent", theme.accent);
  root.style.setProperty("--th-accent-hover", theme.accentHover);
  root.style.setProperty("--th-border", theme.border);
  root.style.setProperty("--th-card-bg", theme.cardBg);
  root.style.setProperty("--th-card-border", theme.cardBorder);

  // V2 Classic Extended tokens
  root.style.setProperty("--th-shadow-color", theme.shadowColor);
  root.style.setProperty("--th-shadow-subtle", `0 1px 2px ${theme.shadowColor}`);
  root.style.setProperty("--th-shadow-floating", `0 10px 35px ${theme.shadowColor}`);
  root.style.setProperty("--th-surface", theme.surface);
  root.style.setProperty("--th-surface-hover", theme.surfaceHover);
  root.style.setProperty("--th-divider", theme.divider);
}
