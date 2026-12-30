import type { LetterPath } from '../../lib/letters';

/** The alphabet in the order it opens. Each key fills as the letter gets quicker and cleaner. */
export function LetterRow({ path }: { path: LetterPath }) {
  return <ul className="letter-row" aria-label="Your letters">{path.steps.map(step => {
    const state = !step.open ? 'shut' : step.letter === path.focus && !step.learned ? 'now' : step.learned ? 'learned' : 'open';
    const said = !step.open ? 'not open yet' : step.learned ? 'learned' : `${Math.round(step.ready * 100)}% there`;
    const detail = step.wpm ? `, ${Math.round(step.wpm)} WPM, ${Math.round(step.accuracy ?? 0)}% right` : '';
    return <li key={step.letter} data-state={state} title={`${step.letter.toUpperCase()}: ${said}${detail}`}><b aria-hidden="true">{step.letter.toUpperCase()}</b><i aria-hidden="true" style={{ transform: `scaleX(${step.learned ? 1 : step.ready})` }}/><span className="visually-hidden">{step.letter}, {said}</span></li>;
  })}</ul>;
}
