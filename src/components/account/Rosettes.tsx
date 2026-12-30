import { lazy, Suspense, useMemo, useState } from 'react';
import type { SavedSession } from '../../hooks/useAccount';
import { rosettes, type Rosette } from '../../lib/rosettes';

const Certificate = lazy(() => import('./Certificate'));

export function RosettePicture({ won }: { won: boolean }) {
  return <svg className="rosette-picture" data-won={won} viewBox="0 0 64 76" aria-hidden="true"><path className="tails" d="M22 42 14 73l10-5 6 7 4-29ZM42 42l8 31-10-5-6 7-4-29Z"/><g className="pleats">{Array.from({ length: 16 }, (_, index) => <path key={index} d="M32 30 26.5 3.6a27 27 0 0 1 11 0Z" transform={`rotate(${index * 22.5} 32 30)`}/>)}</g><circle cx="32" cy="30" r="17"/><path className="shoe" d="M25 23c-3 9 0 15 4 17l1-3c-3-2-4-6-3-12Zm14 0c3 9 0 15-4 17l-1-3c3-2 4-6 3-12Z"/></svg>;
}

/** Ribbons for riders. Won ones are in colour, and the next in each line shows how far it is. */
export function Rosettes({ sessions, lessons }: { sessions: SavedSession[]; lessons: number[] }) {
  const all = useMemo(() => rosettes(sessions, lessons), [sessions, lessons]), won = all.filter(row => row.won).length;
  const groups = [...new Set(all.map(row => row.group))], [certificate, setCertificate] = useState(false);
  const next = (row: Rosette) => !row.won && all.find(other => other.id.split('-')[0] === row.id.split('-')[0] && !other.won) === row;
  return <div className="rosette-page">
    <section className="sheet rosette-head"><div><h2>{won} of {all.length} rosettes won</h2><p className="quiet">They are counted from your saved runs, so nothing you did is forgotten.</p></div><button type="button" className="secondary-button" onClick={() => setCertificate(true)}>Make a speed certificate</button></section>
    {groups.map(group => <section className="sheet" key={group}><h2>{group}</h2><ul className="rosette-list">{all.filter(row => row.group === group).map(row => <li key={row.id} data-won={row.won}><RosettePicture won={row.won}/><div><strong>{row.title}<span className="visually-hidden">{row.won ? ', won' : ', not won yet'}</span></strong><small>{row.how}</small>{next(row) && row.goal > 1 && <><progress max={row.goal} value={row.now} aria-label={`${row.title}: ${row.now} of ${row.goal}`}/><small>{row.now} of {row.goal}</small></>}</div></li>)}</ul></section>)}
    {certificate && <Suspense fallback={null}><Certificate sessions={sessions} onClose={() => setCertificate(false)}/></Suspense>}
  </div>;
}
