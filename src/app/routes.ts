export type AppMode = 'today' | 'learn' | 'practice' | 'test' | 'games' | 'activity' | 'profile' | 'settings' | 'privacy' | 'terms' | 'support';
export const appModes: AppMode[] = ['today', 'learn', 'practice', 'test', 'games', 'activity', 'profile', 'settings', 'privacy', 'terms', 'support'];

export const gameRoutes = ['ride', 'comet', 'bullseye', 'tower', 'flight', 'lanterns', 'reflex', 'race', 'kingdom', 'jump', 'rhythm', 'proofreader', 'vault', 'garden', 'dispatch', 'flashback', 'dictation', 'checkout', 'shortcuts'] as const;
export type GameRoute = typeof gameRoutes[number];
export const gameNames: Record<GameRoute, string> = {
  ride: 'Wild Ride', comet: 'Comet Watch', bullseye: 'Bullseye', tower: 'Sky Tower', flight: 'Ring Flight', lanterns: 'Lantern Lake',
  reflex: 'Keyboard Defender', race: 'Typing Grand Prix', kingdom: 'Kingdom Trail', jump: 'Clear Round', rhythm: 'Rhythm Trail', proofreader: 'Proofreader',
  vault: 'Symbol Vault', garden: 'Key Garden', dispatch: 'Dispatch Desk', flashback: 'Flashback', dictation: 'Dictation', checkout: 'Checkout', shortcuts: 'Shortcut School',
};

/** Browser titles and descriptions, so tabs, history and shared links say where they lead. */
export const pageMeta: Record<AppMode, { title: string; description: string }> = {
  today: { title: 'Learn to type, one stride at a time', description: 'A free typing trainer with a short daily plan, a step-by-step course, focused drills, speed tests and games.' },
  learn: { title: 'Learn to type', description: 'A step-by-step touch typing course. One key at a time, with a finger coach and reviews that make it stick.' },
  practice: { title: 'Practice', description: 'Typing drills built from the keys and letter pairs that slow you down, plus learning one letter at a time, typing a whole book, numbers, code or your own text.' },
  test: { title: 'Typing speed test', description: 'Measure your typing speed and accuracy, watch your run again key by key, then see exactly which keys to work on.' },
  games: { title: 'Typing games', description: 'Nineteen typing games, seven of them in 3D, for speed, accuracy, memory, numbers, symbols and keyboard shortcuts.' },
  activity: { title: 'Your progress', description: 'Your typing speed, accuracy, streak and key map over time.' },
  profile: { title: 'Goals', description: 'Set your typing goals and see where you stand.' },
  settings: { title: 'Settings', description: 'Text size, caret, sounds, challenge rules and themes.' },
  privacy: { title: 'Privacy', description: 'What TypingHorse stores and why.' },
  terms: { title: 'Terms', description: 'The terms for using TypingHorse.' },
  support: { title: 'Support and feedback', description: 'Get help or share an idea.' },
};

export const pathFor = (mode: AppMode, game?: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${mode}${game ? `/${game}` : ''}`;
const isRaceInvite = () => /^#race=[A-F0-9]{12}$/i.test(window.location.hash);
const segments = () => window.location.pathname.slice(import.meta.env.BASE_URL.length - 1).split('/').filter(Boolean);

export function modeFromLocation(): AppMode {
  if (isRaceInvite()) return 'games';
  const first = segments()[0] as AppMode | undefined;
  return first && appModes.includes(first) ? first : 'today';
}
/** The daily ride has its own address, so it can be shared. */
export const dailyFromLocation = () => segments()[0] === 'test' && segments()[1] === 'daily';
export function gameFromLocation(): GameRoute | null {
  if (isRaceInvite()) return 'race';
  const [mode, game] = segments();
  return mode === 'games' && gameRoutes.includes(game as GameRoute) ? game as GameRoute : null;
}
