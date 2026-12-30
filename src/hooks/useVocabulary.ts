import { useCallback, useEffect, useMemo, useState } from 'react';
import { WORD_LIST } from '../data/words';

// The labels also identify older results, so they stay as they are.
const levels = [
  { id: 'simple', label: 'Simple English', note: '200 everyday words' },
  { id: '1000', label: 'English 1k', note: 'The 1,000 most common words' },
  { id: '2000', label: 'English 2k', note: '2,000 words' },
  { id: '5000', label: 'English 5k', note: '5,000 words' },
  { id: '10000', label: 'English 10k', note: '10,000 words, some unusual' },
  { id: '20000', label: 'English 20k', note: '20,000 words, many unusual' },
  { id: '50000', label: 'English 50k', note: '50,000 words, for a challenge' },
  { id: '100000', label: 'English 100k', note: 'Everything, rare words included' },
];
const languages = [
  { id: 'es', label: 'Spanish', note: 'Español' }, { id: 'fr', label: 'French', note: 'Français' }, { id: 'de', label: 'German', note: 'Deutsch' }, { id: 'it', label: 'Italian', note: 'Italiano' }, { id: 'pt', label: 'Portuguese', note: 'Português' },
  { id: 'nl', label: 'Dutch', note: 'Nederlands' }, { id: 'sv', label: 'Swedish', note: 'Svenska' }, { id: 'da', label: 'Danish', note: 'Dansk' }, { id: 'fi', label: 'Finnish', note: 'Suomi' }, { id: 'pl', label: 'Polish', note: 'Polski' },
  { id: 'tr', label: 'Turkish', note: 'Türkçe' }, { id: 'id', label: 'Indonesian', note: 'Bahasa Indonesia' }, { id: 'ru', label: 'Russian', note: 'Русский' }, { id: 'el', label: 'Greek', note: 'Ελληνικά' },
];
/** Several languages in one run, all on Latin letters. */
const mixed = ['es', 'fr', 'de', 'it', 'pt', 'nl'];
const everyChoice = [...levels, ...languages, { id: 'mix', label: 'Six languages', note: 'Spanish, French, German, Italian, Portuguese and Dutch together' }];
const isLanguage = (id: string) => id === 'mix' || languages.some(language => language.id === id);
export const vocabularyOptions = everyChoice.map(level => ({ value: level.id, label: level.label, description: level.note }));

let corpus: string[] | null = null;
let request: Promise<string[]> | null = null;
function loadCorpus() {
  request ??= fetch(`${import.meta.env.BASE_URL}data/english-100k.json`)
    .then(response => { if (!response.ok) throw new Error('Vocabulary unavailable'); return response.json() as Promise<string[]>; })
    .then(words => (corpus = words))
    .catch(error => { request = null; throw error; });
  return request;
}

const languageLists = new Map<string, Promise<string[]>>(), readyLists = new Map<string, string[]>();
function loadLanguage(id: string): Promise<string[]> {
  const known = languageLists.get(id);
  if (known) return known;
  const list = (id === 'mix'
    ? Promise.all(mixed.map(loadLanguage)).then(lists => lists[0]!.flatMap((_, index) => lists.map(words => words[index]!)).filter(Boolean))
    : fetch(`${import.meta.env.BASE_URL}data/languages/${id}.json`).then(response => { if (!response.ok) throw new Error('Vocabulary unavailable'); return response.json() as Promise<string[]>; }))
    .then(words => { readyLists.set(id, words); return words; }).catch(error => { languageLists.delete(id); throw error; });
  languageLists.set(id, list);
  return list;
}

/** The chosen word list. Larger lists load once, and the everyday words fill in until they arrive. */
export function useVocabulary(storageKey: string) {
  const [level, setLevel] = useState(() => { const saved = localStorage.getItem(storageKey); return everyChoice.some(row => row.id === saved) ? saved! : 'simple'; });
  const [, arrived] = useState(0);
  const [failed, setFailed] = useState(false);
  const foreign = isLanguage(level);
  const words = level === 'simple' ? null : foreign ? readyLists.get(level) ?? null : corpus;
  const load = useCallback(() => {
    let active = true;
    setFailed(false);
    (isLanguage(level) ? loadLanguage(level) : loadCorpus()).then(() => { if (active) arrived(count => count + 1); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [level]);
  useEffect(() => { localStorage.setItem(storageKey, level); if (level !== 'simple' && !words) return load(); }, [storageKey, level, load, words]);
  const ready = level === 'simple' || words !== null;
  const pool = useMemo<readonly string[]>(() => level === 'simple' || !words ? WORD_LIST.slice(0, 200) : foreign ? words : words.slice(0, Number(level)), [level, words, foreign]);
  return { level, setLevel, label: ready ? everyChoice.find(row => row.id === level)!.label : levels[0]!.label, pool, ready, failed, retry: load, language: foreign && level !== 'mix' ? level : 'en' };
}
