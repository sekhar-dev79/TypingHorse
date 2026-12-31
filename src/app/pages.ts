import { guides, type Guide } from '../data/guides';
import { gameNames, gameRoutes, type AppMode, type GameRoute } from './routes';

/** The address search engines should keep. The one without www leads here. */
export const SITE = 'https://www.typinghorse.com';
export interface PageInfo {
  path: string; title: string; description: string;
  /** False for pages that only mean something to the person using them. */
  found: boolean;
  image: string; guide?: Guide;
}

export interface TestLength { slug: string; seconds: number; title: string; description: string; about: string[] }
export const testLengths: TestLength[] = [
  { slug: '15-seconds', seconds: 15, title: '15 second typing test', description: 'A free 15 second typing test. One quick sprint to see your top speed in words per minute.', about: ['Fifteen seconds shows your top speed, not the one you keep up all day. Expect a higher number than in a longer test.', 'It is short enough that one mistake changes the result a lot. Take three runs and look at the middle one.'] },
  { slug: '30-seconds', seconds: 30, title: '30 second typing test', description: 'A free 30 second typing test with your speed, accuracy and the keys that slowed you down.', about: ['Half a minute is long enough to settle in and short enough to do between two tasks.', 'It suits a daily check: one run in the morning, on the same kind of text.'] },
  { slug: '1-minute', seconds: 60, title: '1 minute typing test', description: 'A free 1 minute typing test. See your words per minute and accuracy, then watch your run again key by key.', about: ['One minute is the usual length for a typing test, so it is the best number to compare with other people.', 'Forty words a minute is fine for everyday writing. Sixty is comfortable for most office work.'] },
  { slug: '2-minutes', seconds: 120, title: '2 minute typing test', description: 'A free 2 minute typing test that shows whether you can hold your speed.', about: ['After the first minute the early rush is gone. What is left is close to your real working speed.', 'Look at the speed line in the result. If it falls in the second half, start a little slower next time.'] },
  { slug: '5-minutes', seconds: 300, title: '5 minute typing test', description: 'A free 5 minute typing test for steady speed and accuracy, like the ones used for jobs and exams.', about: ['Many job and exam tests take five minutes. They check whether you stay accurate when your hands get tired.', 'Begin at a pace you could keep up for ten minutes. Sit well before you start, and keep your shoulders loose.'] },
];
export const testLengthFor = (slug: string | null) => testLengths.find(row => row.slug === slug) ?? null;

const modes: Record<AppMode, { title: string; description: string; hidden?: true; image?: string }> = {
  today: { title: 'Free typing practice, tests and games', description: 'Learn to type for free. A short daily plan, a step-by-step course, typing tests, drills for your weak keys and nineteen games. No account needed.' },
  learn: { title: 'Learn touch typing for free', description: 'A free step-by-step touch typing course. One key at a time, with a finger guide and reviews that make it stick.', image: 'learn' },
  practice: { title: 'Typing practice for your weak keys', description: 'Free typing drills built from the keys, letter pairs and words that slow you down. Also books, numbers, code and your own text.' },
  test: { title: 'Free typing speed test', description: 'Measure your typing speed and accuracy, watch your run again key by key, and see which keys to work on.', image: 'test' },
  games: { title: 'Free typing games', description: 'Nineteen free typing games, seven of them in 3D, for speed, accuracy, memory, numbers, symbols and keyboard shortcuts.', image: 'games' },
  leaderboards: { title: 'Typing leaderboards', description: 'See who types fastest today, this week and of all time, in every speed test and all nineteen typing games.', image: 'race' },
  guides: { title: 'Typing guides', description: 'Short answers about typing: a good speed, finger placement, typing faster, learning touch typing and typing for kids.', image: 'learn' },
  activity: { title: 'Your progress', description: 'Your typing speed, accuracy, streak and key map over time.', hidden: true },
  profile: { title: 'Goals', description: 'Set your typing goals and see where you stand.', hidden: true },
  settings: { title: 'Settings', description: 'Text size, cursor, sounds, rules and themes.', hidden: true },
  privacy: { title: 'Privacy', description: 'What TypingHorse stores and why.' },
  terms: { title: 'Terms', description: 'The terms for using TypingHorse.' },
  support: { title: 'Support and feedback', description: 'Get help with TypingHorse or share an idea.' },
};
const gameNotes: Record<GameRoute, string> = {
  ride: 'Gallop through the countryside in 3D and jump a fence with every word you type.', comet: 'A 3D space typing game. Type the words to shoot down rocks before they reach the planet.', bullseye: 'A 3D archery typing game. Ten arrows, and the cleaner you type, the closer they land.',
  tower: 'A 3D typing game about building. Every clean word sets a floor down straight, and every slip pushes one off centre.', flight: 'A 3D flying game that runs on typing. Keep a steady pace and steer through ring after ring.', lanterns: 'A 3D memory and typing game. Remember the glowing words, then type them to set the lanterns free.',
  race: 'A typing race on a 3D course. Ride against steady horses, strangers or your friends.', jump: 'Type each word before the fence and the horse clears it. One minute, for speed.', reflex: 'Falling letters and words come at your keyboard. Type them before they reach the middle.', kingdom: 'An easy typing adventure through five worlds, one row of keys at a time, with no clock.',
  garden: 'A calm typing game for beginners. Grow a plant from each pair of letters that belongs together.', rhythm: 'One key on every beat. A typing game that makes your hands move evenly.', flashback: 'See a sentence, then type it from memory once it is gone.', dictation: 'Listen to a sentence and type what you hear. Good for spelling too.',
  proofreader: 'Find the mistake in the text and fix it with as few keys as you can.', checkout: 'Number typing practice as a game. Type prices and codes without looking at the keys.', dispatch: 'Data entry practice as a game. Fill in names, routes and parcel numbers.', shortcuts: 'Learn the keyboard shortcuts that save you the mouse, one at a time.', vault: 'Typing practice for brackets, quotes and symbols. Open eight locks.',
};
const pictured: GameRoute[] = ['ride', 'comet', 'bullseye', 'tower', 'flight', 'lanterns', 'race'];

/** Everything a browser tab, a search engine or a shared link needs to know about one address. */
export function pageInfo(mode: AppMode, game: GameRoute | null = null, detail: string | null = null): PageInfo {
  if (mode === 'games' && game) return { path: `/games/${game}`, title: `${gameNames[game]}, a free typing game`, description: gameNotes[game], found: true, image: pictured.includes(game) ? game : 'games' };
  const length = mode === 'test' ? testLengthFor(detail) : null, guide = mode === 'guides' ? guides.find(row => row.slug === detail) : undefined;
  if (length) return { path: `/test/${length.slug}`, title: length.title, description: length.description, found: true, image: 'test' };
  if (mode === 'test' && detail === 'daily') return { path: '/test/daily', title: 'Daily typing test', description: 'One short text a day, the same for everyone. Type it, compare on the leaderboard and share your result.', found: true, image: 'test' };
  if (guide) return { path: `/guides/${guide.slug}`, title: guide.title, description: guide.summary, found: true, image: 'learn', guide };
  const page = modes[mode];
  return { path: mode === 'today' ? '/' : `/${mode}`, title: page.title, description: page.description, found: !page.hidden, image: page.image ?? 'home' };
}
/** Every address there is. The build writes a page for each, and any other address is "not found". */
export const everyPage = (): PageInfo[] => [
  ...(Object.keys(modes) as AppMode[]).map(mode => pageInfo(mode)), ...testLengths.map(row => pageInfo('test', null, row.slug)), pageInfo('test', null, 'daily'),
  ...gameRoutes.map(game => pageInfo('games', game)), ...guides.map(guide => pageInfo('guides', null, guide.slug)),
];
export const fullTitle = (page: PageInfo) => `${page.title} \u00b7 TypingHorse`;
