export const worlds = [
  { name: 'Home Grove', skill: 'Home row · A S D F G H J K L', scene: 'grove', missions: [
    'ff jj dd kk ss ll aa hh gg', 'sad lad ask flask glass', 'a lass adds a glass', 'a glad lad asks a lass'] },
  { name: 'River Crossing', skill: 'Upper + home rows', scene: 'river', missions: [
    'qq ww ee rr tt yy uu ii oo pp', 'quiet power write your story', 'the ferry waits at the shore', 'a quiet guide leads us past the water'] },
  { name: 'Mountain Pass', skill: 'All three letter rows', scene: 'mountain', missions: [
    'zz xx cc vv bb nn mm', 'climb brave next move calm', 'move beyond the narrow bridge', 'a brave explorer climbs the mountain'] },
  { name: 'Lantern Town', skill: 'Capitals + punctuation', scene: 'town', missions: [
    'Light the lamps.', 'Wait, which way is home?', 'Open the gate; walk inside.', 'The town is safe. Well done, explorer!'] },
  { name: 'The Citadel', skill: 'Numbers + precise sentences', scene: 'castle', missions: [
    'Gate 4: enter code 2058.', 'Collect 12 keys, then find room 7.', 'The final lock needs 95% accuracy.', 'Stay calm, type carefully, and claim the crown!'] },
] as const;

export const raceCourses = [
  { name: 'Home-row circuit', description: 'Beginner · home-row letters', text: 'a sad lad asks a glad lass a flask falls a glass adds a dash a lad has a salad' },
  { name: 'Everyday circuit', description: 'Common words · steady rhythm', text: 'find your own pace and keep your hands relaxed every small step takes you closer to the finish let accuracy lead and speed will follow with time and practice' },
  { name: 'Precision circuit', description: 'Capitals, numbers & punctuation', text: 'Ready, driver? Take lane 2. Keep a steady pace; every key matters. Pass checkpoint 3, then turn left. Accuracy wins: stay calm, breathe, and cross the finish line!' },
] as const;

export interface JourneyRun {
  index: number; offset: number; keys: number; errors: number; correct: number;
  elapsed: number; mistakes: Record<string, number>; keyAttempts: Record<string, number>;
  samples: { seconds: number; wpm: number; accuracy: number }[];
}
export function newJourneyRun(): JourneyRun { return { index: 0, offset: 0, keys: 0, errors: 0, correct: 0, elapsed: 0, mistakes: {}, keyAttempts: {}, samples: [] }; }
export function journeyAccuracy(run: JourneyRun) { return run.keys ? 100 * (run.keys - run.errors) / run.keys : 100; }
// Only exact keys advance. Modifiers, paste and navigation cannot complete a mission.
export function advanceJourney(run: JourneyRun, prompts: readonly string[], key: string) {
  const prompt = prompts[run.index];
  if (!prompt || key.length !== 1) return false;
  run.keys++;
  const expected = prompt[run.offset]!;
  run.keyAttempts[expected] = (run.keyAttempts[expected] ?? 0) + 1;
  if (key !== expected) { run.errors++; run.mistakes[expected] = (run.mistakes[expected] ?? 0) + 1; return false; }
  run.correct++; run.offset++;
  if (run.offset === prompt.length) { run.index++; run.offset = 0; }
  return true;
}
export function rivalProgress(seconds: number, wpm: number, length: number) { return Math.min(1, seconds * wpm * 5 / 60 / Math.max(1, length)); }
export function journeyPassed(run: JourneyRun, prompts: readonly string[]) { return run.index >= prompts.length && journeyAccuracy(run) >= 95; }
export function worldUnlocked(index: number, wins: ReadonlySet<number>) {
  return index >= 0 && index < worlds.length && (index === 0 || wins.has(index) || Array.from({length:index},(_,n)=>n).every(n=>wins.has(n)));
}
