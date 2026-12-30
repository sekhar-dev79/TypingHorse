/** Twists change how a test reads, looks or is given. One of each kind can be on at a time. */
export type TwistKind = 'text' | 'look' | 'sight' | 'voice';
export interface Twist { id: string; kind: TwistKind; label: string; note: string; apply?: (words: string[]) => string[] }

const each = (change: (word: string, index: number) => string) => (words: string[]) => words.map(change);
const capital = (word: string) => word.replace(/[a-z\u00c0-\uffff]/i, letter => letter.toUpperCase());
const pig = (word: string) => {
  const parts = /^([^a-z]*)([a-z]+)(.*)$/i.exec(word);
  if (!parts) return word;
  const [, before = '', core = '', after = ''] = parts, lead = /^(?:qu|[^aeiou]+(?=[aeiouy]))/i.exec(core)?.[0] ?? '';
  const turned = lead ? `${core.slice(lead.length)}${lead.toLowerCase()}ay` : `${core}way`;
  return before + (/^[A-Z]/.test(core) ? capital(turned) : turned) + after;
};
const code = (word: string) => word.replace(/[a-z]/gi, letter => { const base = letter <= 'Z' ? 65 : 97; return String.fromCharCode((letter.charCodeAt(0) - base + 13) % 26 + base); });

export const twists: Twist[] = [
  { id: 'shout', kind: 'text', label: 'Shouting', note: 'EVERY LETTER IS A CAPITAL', apply: each(word => word.toUpperCase()) },
  { id: 'title', kind: 'text', label: 'Headline', note: 'Every Word Starts With A Capital', apply: each(capital) },
  { id: 'seesaw', kind: 'text', label: 'Seesaw', note: 'sMaLl AnD bIg In TuRn', apply: words => { let up = false; return words.map(word => [...word].map(letter => { if (letter.toLowerCase() === letter.toUpperCase()) return letter; up = !up; return up ? letter.toLowerCase() : letter.toUpperCase(); }).join('')); } },
  { id: 'wild', kind: 'text', label: 'Wild caps', note: 'capItaLs whErE you LeasT expEct TheM', apply: each(word => [...word].map(letter => Math.random() < .3 ? letter.toUpperCase() : letter).join('')) },
  { id: 'reverse', kind: 'text', label: 'Backwards', note: 'sdrow taht nur eht rehto yaw', apply: each(word => [...word].reverse().join('')) },
  { id: 'echo', kind: 'text', label: 'Echo', note: 'ddoouubbllee eevveerryy lleetttteerr', apply: each(word => [...word].map(letter => letter + letter).join('')) },
  { id: 'cipher', kind: 'text', label: 'Secret code', note: 'Letters shifted by thirteen places', apply: each(code) },
  { id: 'pig', kind: 'text', label: 'Pig Latin', note: 'Ypetay ikelay isthay', apply: each(pig) },
  { id: 'snake', kind: 'text', label: 'Underscores', note: 'words_joined_in_threes', apply: words => words.reduce<string[]>((joined, word, index) => { if (index % 3) joined[joined.length - 1] += `_${word}`; else joined.push(word); return joined; }, []) },

  { id: 'mirror', kind: 'look', label: 'Mirror', note: 'The text faces the other way' },
  { id: 'flip', kind: 'look', label: 'Upside down', note: 'Read it standing on your head' },
  { id: 'sway', kind: 'look', label: 'At sea', note: 'The page rolls like a boat' },
  { id: 'spin', kind: 'look', label: 'Carousel', note: 'The page turns slowly round' },
  { id: 'quake', kind: 'look', label: 'Earthquake', note: 'Every letter trembles' },
  { id: 'crt', kind: 'look', label: 'Old screen', note: 'Glow, scan lines and a flicker' },
  { id: 'fog', kind: 'look', label: 'Fog', note: 'Only the words close by are sharp' },
  { id: 'closer', kind: 'look', label: 'Closing in', note: 'The page keeps coming nearer' },

  { id: 'ahead', kind: 'sight', label: 'Read ahead', note: 'The word you are typing is hidden' },
  { id: 'farahead', kind: 'sight', label: 'Read far ahead', note: 'The next two words are hidden as well' },
  { id: 'single', kind: 'sight', label: 'One at a time', note: 'You see only the word you are on' },
  { id: 'memory', kind: 'sight', label: 'From memory', note: 'The text disappears when you start' },

  { id: 'dictate', kind: 'voice', label: 'By ear', note: 'A voice says each word and the text stays hidden' },
  { id: 'aloud', kind: 'voice', label: 'Read aloud', note: 'A voice reads along with you' },
];
export const twistKinds: { id: TwistKind; label: string }[] = [
  { id: 'text', label: 'Change the words' }, { id: 'look', label: 'Change the page' }, { id: 'sight', label: 'Hide some of it' }, { id: 'voice', label: 'Use your ears' },
];
/** Keeps only twists that exist, one of each kind, always in the same order. */
export function cleanTwists(ids: unknown): Twist[] {
  if (!Array.isArray(ids)) return [];
  const kinds = new Set<TwistKind>();
  return twists.filter(twist => { if (!ids.includes(twist.id) || kinds.has(twist.kind)) return false; kinds.add(twist.kind); return true; });
}
export const twistText = (words: string[], active: readonly Twist[]) => active.reduce((text, twist) => twist.apply ? twist.apply(text) : text, words);
