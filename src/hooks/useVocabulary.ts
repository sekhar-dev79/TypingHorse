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
export const vocabularyOptions = levels.map(level => ({ value: level.id, label: level.label, description: level.note }));

let corpus: string[] | null = null;
let request: Promise<string[]> | null = null;
function loadCorpus() {
  request ??= fetch(`${import.meta.env.BASE_URL}data/english-100k.json`)
    .then(response => { if (!response.ok) throw new Error('Vocabulary unavailable'); return response.json() as Promise<string[]>; })
    .then(words => (corpus = words))
    .catch(error => { request = null; throw error; });
  return request;
}

/** The chosen word list. Larger lists load once, and the everyday words fill in until they arrive. */
export function useVocabulary(storageKey: string) {
  const [level, setLevel] = useState(() => { const saved = localStorage.getItem(storageKey); return levels.some(row => row.id === saved) ? saved! : 'simple'; });
  const [words, setWords] = useState(corpus);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    let active = true;
    setFailed(false);
    loadCorpus().then(list => { if (active) setWords(list); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => { localStorage.setItem(storageKey, level); if (level !== 'simple' && !corpus) return load(); }, [storageKey, level, load]);
  const ready = level === 'simple' || words !== null;
  const pool = useMemo<readonly string[]>(() => level === 'simple' || !words ? WORD_LIST.slice(0, 200) : words.slice(0, Number(level)), [level, words]);
  return { level, setLevel, label: ready ? levels.find(row => row.id === level)!.label : levels[0]!.label, pool, ready, failed, retry: load };
}
