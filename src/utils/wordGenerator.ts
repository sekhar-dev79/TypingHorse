import { WORD_LIST } from '../data/words';
import { passages } from '../data/passages';
import type { DrillFocus } from '../lib/focus';

export type TextType = 'words' | 'sentences' | 'punctuation' | 'numbers' | 'alphanumeric' | 'code' | 'smart' | 'mistakes' | 'letters' | 'book' | 'custom' | 'doubles' | 'longwords' | 'madeup' | 'symbols' | 'hex' | 'binary' | 'network' | 'morse';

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
  q: ['quick', 'quiet', 'quite', 'question', 'equal', 'quality', 'square', 'request', 'quarter', 'unique', 'queen', 'liquid', 'squirrel', 'antique', 'quote', 'require', 'squad', 'acquire', 'quilt', 'mosquito'],
  z: ['zero', 'size', 'prize', 'lazy', 'dozen', 'zone', 'frozen', 'puzzle', 'amaze', 'citizen', 'breeze', 'pizza', 'zebra', 'horizon', 'bronze', 'gaze', 'zigzag', 'blaze', 'magazine', 'freeze'],
  x: ['next', 'six', 'extra', 'text', 'box', 'expect', 'mix', 'exact', 'relax', 'example', 'fox', 'taxi', 'exit', 'wax', 'complex', 'index', 'oxygen', 'axis', 'explain', 'boxes'],
  j: ['just', 'job', 'join', 'major', 'enjoy', 'object', 'project', 'joke', 'subject', 'jump', 'jacket', 'judge', 'juice', 'jungle', 'adjust', 'journey', 'jewel', 'majority', 'jam', 'banjo'],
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

/** Each word that went wrong, met three times, with easy words between and others that share its hard part. */
export function generateMistakes(count: number, pool: readonly string[], focus: DrillFocus): string[] {
  const own = focus.words ?? [];
  if (!own.length) return generateSmart(count, pool, focus);
  const easy = pool.filter(word => word.length > 1 && word.length < 6).slice(0, 200), words: string[] = [];
  const kin = new Map(own.map(word => {
    const parts = Array.from({ length: Math.max(0, word.length - 2) }, (_, index) => word.slice(index, index + 3).toLowerCase());
    return [word, pool.filter(other => other !== word && other.length < 12 && parts.some(part => part.length === 3 && other.includes(part))).slice(0, 30)] as const;
  }));
  for (let round = 0; words.length < count; round++) {
    const start = round * 4 % own.length, group = Array.from({ length: Math.min(4, own.length) }, (_, index) => own[(start + index) % own.length]!);
    for (let pass = 0; pass < 3; pass++) for (const word of group) {
      words.push(word);
      const related = kin.get(word)!;
      if (pass === 1 && related.length) words.push(pick(related)); else if (easy.length && Math.random() < .5) words.push(pick(easy));
    }
  }
  return words.slice(0, count);
}

/** Words made only of the letters someone has opened so far, most of them with the letter that needs work. */
export function generateLetters(count: number, open: readonly string[], focus: string): string[] {
  const allowed = new Set(open), real = WORD_LIST.filter(word => word.length > 1 && [...word].every(letter => allowed.has(letter))), wanted = [...new Set([...real, ...(rareWords[focus] ?? []).filter(word => [...word].every(letter => allowed.has(letter)))])].filter(word => word.includes(focus));
  // Few real words fit a handful of letters. The rest are made from letters that follow each other in English.
  const follow = new Map<string, string[]>(), first: string[] = [];
  for (const word of WORD_LIST) for (let at = 0; at < word.length; at++) { const letter = word[at]!, next = word[at + 1]; if (!allowed.has(letter)) continue; if (!at) first.push(letter); if (next && allowed.has(next)) { const list = follow.get(letter) ?? []; list.push(next); follow.set(letter, list); } }
  const invent = () => { let word = pick(first); const length = 3 + below(4); while (word.length < length) { const next = (follow.get(word[word.length - 1]!) ?? []).filter(letter => letter !== word[word.length - 1] || letter !== word[word.length - 2]); if (!next.length) break; word += pick(next); } return word; };
  const openings = new Set(WORD_LIST.map(word => word.slice(0, 2))), endings = new Set(WORD_LIST.map(word => word.slice(-2)));
  const readable = (word: string) => word.length > 2 && openings.has(word.slice(0, 2)) && endings.has(word.slice(-2)) && /[aeiouy]/.test(word) && !/[^aeiouy]{4}|[aeiouy]{4}|^(.)\1|^[^aeiouy]{3}|(.)\2.*(.)\3/.test(word) && [...word].every(letter => word.split(letter).length < 4);
  const made = (needed: boolean) => { for (let attempt = 0; attempt < 60; attempt++) { const word = invent(); if (readable(word) && (!needed || word.includes(focus))) return word; } return needed && wanted.length ? pick(wanted) : real.length ? pick(real) : open.slice(0, 3).join(''); };
  const words: string[] = [];
  while (words.length < count) {
    const lean = words.length % 5 < 3, pool = lean ? wanted : real, trust = Math.min(.85, pool.length / 40);
    let word = pool.length && Math.random() < trust ? pick(pool) : made(lean);
    for (let attempt = 0; attempt < 6 && words.slice(-7).includes(word); attempt++) word = pool.length > 9 ? pick(pool) : made(lean);
    words.push(word);
  }
  return words;
}

const starts = 'b bl br c ch cl cr d dr f fl fr g gl gr h j k l m n p pl pr qu r s sh sl sm sp st str t th tr v w'.split(' '), middles = 'a e i o u ai ea ee oa oo ou'.split(' '), ends = 'b ck d f g l ll m n nd ng nk nt p r rk rn rt sh sk st t th x'.split(' ');
/** Words that sound English and mean nothing, so nobody can guess ahead. */
export const generateMadeUp = (count: number) => Array.from({ length: count }, () => Array.from({ length: 1 + below(2) }, () => pick(starts) + pick(middles)).join('') + pick(ends));
const codeText = (characters: string, length: () => number) => (count: number) => Array.from({ length: count }, () => Array.from({ length: length() }, () => pick([...characters])).join(''));
const morse: Record<string, string> = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..' };
export const toMorse = (word: string) => [...word.toLowerCase()].map(letter => morse[letter] ?? '').filter(Boolean).join('/');
const from = (pool: readonly string[], fits: (word: string) => boolean) => { const own = pool.filter(fits); return own.length >= 25 ? own : [...new Set([...own, ...WORD_LIST.filter(fits), ...extraWords.filter(fits)])]; };
// The everyday list is short on these, so they are always at hand.
const extraWords = 'letter coffee balloon pepper summer little happy dinner bottle follow yellow hammer rabbit puzzle kitten sudden middle button cherry arrow bubble cotton ladder manner mirror narrow pillow ribbon settle tennis traffic village written accident address committee different difficult beginning necessary possible tomorrow understand information important government everything development environment opportunity responsible communication particularly international relationship organization understanding recommendation concentration experience themselves immediately throughout performance traditional approximately'.split(' ');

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
    case 'mistakes': return generateMistakes(count, pool, focus);
    case 'letters': return generateLetters(count, focus.keys.length > 2 ? focus.keys : [...'enitrl'], focus.keys[0] ?? 'e');
    case 'doubles': return generateWords(count, from(pool, word => /([a-z])\1/.test(word)));
    case 'longwords': return generateWords(count, from(pool, word => word.length >= 8));
    case 'madeup': return generateMadeUp(count);
    case 'symbols': return codeText('!@#$%^&*()-_=+[]{}\\|;:\'",.<>/?`~', () => 1 + below(4))(count);
    case 'hex': return codeText('0123456789abcdef', () => pick([2, 4, 4, 6, 8]))(count);
    case 'binary': return codeText('01', () => pick([4, 8]))(count);
    case 'network': return Array.from({ length: count }, () => Array.from({ length: 4 }, () => below(256)).join('.'));
    case 'morse': return generateWords(count, pool.filter(word => word.length > 1 && word.length < 6)).map(toMorse);
    case 'book': case 'custom': return cleanCustomText(custom).split(' ').filter(Boolean);
  }
}
