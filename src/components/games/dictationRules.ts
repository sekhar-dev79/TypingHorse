import { recallSentences } from './recallRules';

export type DictationLevel = 'everyday' | 'tricky' | 'sentences';
export const dictationLevels: { id: DictationLevel; label: string; note: string; rounds: number }[] = [
  { id: 'everyday', label: 'Everyday words', note: 'Ten common words', rounds: 10 },
  { id: 'tricky', label: 'Tricky spellings', note: 'Ten words people often get wrong', rounds: 10 },
  { id: 'sentences', label: 'Sentences', note: 'Five short sentences', rounds: 5 },
];
/** Words that sound like another word are left out, because hearing them would not be enough. */
const everyday = 'about after animal answer apple basket bottle button camera chair coffee corner dinner engine family finger garden hammer island jacket kitchen ladder market morning music number orange paper pencil picture planet river rocket school silver simple spring summer table ticket travel valley window winter yellow'.split(' ');
const tricky = 'achieve address beautiful because beginning believe business calendar definitely different environment friend government immediately important knowledge language library machine measure necessary occasion opposite probably receive recommend restaurant schedule separate special surprise together tomorrow usually'.split(' ');

export function dictationRound(level: DictationLevel, random = Math.random): string[] {
  const pool = level === 'everyday' ? [...everyday] : level === 'tricky' ? [...tricky] : recallSentences.filter(sentence => { const words = sentence.split(' ').length; return words >= 4 && words <= 9; });
  for (let index = pool.length - 1; index > 0; index--) { const other = Math.floor(random() * (index + 1)); [pool[index], pool[other]] = [pool[other]!, pool[index]!]; }
  return pool.slice(0, dictationLevels.find(item => item.id === level)!.rounds);
}
