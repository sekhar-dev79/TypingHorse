export type AppMode = 'today' | 'learn' | 'practice' | 'test' | 'games' | 'leaderboards' | 'guides' | 'activity' | 'profile' | 'settings' | 'privacy' | 'terms' | 'support';
export const appModes: AppMode[] = ['today', 'learn', 'practice', 'test', 'games', 'leaderboards', 'guides', 'activity', 'profile', 'settings', 'privacy', 'terms', 'support'];

export const gameRoutes = ['ride', 'comet', 'bullseye', 'tower', 'flight', 'lanterns', 'reflex', 'race', 'kingdom', 'jump', 'rhythm', 'proofreader', 'vault', 'garden', 'dispatch', 'flashback', 'dictation', 'checkout', 'shortcuts'] as const;
export type GameRoute = typeof gameRoutes[number];
export const gameNames: Record<GameRoute, string> = {
  ride: 'Wild Ride', comet: 'Comet Watch', bullseye: 'Bullseye', tower: 'Sky Tower', flight: 'Ring Flight', lanterns: 'Lantern Lake',
  reflex: 'Keyboard Defender', race: 'Typing Grand Prix', kingdom: 'Kingdom Trail', jump: 'Clear Round', rhythm: 'Rhythm Trail', proofreader: 'Proofreader',
  vault: 'Symbol Vault', garden: 'Key Garden', dispatch: 'Dispatch Desk', flashback: 'Flashback', dictation: 'Dictation', checkout: 'Checkout', shortcuts: 'Shortcut School',
};

export const pathFor = (mode: AppMode, game?: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${mode === 'today' ? '' : mode}${game ? `/${game}` : ''}`;
const isRaceInvite = () => /^#race=[A-F0-9]{12}$/i.test(window.location.hash);
const segments = () => window.location.pathname.slice(import.meta.env.BASE_URL.length - 1).split('/').filter(Boolean);

export function modeFromLocation(): AppMode {
  if (isRaceInvite()) return 'games';
  const first = segments()[0] as AppMode | undefined;
  return first && appModes.includes(first) ? first : 'today';
}
/** The second part of an address: a guide, a length of test, or the daily ride. */
export const detailFromLocation = () => isRaceInvite() ? null : segments()[1] ?? null;
export function gameFromLocation(): GameRoute | null {
  if (isRaceInvite()) return 'race';
  const [mode, game] = segments();
  return mode === 'games' && gameRoutes.includes(game as GameRoute) ? game as GameRoute : null;
}
