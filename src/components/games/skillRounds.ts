export type SkillKind = 'proofreader' | 'vault';
export interface SkillPrompt { target: string; initial: string; hint: string }
const repairs: SkillPrompt[] = [
  { target: "Please send the report today.", initial: "Please send teh report today.", hint: "Two letters have swapped places." },
  { target: "The meeting starts at nine.", initial: "The meeting start at nine.", hint: "The verb is missing its ending." },
  { target: "Save your work before closing.", initial: "Save your work befor closing.", hint: "A word has lost its last letter." },
  { target: "We need two copies of this file.", initial: "We need too copies of this file.", hint: "One word sounds right but means something else." },
  { target: "Keep your hands relaxed.", initial: "Keep your hands  relaxed.", hint: "There is one space too many." },
  { target: "Accuracy comes before speed.", initial: "Accuracy comes before speeed.", hint: "A letter appears once too often." },
  { target: "Is your order ready?", initial: "Is your order ready.", hint: "The ending does not fit the sentence." },
  { target: "Type slowly, then build speed.", initial: "Type slowly then build speed.", hint: "It needs a comma where you would pause." },
  { target: "The quick brown fox jumps.", initial: "The quick borwn fox jumps.", hint: "Two letters have swapped places." },
  { target: "Meet me on Friday at noon.", initial: "Meet me on friday at noon.", hint: "A name needs a capital letter." },
  { target: "It is a beautiful morning.", initial: "It is a beatiful morning.", hint: "A vowel is missing." },
  { target: "Thank you for your patience.", initial: "Thank you for you patience.", hint: "A word has lost its last letter." },
  { target: "They left their coats inside.", initial: "They left there coats inside.", hint: "One word sounds right but means something else." },
  { target: "The dog wagged its tail.", initial: "The dog wagged it's tail.", hint: "An apostrophe is where it should not be." },
  { target: "I have never been to Norway.", initial: "I have never been to norway.", hint: "A name needs a capital letter." },
  { target: "She does not like cold tea.", initial: "She do not like cold tea.", hint: "The verb does not match the person." },
  { target: "Turn left at the second light.", initial: "Turn left at the the second light.", hint: "A word appears twice." },
  { target: "We were waiting for the bus.", initial: "We was waiting for the bus.", hint: "The verb does not match the person." },
  { target: "Bring a pen, a book and a snack.", initial: "Bring a pen a book and a snack.", hint: "A list needs a comma." },
  { target: "The train was running late.", initial: "The train was runing late.", hint: "A double letter is missing." },
  { target: "Your ticket is in the drawer.", initial: "You're ticket is in the drawer.", hint: "One word sounds right but means something else." },
  { target: "He forgot to lock the door.", initial: "He forgot too lock the door.", hint: "A word has one letter too many." },
  { target: "I will write to you tomorrow.", initial: "I will write to you tommorow.", hint: "Check which letter is doubled." },
  { target: "Nobody knew where to begin.", initial: "Nobody new where to begin.", hint: "A silent letter is missing." },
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
/** Four phrases of six keys. The same key never comes twice in a row. */
export function rhythmTrail(random = Math.random): string[] {
  const phrases = ['fjdkls', 'asdfjk', 'jfkdal', 'slakfj', 'dkjfsa', 'ghfjdk', 'eiruty', 'fvjndk', 'worjal'];
  let trail = '';
  for (let phrase = 0; phrase < 4; phrase++) {
    const choices = phrases.filter(keys => !trail.includes(keys) && !trail.endsWith(keys[0]!));
    trail += choices[Math.floor(random() * choices.length)]!;
  }
  return trail.split('');
}
