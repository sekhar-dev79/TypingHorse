import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { TypingSample } from '../../core/TypingEngine';
import { useAccount, type SavedSession } from '../../hooks/useAccount';
import { activityRow, numeric, object, timeLabel } from '../../lib/activity';
import { supabase } from '../../lib/supabase';
import { readReplay } from '../../core/replayLog';
import { RunReplay } from '../results/RunReplay';
import { SpeedChart } from '../results/SpeedChart';

export function download(contents: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const list = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const plain = (value: unknown) => value === null || value === undefined || value === '' ? '–' : typeof value === 'boolean' ? value ? 'Yes' : 'No' : String(value);
const WORDS = 150;

/** Everything recorded about one run. Accounts keep the full text and timeline; browsers keep the numbers. */
export function RunDetails({ id, session }: { id: string; session: SavedSession }) {
  const { user } = useAccount();
  const [full, setFull] = useState<SavedSession | null>(null), [error, setError] = useState(false), [attempt, setAttempt] = useState(0), [page, setPage] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    // Runs still waiting to upload already hold all their data.
    if (session.data.__summary !== true) { setFull(session); return; }
    if (!supabase || !user) return;
    void supabase.from('typing_sessions').select('id,kind,mode,occurred_at,data').eq('id', session.id).eq('user_id', user.id).single().then(({ data, error }) => { if (!active) return; if (error) setError(true); else setFull(data as SavedSession); });
    return () => { active = false; };
  }, [session, user, attempt]);
  const data = (full ?? session).data, row = activityRow(full ?? session);
  const samples = Array.isArray(data.timeline) ? data.timeline.filter((item): item is TypingSample => ['seconds', 'wpm', 'rawWpm', 'accuracy', 'errors'].every(key => numeric(object(item)[key]) !== null)) : [];
  const replay = useMemo(() => readReplay(full?.data.replay), [full]);
  const words = list(data.words), rounds = list(data.records), settings = Object.entries(object(data.settings));
  const numbers: [string, unknown][] = session.kind === 'game' ? [...list(data.metrics), ...list(data.details)].map(item => [String(item.label), item.value]) : [
    ['Time', timeLabel(row.seconds)], ['Speed counting mistakes', numeric(data.rawWpm) === null ? null : `${data.rawWpm} WPM`], ['Evenness', row.consistency === null ? null : `${Math.round(row.consistency)}%`], ['Correct letters', data.correctChars], ['Wrong presses', data.incorrectChars],
    ['Extra letters', data.extraChars], ['Letters skipped', data.missedChars], ['Backspaces', data.backspaceCount], ['Keys pressed', data.totalTyped], ...(data.failReason ? [['Why it stopped', data.failReason] as [string, unknown]] : []),
  ];
  return <div id={id} className="run-details">
    {!full && !error && <p role="status" className="quiet">Fetching the full run…</p>}
    {error && <p role="alert">The full run could not be loaded. These are the main numbers. <button type="button" className="text-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></p>}
    {numbers.length > 0 && <dl className="measure-list">{numbers.map(([label, value], index) => <div key={`${label}-${index}`}><dt>{label}</dt><dd>{plain(value)}</dd></div>)}</dl>}
    {replay && <RunReplay log={replay} heading="Watch this run again"/>}
    {samples.length > 0 && <SpeedChart samples={samples} duration={row.seconds ?? samples[samples.length - 1]!.seconds}/>}
    {rounds.length > 0 && <details><summary>Round by round</summary><ul className="run-rounds">{rounds.map((round, index) => <li key={index}><b>{String(round.label ?? round.target ?? `Round ${index + 1}`)}</b><span className="quiet">{[round.solved ? round.firstTry ? 'Right first time' : 'Solved' : 'Not solved', numeric(round.seconds) === null ? '' : timeLabel(Number(round.seconds)), numeric(round.errors) ? `${round.errors} ${round.errors === 1 ? 'slip' : 'slips'}` : ''].filter(Boolean).join(', ')}</span></li>)}</ul></details>}
    {words.length > 0 && <details><summary>What you typed ({words.length} words)</summary><div className="review-words">{words.slice(page * WORDS, (page + 1) * WORDS).map((word, index) => <span key={index}>{list(word.chars).map((char, at) => <span key={at} data-status={String(char.status)} title={char.status === 'correct' ? undefined : `Expected ${char.char}, typed ${char.typed ?? 'nothing'}`}>{String(char.char)}</span>)} </span>)}</div>
      {words.length > WORDS && <div className="button-row"><button type="button" className="text-button" disabled={!page} onClick={() => setPage(value => value - 1)}>Earlier</button><span>{page + 1} of {Math.ceil(words.length / WORDS)}</span><button type="button" className="text-button" disabled={(page + 1) * WORDS >= words.length} onClick={() => setPage(value => value + 1)}>Later</button></div>}</details>}
    {settings.length > 0 && <details><summary>Settings during this run</summary><dl className="measure-list">{settings.map(([key, value]) => <div key={key}><dt>{key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase())}</dt><dd>{plain(value)}</dd></div>)}</dl></details>}
    <button type="button" className="text-button" disabled={!full} onClick={() => download(JSON.stringify(full, null, 2), `typinghorse-run-${session.id}.json`, 'application/json')}><Download size={18}/> Download this run</button>
  </div>;
}
