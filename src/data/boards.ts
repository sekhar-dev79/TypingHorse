import { gameNames, gameRoutes, type GameRoute } from '../app/routes';
import { bowLevels } from '../components/games/bowRules';
import { checkoutLevels } from '../components/games/checkoutRules';
import { cometLevels } from '../components/games/cometRules';
import { dictationLevels } from '../components/games/dictationRules';
import { flightLevels } from '../components/games/flightRules';
import { worlds } from '../components/games/journeyRules';
import { jumpLevels } from '../components/games/jumpRules';
import { lanternLevels } from '../components/games/lanternRules';
import { rideLevels } from '../components/games/rideRules';
import { towerLevels } from '../components/games/towerRules';

/** What a board counts: words a minute, points, or minutes typed. */
export type BoardUnit = 'speed' | 'score' | 'minutes';
export interface BoardInfo {
  id: string; group: 'tests' | 'daily' | 'practice' | GameRoute; title: string; label: string; unit: BoardUnit;
  /** The name runs are saved under. A % stands for anything. Empty for boards that are filled another way. */
  mode: string;
  /** More than this, in all or for each second played, cannot be real. */
  most: number; perSecond: number; accuracy: number;
}

const FASTEST = 230;
const tests: BoardInfo[] = [
  ...[15, 30, 60, 120, 300].map((seconds): BoardInfo => ({ id: `test-${seconds}`, group: 'tests', title: seconds < 60 ? `${seconds} second test` : `${seconds / 60} minute test`, label: seconds < 60 ? `${seconds} s` : `${seconds / 60} min`, unit: 'speed', mode: `Simple English \u00b7 ${seconds}s`, most: FASTEST, perSecond: 0, accuracy: 80 })),
  ...[10, 25, 50, 100].map((count): BoardInfo => ({ id: `words-${count}`, group: 'tests', title: `${count} word test`, label: `${count} words`, unit: 'speed', mode: `Simple English \u00b7 ${count} words`, most: FASTEST, perSecond: 0, accuracy: 80 })),
];

interface Rules { levels: { id: string; label: string; /** The end of the saved name. */ mode?: string }[]; most: number; perSecond?: number; unit?: BoardUnit; accuracy?: number }
const one = [{ id: '', label: 'All runs', mode: '' }], named = (rows: readonly { id: string; label: string }[]) => rows.map(({ id, label }) => ({ id, label, mode: label }));
const paces = [['easy', 'easy'], ['normal', 'normal'], ['hard', 'hard']] as const;
const games: Record<GameRoute, Rules> = {
  ride: { levels: named(rideLevels), most: 1_000_000, perSecond: 400 }, comet: { levels: named(cometLevels), most: 1_000_000, perSecond: 400 }, bullseye: { levels: named(bowLevels), most: 100 },
  tower: { levels: named(towerLevels), most: 1_000_000, perSecond: 400 }, flight: { levels: named(flightLevels), most: 4000 }, lanterns: { levels: lanternLevels.map(({ id, label }) => ({ id, label: `From ${label.toLowerCase()}`, mode: `from ${label.toLowerCase()}` })), most: 8500 },
  race: { levels: [{ id: '', label: 'All courses', mode: '%' }], most: FASTEST, unit: 'speed', accuracy: 80 },
  kingdom: { levels: worlds.map((world, index) => ({ id: String(index + 1), label: world.name, mode: world.name })), most: FASTEST, unit: 'speed', accuracy: 95 },
  jump: { levels: named(jumpLevels), most: 3200 }, checkout: { levels: named(checkoutLevels), most: 6000 }, dictation: { levels: named(dictationLevels), most: 1000 },
  reflex: { most: 12000, perSecond: 200, levels: [['words', 'Words', ''], ['letters', 'Single keys', ' \u00b7 all letters'], ['grid', 'Signals', '']].flatMap(([id, title, end]) => paces.map(([pace, label]) => ({ id: `${id}-${pace}`, label: `${title}, ${label}`, mode: `${title} \u00b7 ${pace}${end}` }))) },
  rhythm: { levels: [60, 90, 120, 160].map(tempo => ({ id: String(tempo), label: `${tempo} beats`, mode: `${tempo} beats a minute` })), most: 2400 },
  flashback: { levels: [4, 7, 10].map(first => ({ id: String(first), label: `From ${first} words`, mode: `from ${first} words` })), most: 3000 },
  vault: { levels: [['easy', 'Numbers'], ['normal', 'Symbols'], ['hard', 'Code']].map(([id, label]) => ({ id: id!, label: label!, mode: id! })), most: 800 },
  shortcuts: { levels: [{ id: 'windows', label: 'Windows', mode: 'Windows' }, { id: 'mac', label: 'Mac', mode: 'Mac' }], most: 2400 },
  proofreader: { levels: one, most: 800 }, garden: { levels: one, most: 3000 }, dispatch: { levels: one, most: 3000 },
};
export const boards: BoardInfo[] = [
  { id: 'daily', group: 'daily', title: 'Daily ride', label: 'Daily ride', unit: 'speed', mode: '', most: FASTEST, perSecond: 0, accuracy: 80 },
  { id: 'practice', group: 'practice', title: 'Most practice', label: 'Most practice', unit: 'minutes', mode: '', most: 240, perSecond: 0, accuracy: 0 },
  ...tests,
  ...gameRoutes.flatMap(game => { const rules = games[game]; return rules.levels.map((level): BoardInfo => ({ id: level.id ? `${game}-${level.id}` : game, group: game, title: gameNames[game], label: level.label, unit: rules.unit ?? 'score', mode: gameNames[game] + (level.mode ? ` \u00b7 ${level.mode}` : ''), most: rules.most, perSecond: rules.perSecond ?? 0, accuracy: rules.accuracy ?? 0 })); }),
];
export const boardById = (id: string) => boards.find(board => board.id === id);
/** The board a saved run belongs to, if there is one. */
export const boardForRun = (kind: string, mode: string) => boards.find(board => board.mode && (board.group === 'tests') === (kind === 'test') && (kind === 'test' || kind === 'game') && (board.mode.endsWith('%') ? mode.startsWith(board.mode.slice(0, -1)) : mode === board.mode));
