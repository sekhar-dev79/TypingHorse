import { passages } from '../../data/passages';

export const RECALL_ROUNDS = 6;
/** Sentences short enough to hold in your head, by number of words. */
const short = ['The kettle is singing.', 'Leave the gate open.', 'We met by chance.', 'Rain is on its way.', 'The road bends left.', 'My brother bakes bread.', 'Pack a warm coat.', 'The shop closes early.', 'Birds sing before dawn.', 'Close the window, please.', 'Dinner is almost ready.', 'She walks to work.', 'The river froze again.', 'Keep the receipt safe.', 'Our train leaves soon.', 'The lamp needs a new bulb.', 'We planted beans last week.', 'The old clock runs slow.'];
export const recallSentences = [...short, ...new Set(passages.flatMap(passage => passage.text.match(/.+?[.!?]"?(?=\s|$)/g) ?? []).map(sentence => sentence.trim()).filter(sentence => !sentence.includes('"') && !/\d/.test(sentence)))];

/** The unused sentence closest to the wanted length. */
export function pickSentence(words: number, used: readonly string[], random = Math.random): string {
  const free = recallSentences.filter(sentence => !used.includes(sentence));
  const distance = (sentence: string) => Math.abs(sentence.split(' ').length - words);
  const nearest = Math.min(...free.map(distance));
  const fits = free.filter(sentence => distance(sentence) <= nearest + (nearest === 0 ? 0 : 1));
  return fits[Math.floor(random() * fits.length)]!;
}
export const bareWord = (word: string) => word.toLowerCase().replace(/[^a-z0-9']/g, '');
export interface RecalledWord { word: string; right: boolean }

/** Lines the answer up with the sentence, so one missing word does not spoil the rest. Case and punctuation are not counted. */
export function compareRecall(target: string, answer: string): RecalledWord[] {
  const wanted = target.split(/\s+/).filter(Boolean), given = answer.split(/\s+/).map(bareWord).filter(Boolean), bare = wanted.map(bareWord);
  const table = Array.from({ length: bare.length + 1 }, () => new Array<number>(given.length + 1).fill(0));
  for (let i = bare.length - 1; i >= 0; i--) for (let j = given.length - 1; j >= 0; j--) table[i]![j] = bare[i] === given[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const result = wanted.map(word => ({ word, right: false }));
  for (let i = 0, j = 0; i < bare.length && j < given.length;) {
    if (bare[i] === given[j]) { result[i]!.right = true; i++; j++; } else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++; else j++;
  }
  return result;
}
export const recalled = (words: RecalledWord[]) => words.length ? words.filter(word => word.right).length / words.length : 0;
/** The next sentence is longer after a good answer and shorter after a poor one. */
export const nextLength = (length: number, share: number) => Math.max(3, Math.min(16, length + (share === 1 ? 2 : share >= .8 ? 1 : share >= .5 ? 0 : -1)));
export const lookSeconds = (sentence: string) => 1.2 + sentence.split(' ').length * .5;
