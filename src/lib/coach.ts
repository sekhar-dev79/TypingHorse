import type { Confusion, SlowPair } from '../core/TypingEngine';
import { fingerFor, keyLabel, keyPosition } from '../utils/fingerGuide';

const rows = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'];
const rowNames = ['number row', 'top row', 'home row', 'bottom row'];
// The same finger on the other hand, row by row.
const mirrors = ['1!0', '2!9', '3!8', '4!7', '5!6', 'q!p', 'w!o', 'e!i', 'r!u', 't!y', 'a!;', 's!l', 'd!k', 'f!j', 'g!h', 'z!/', 'x!.', 'c!,', 'v!m', 'b!n'];

function place(key: string) {
  const base = keyPosition(key);
  const row = rows.findIndex(keys => base.length === 1 && keys.includes(base));
  return row < 0 ? null : { row, column: rows[row]!.indexOf(base), base };
}

export type MistakeKind = 'shift' | 'early-space' | 'missed-space' | 'other-hand' | 'neighbour' | 'row' | 'other';
export interface MistakeHelp { kind: MistakeKind; title: string; fix: string }

/** Says what a wrong key most likely means and what to do about it. */
export function explainMistake(expected: string, typed: string): MistakeHelp {
  const want = keyLabel(expected);
  if (typed === ' ') return { kind: 'early-space', title: 'Space came too soon', fix: `Finish the word first. ${want} was still to come.` };
  if (expected === ' ') return { kind: 'missed-space', title: 'The word was already finished', fix: 'Tap Space with your thumb as soon as the last letter is down.' };
  const target = place(expected), actual = place(typed);
  if (target && actual && target.base === actual.base) {
    return expected !== keyPosition(expected)
      ? { kind: 'shift', title: 'Right key, but Shift was not down', fix: `Hold Shift with the opposite hand, press ${want}, then let go of both.` }
      : { kind: 'shift', title: 'Right key, but Shift was still down', fix: 'Let go of Shift before the next letter.' };
  }
  if (target && actual) {
    const finger = fingerFor(expected).toLowerCase();
    if (mirrors.some(pair => pair === `${target.base}!${actual.base}` || pair === `${actual.base}!${target.base}`)) {
      return { kind: 'other-hand', title: 'Right finger, wrong hand', fix: `${want} belongs to your ${finger}.` };
    }
    if (target.row === actual.row && Math.abs(target.column - actual.column) === 1) {
      return { kind: 'neighbour', title: `One key too far ${actual.column > target.column ? 'right' : 'left'}`, fix: `Feel for the bumps on F and J, then reach for ${want} with your ${finger}.` };
    }
    if (fingerFor(expected) === fingerFor(typed)) {
      return { kind: 'row', title: 'Right finger, wrong row', fix: `${want} is on the ${rowNames[target.row]}. Reach, tap, and come back home.` };
    }
    return { kind: 'other', title: `${want}, not ${keyLabel(typed)}`, fix: `Use your ${finger} on the ${rowNames[target.row]}.` };
  }
  return { kind: 'other', title: `${want} was expected`, fix: 'Slow down for this one and look at the text, not your hands.' };
}

export interface Advice { title: string; body: string; keys: string[]; pairs: string[] }

/** Turns one run into at most three things worth working on, most useful first. */
export function adviseRun(run: { accuracy: number; consistency: number; wpm: number; confusions: Confusion[]; slowPairs: SlowPair[]; typicalGapMs: number; keyStats: { key: string; attempts: number; errors: number }[] }): Advice[] {
  const advice: Advice[] = [];
  const mixup = run.confusions.find(row => row.count >= 2);
  if (mixup) {
    const help = explainMistake(mixup.expected, mixup.typed);
    advice.push({ title: `${keyLabel(mixup.expected)} became ${keyLabel(mixup.typed)} ${mixup.count} times`, body: `${help.title}. ${help.fix}`, keys: [mixup.expected, mixup.typed].filter(key => key.trim()), pairs: [] });
  }
  const covered = new Set(advice.flatMap(row => row.keys));
  const weak = run.keyStats.filter(row => row.key !== ' ' && row.errors >= 2 && row.errors / row.attempts > .08 && !covered.has(row.key)).sort((a, b) => b.errors / b.attempts - a.errors / a.attempts).slice(0, 3);
  if (weak.length) advice.push({ title: `Keys to steady: ${weak.map(row => keyLabel(row.key)).join(', ')}`, body: `${keyLabel(weak[0]!.key)} went wrong ${weak[0]!.errors} of ${weak[0]!.attempts} times. A short drill on these brings your accuracy up fastest.`, keys: weak.map(row => row.key), pairs: [] });
  const slow = run.slowPairs.slice(0, 3);
  if (slow.length) {
    const worst = slow[0]!;
    advice.push({ title: `Slow links: ${slow.map(row => row.pair).join(', ')}`, body: `Moving through “${worst.pair}” took you ${worst.ms} ms. Your usual gap is ${run.typicalGapMs} ms.`, keys: [], pairs: slow.map(row => row.pair) });
  }
  if (run.accuracy < 92) advice.unshift({ title: 'Ease off a little', body: 'Fixing mistakes costs more time than typing slightly slower. Aim for 95% first and the speed follows.', keys: [], pairs: [] });
  else if (!advice.length && run.consistency < 65) advice.push({ title: 'Even out your rhythm', body: 'Your speed jumped around. Pick a pace you could hold for five minutes and stay there.', keys: [], pairs: [] });
  if (!advice.length) advice.push({ title: 'Nothing stood out as weak', body: run.accuracy >= 98 ? 'Clean work. Try a longer run, or a bigger vocabulary for something harder.' : 'Solid run. Do the same again and try for one mistake fewer.', keys: [], pairs: [] });
  return advice.slice(0, 3);
}
