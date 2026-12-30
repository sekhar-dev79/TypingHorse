import { WORD_LIST } from '../data/words';
import { passages } from '../data/passages';
import type { DrillFocus } from '../lib/focus';

export type TextType = 'words' | 'sentences' | 'punctuation' | 'numbers' | 'alphanumeric' | 'code' | 'smart' | 'custom';

const below = (limit: number) => Math.floor(Math.random() * limit);
const pick = <T,>(list: readonly T[]): T => list[below(list.length)]!;
const digits = (count: number) => Array.from({ length: count }, (_, index) => index ? below(10) : below(9) + 1).join('');
const two = (value: number) => String(value).padStart(2, '0');

export function generateWords(count: number, pool: readonly string[] = WORD_LIST): string[] {
  const words: string[] = [];
  while (words.length < count) {
    let word = pick(pool);
    // Two of the same word in a row reads like a glitch.
    for (let attempt = 0; attempt < 4 && word === words[words.length - 1]; attempt++) word = pick(pool);
    words.push(word);
  }
  return words;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const numberShapes: (() => string)[] = [
  () => digits(1 + below(4)), () => digits(1 + below(4)), () => digits(2),
  () => `${1 + below(12)}:${two(below(60))}`,
  () => `$${digits(1 + below(3))}.${two(below(100))}`,
  () => `${digits(1 + below(2))}%`,
  () => `${1 + below(28)}/${two(1 + below(12))}/${2000 + below(40)}`,
  () => `${digits(1 + below(2))},${digits(3)}`,
  () => `${digits(3)}-${digits(4)}`,
  () => `${digits(1)}.${digits(1 + below(2))}`,
];
/** Numbers the way they turn up at work: times, prices, dates and plain amounts. */
export function generateNumbers(count: number): string[] {
  const words: string[] = [];
  while (words.length < count) {
    if (below(8) === 0 && words.length + 3 <= count) words.push(pick(months), `${1 + below(28)},`, String(1990 + below(50)));
    else words.push(pick(numberShapes)());
  }
  return words;
}

export function generateAlphanumeric(count: number): string[] {
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: count }, () => Array.from({ length: 2 + below(5) }, () => pick([...characters])).join(''));
}

/** Words grouped into sentences, so commas, quotes and capitals land where they would in real writing. */
export function generatePunctuation(count: number, pool: readonly string[] = WORD_LIST): string[] {
  const words = generateWords(count, pool);
  let start = true, left = 4 + below(8);
  return words.map((word, index) => {
    let text = start ? word[0]!.toUpperCase() + word.slice(1) : word;
    start = false; left--;
    const last = left <= 0 || index === words.length - 1;
    const roll = Math.random();
    if (!last && roll < .06) text = `"${text}"`;
    else if (!last && roll < .1) text = `(${text})`;
    else if (!last && roll < .14) text = `${text}'s`;
    else if (!last && roll < .17) text = `${text}-${pick(pool)}`;
    if (last) { text += pick(['.', '.', '.', '?', '!']); start = true; left = 4 + below(8); }
    else if (Math.random() < .12) text += pick([',', ',', ',', ';', ':']);
    return text;
  });
}

const names = ['user', 'total', 'item', 'index', 'count', 'name', 'price', 'list', 'data', 'result', 'value', 'page'];
const codeShapes: (() => string)[] = [
  () => `const ${pick(names)} = ${digits(1 + below(2))};`,
  () => `let ${pick(names)} = [];`,
  () => `if (${pick(names)} > ${below(20)}) {`,
  () => `return ${pick(names)}.${pick(names)};`,
  () => `${pick(names)}[${below(10)}] = "${pick(names)}";`,
  () => `function ${pick(names)}(${pick(names)}) { }`,
  () => `${pick(names)} += ${below(10)};`,
  () => `for (let i = 0; i < ${pick(names)}.length; i++)`,
  () => `<div class="${pick(names)}"></div>`,
  () => `${pick(names)}.map((x) => x * ${1 + below(9)});`,
  () => `SELECT * FROM ${pick(names)} WHERE id = ${below(99)};`,
  () => `git commit -m "fix ${pick(names)}"`,
  () => `print(f"{${pick(names)}}")`,
  () => `${pick(names)} !== null && ${pick(names)}();`,
  () => `cd ../${pick(names)}_${pick(names)}/`,
];
export function generateCode(count: number): string[] {
  const words: string[] = [];
  while (words.length < count) words.push(...pick(codeShapes)().split(' '));
  return words.slice(0, count);
}

/** Whole sentences in order, from a random place in a random passage. Ends with a finished sentence. */
export function generateSentences(count: number): string[] {
  const words: string[] = [];
  let passage = below(passages.length), first = true;
  while (words.length < count) {
    const sentences = passages[passage]!.text.match(/.+?[.!?]"?(?=\s|$)/g) ?? [passages[passage]!.text];
    for (const sentence of sentences.slice(first ? below(Math.ceil(sentences.length / 2)) : 0)) {
      if (words.length >= count) break;
      words.push(...sentence.trim().split(' '));
    }
    first = false; passage = (passage + 1 + below(passages.length - 1)) % passages.length;
  }
  return words;
}

/** How strongly a word trains what the drill is about. */
export function focusScore(word: string, focus: DrillFocus): number {
  let score = 0;
  for (const pair of focus.pairs) if (word.includes(pair)) score += 2;
  for (const key of focus.keys) for (const letter of word) if (letter === key) score += 1;
  return score;
}

// The everyday list has almost no words with these letters, so they bring their own.
const rareWords: Record<string, string[]> = {
  q: ['quick', 'quiet', 'quite', 'question', 'equal', 'quality', 'square', 'request', 'quarter', 'unique'],
  z: ['zero', 'size', 'prize', 'lazy', 'dozen', 'zone', 'frozen', 'puzzle', 'amaze', 'citizen'],
  x: ['next', 'six', 'extra', 'text', 'box', 'expect', 'mix', 'exact', 'relax', 'example'],
  j: ['just', 'job', 'join', 'major', 'enjoy', 'object', 'project', 'joke', 'subject', 'jump'],
};

/** Real words that lean on the weak keys and slow pairs, with easy ones mixed in to keep a rhythm. */
export function generateSmart(count: number, pool: readonly string[], focus: DrillFocus): string[] {
  const usable = pool.filter(word => word.length > 1 && word.length < 11);
  // Keep every target in play, not only the most common one.
  const groups = [...focus.pairs, ...focus.keys].map(target => {
    const found = (words: readonly string[]) => words.filter(word => word.includes(target)).map(word => ({ word, score: focusScore(word, focus) / Math.sqrt(word.length) })).sort((a, b) => b.score - a.score).slice(0, 40).map(row => row.word);
    const own = found(usable);
    return own.length >= 6 ? own : [...new Set([...own, ...(rareWords[target] ?? []), ...found(WORD_LIST)])];
  }).filter(group => group.length > 1);
  if (!groups.length || !usable.length) return generateWords(count, pool);
  const words: string[] = [];
  for (let turn = 0; words.length < count;) {
    const source = words.length % 4 === 3 ? usable : groups[turn++ % groups.length]!;
    let word = pick(source);
    for (let attempt = 0; attempt < 4 && word === words[words.length - 1]; attempt++) word = pick(source);
    words.push(word);
  }
  return words;
}

/** Makes pasted text typeable: straight quotes, single spaces, nothing the keyboard cannot reach. */
export function cleanCustomText(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201b]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...')
    .replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 6000);
}

export function generateByType(type: TextType, count: number, pool: readonly string[] = WORD_LIST, focus: DrillFocus = { keys: [], pairs: [] }, custom = ''): string[] {
  switch (type) {
    case 'words': return generateWords(count, pool);
    case 'sentences': return generateSentences(count);
    case 'numbers': return generateNumbers(count);
    case 'alphanumeric': return generateAlphanumeric(count);
    case 'punctuation': return generatePunctuation(count, pool);
    case 'code': return generateCode(count);
    case 'smart': return generateSmart(count, pool, focus);
    case 'custom': return cleanCustomText(custom).split(' ').filter(Boolean);
  }
}
