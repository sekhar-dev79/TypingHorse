import { ThemedSelect } from './ThemedSelect';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { WORD_LIST } from '../../data/words';

const levels = [['simple', 'Simple English'], ['1000', 'English 1k'], ['2000', 'English 2k'], ['5000', 'English 5k'], ['10000', 'English 10k'], ['20000', 'English 20k'], ['50000', 'English 50k'], ['100000', 'English 100k']] as const;
let corpus: string[] | null = null;
export function VocabularyTest({ children, practice = false }: { practice?: boolean; children: (pool: readonly string[], label: string) => ReactNode }) {
  const [level, setLevel] = useState(() => { const saved = localStorage.getItem(practice ? 'th-practice-vocabulary' : 'th-vocabulary'); return levels.some(([id]) => id === saved) ? saved! : 'simple'; });
  const [loaded, setLoaded] = useState(corpus);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    localStorage.setItem(practice ? 'th-practice-vocabulary' : 'th-vocabulary', level);
    if (level === 'simple' || corpus) return;
    const controller = new AbortController();
    setError(false);
    fetch(`${import.meta.env.BASE_URL}data/english-100k.json`, { signal: controller.signal }).then(response => { if (!response.ok) throw new Error('Unable to load vocabulary'); return response.json(); }).then((words: string[]) => { corpus = words; setLoaded(words); }).catch(err => { if (err.name !== 'AbortError') setError(true); });
    return () => controller.abort();
  }, [level, attempt]);
  const label = levels.find(([id]) => id === level)![1];
  const pool = useMemo(() => level === 'simple' ? WORD_LIST.slice(0, 200) : (loaded ?? corpus)?.slice(0, Number(level)), [level, loaded]);
  return <div className="vocabulary-workspace w-full"><div className="test-intro"><div className="intro-copy"><p className="eyebrow">{practice ? "DELIBERATE PRACTICE" : "FIND YOUR RHYTHM"}</p><h1>{practice ? "Practice with intention." : "Make every keystroke count."}</h1><p className="workspace-description">{practice ? "A little focused practice. A steadier pair of hands." : "Find your baseline. Build accuracy. Watch your progress."}</p></div><VocabularyPicker level={level} onChange={setLevel} /></div>
    {pool ? <div key={level}>{children(pool, label)}</div> : <p className="info-banner">{error ? <span>Vocabulary could not load. <button className="text-button" onClick={() => setAttempt(n => n + 1)}>Try again</button></span> : 'Loading your vocabulary…'}</p>}
  </div>;
}

function VocabularyPicker({ level, onChange }: { level: string; onChange: (level: string) => void }) {
  return <ThemedSelect label="Vocabulary" value={level} onChange={onChange} options={levels.map(([id,name]) => ({value:id,label:name,description:id === 'simple' ? '200 common words' : `${Number(id).toLocaleString()} words`}))}/>;
}
