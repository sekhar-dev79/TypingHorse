import type { CSSProperties, ReactNode } from 'react';
import type { Gait } from '../../lib/gaits';
import './horse.css';

/** The mark: a horse's head on a keycap. */
export function TypingHorseLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#0A3527"/><rect x="6" y="3" width="52" height="50" rx="11" fill="#0F6B4C"/>
    <path d="M19 48 C18 35 21 24 28 17 L29 8 L35 13 C43 15 48 21 52 29 C54 33 52 37 48 37 C44 37 41 34 37 34 C36 39 41 43 41 48Z" fill="#fff"/>
    <path d="M27 17 C20 21 16 30 16 41 L20 38 C20 30 22 25 28 19Z" fill="#F29BBE"/><circle cx="38" cy="23.5" r="2" fill="#0F6B4C"/>
  </svg>;
}

/** A running horse whose saddle is a keycap. Its legs follow the gait. */
export function Horse({ gait = 'walk', moving = false, letter, tone = 'lead', className = '' }: { gait?: Gait; moving?: boolean; letter?: string; tone?: 'lead' | 'pace'; className?: string }) {
  return <svg viewBox="0 0 132 92" className={`horse ${className}`} data-gait={gait} data-moving={moving} data-tone={tone} aria-hidden="true">
    <g className="horse-body">
      <g className="horse-coat">
        <g opacity=".62"><path className="horse-leg horse-leg-hind-far" d="M37 48 L44 60 L36 73 L31 72 L36 60 L29 50Z"/><path className="horse-leg horse-leg-fore-far" d="M81 47 L94 54 L103 65 L99 68 L90 59 L76 52Z"/></g>
        <path className="horse-tail" d="M25 37 C15 31 8 36 5 47 C10 43 14 46 17 44 C21 42 23 42 26 43Z"/>
        <path className="horse-leg horse-leg-hind" d="M25 44 L18 57 L7 66 L9 70 L22 62 L34 52Z"/><path className="horse-leg horse-leg-fore" d="M78 49 L84 62 L78 76 L83 77 L90 62 L87 46Z"/>
        <path d="M23 41 C23 31 32 27 43 29 C52 31 58 30 65 28 C73 26 78 20 83 12 L86 3 L91 9 C99 11 105 18 111 25 C114 29 112 34 107 33 C102 33 98 30 94 29 C92 35 91 41 87 46 C82 53 72 54 62 52 C54 51 48 53 40 54 C30 55 23 50 23 41Z"/>
      </g>
      <path className="horse-silk" d="M84 9 C76 12 70 18 64 27 C70 27 77 23 84 14Z"/>
      <rect className="horse-silk" x="45" y="25" width="19" height="17" rx="3.5"/><rect className="horse-cap" x="47.5" y="26.5" width="14" height="11.5" rx="2.5"/>
      {letter && <text className="horse-letter" x="54.5" y="36" textAnchor="middle">{letter}</text>}
      <circle cx="96" cy="19" r="1.7" className="horse-eye"/>
    </g>
  </svg>;
}

/** A strip of turf. The horse crosses it as the run goes on. */
export function GaitTrack({ progress, gait, moving, pace, letter, label, children }: { progress: number; gait: Gait; moving: boolean; pace?: { progress: number; label: string } | null; letter?: string; label: string; children?: ReactNode }) {
  const at = (value: number) => ({ '--at': Math.max(0, Math.min(1, value)) }) as CSSProperties;
  return <div className="gait-track" role="img" aria-label={label} data-moving={moving}>
    <div className="gait-turf" aria-hidden="true">{[.25, .5, .75].map(mark => <i key={mark} style={{ left: `${mark * 100}%` }}/>)}<b/></div>
    {pace && <div className="gait-runner gait-runner-pace" style={at(pace.progress)}><Horse gait={gait} moving={moving} tone="pace"/><span>{pace.label}</span></div>}
    <div className="gait-runner" style={at(progress)}><Horse gait={gait} moving={moving} letter={letter}/></div>
    {children}
  </div>;
}
