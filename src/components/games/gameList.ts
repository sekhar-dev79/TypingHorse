import { gameNames, type GameRoute } from '../../app/routes';

export type GameSkill = 'Speed' | 'Accuracy' | 'Memory' | 'Real work';
export interface GameInfo { id: GameRoute; title: string; skill: GameSkill; does: string; length: string; easy?: boolean }
const list: Omit<GameInfo, 'title'>[] = [
  { id: 'jump', skill: 'Speed', does: 'Type the word before the fence, and the horse clears it.', length: '1 min' },
  { id: 'race', skill: 'Speed', does: 'Race steady horses, strangers or your friends.', length: '1–3 min' },
  { id: 'reflex', skill: 'Speed', does: 'Catch falling keys and words before they reach the middle.', length: '1 min', easy: true },
  { id: 'kingdom', skill: 'Accuracy', does: 'Ride through five worlds, one row of keys at a time.', length: 'No clock', easy: true },
  { id: 'garden', skill: 'Accuracy', does: 'Grow a plant from each pair of letters that belongs together.', length: '2 min', easy: true },
  { id: 'rhythm', skill: 'Accuracy', does: 'One key on every beat, until your hands move evenly.', length: '30 s' },
  { id: 'flashback', skill: 'Memory', does: 'See a sentence, then type it once it is gone.', length: '3 min' },
  { id: 'dictation', skill: 'Memory', does: 'Listen, then type. Good for spelling too.', length: '3 min' },
  { id: 'proofreader', skill: 'Real work', does: 'Find the mistake and fix it with the fewest keys.', length: '3 min' },
  { id: 'checkout', skill: 'Real work', does: 'Prices and codes, typed without looking at the numbers.', length: '1 min' },
  { id: 'dispatch', skill: 'Real work', does: 'Fill in forms with names, routes and parcel numbers.', length: '2 min' },
  { id: 'shortcuts', skill: 'Real work', does: 'Learn the keys that save you the mouse.', length: '2 min' },
  { id: 'vault', skill: 'Real work', does: 'Brackets, quotes and symbols that open eight locks.', length: '3 min' },
];
export const gameList: GameInfo[] = list.map(game => ({ ...game, title: gameNames[game.id] }));
export const gameSkills: GameSkill[] = ['Speed', 'Accuracy', 'Memory', 'Real work'];
