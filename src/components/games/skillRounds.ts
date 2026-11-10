export type SkillKind = 'proofreader' | 'vault';
export interface SkillPrompt { target: string; initial: string; hint: string }
const repairs: SkillPrompt[] = [
  { target: 'Please send the report today.', initial: 'Please send teh report today.', hint: 'A common letter reversal.' },
  { target: 'The meeting starts at nine.', initial: 'The meeting start at nine.', hint: 'Check the verb.' },
  { target: 'Save your work before closing.', initial: 'Save your work befor closing.', hint: 'A missing letter.' },
  { target: 'We need two copies of this file.', initial: 'We need too copies of this file.', hint: 'Choose the number.' },
  { target: 'Keep your hands relaxed.', initial: 'Keep your hands  relaxed.', hint: 'Remove an extra space.' },
  { target: 'Accuracy comes before speed.', initial: 'Accuracy comes before speeed.', hint: 'One letter appears too often.' },
  { target: 'Your order is ready!', initial: 'your order is ready.', hint: 'Check the capital and the ending.' },
  { target: 'Type slowly, then build speed.', initial: 'Type slowly then build speed.', hint: 'Add a pause after slowly.' },
  { target: 'The quick brown fox jumps.', initial: 'The quick borwn fox jumps.', hint: 'Two letters are reversed.' },
  { target: 'Meet me on Friday at 10:30.', initial: 'Meet me on friday at 10.30.', hint: 'Check the day and the time.' },
  { target: 'It is a beautiful morning.', initial: 'It is a beatiful morning.', hint: 'A missing vowel.' },
  { target: 'Thank you for your patience.', initial: 'Thank you for you patience.', hint: 'Check the possessive.' },
];
export function createSkillRound(kind: SkillKind, difficulty: string, random = Math.random): SkillPrompt[] {
  if (kind === 'proofreader') {
    const pool = [...repairs];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
    return pool.slice(0, 8);
  }
  const digits = () => String(Math.floor(random() * 9000) + 1000);
  const word = () => ['Moon', 'River', 'Cloud', 'Orbit', 'Pixel', 'North'][Math.floor(random() * 6)]!;
  return Array.from({length:8}, (_, i) => {
    const number = digits();
    const target = difficulty === 'easy' ? [`${number.slice(0,2)}:${number.slice(2)}`, `${number}-${digits()}`, `${word()}${number}`][i % 3]! : difficulty === 'hard' ? [`{${word()}: [${number}]}`, `${word()}_v2('${number}');`, `<${word()} id="${number}">`][i % 3]! : [`${word()}_${number}!`, `(${number}) + ${digits()} = ?`, `${word()}@${number}#`][i % 3]!;
    return {target, initial:'', hint:'Match capitals, symbols, and spaces exactly.'};
  });
}
export function firstDifference(actual: string, expected: string) {
  for (let i = 0; i < Math.max(actual.length, expected.length); i++) if (actual[i] !== expected[i]) return i;
  return -1;
}
export function rhythmGrade(offsetMs: number, intervalMs: number) {
  return Math.abs(offsetMs) <= intervalMs * .15 ? 'perfect' : Math.abs(offsetMs) <= intervalMs * .35 ? 'steady' : 'offbeat';
}
