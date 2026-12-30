/** Speed is described the way a rider would: walk, trot, canter, gallop. */
export type Gait = 'walk' | 'trot' | 'canter' | 'gallop';
export interface GaitStep { id: Gait; label: string; from: number; note: string }

export const gaits: GaitStep[] = [
  { id: 'walk', label: 'Walk', from: 0, note: 'Finding the keys' },
  { id: 'trot', label: 'Trot', from: 25, note: 'Faster than handwriting' },
  { id: 'canter', label: 'Canter', from: 45, note: 'Comfortable for everyday work' },
  { id: 'gallop', label: 'Gallop', from: 70, note: 'Typing at the speed of thought' },
];

export const gaitFor = (wpm: number): GaitStep => [...gaits].reverse().find(gait => wpm >= gait.from) ?? gaits[0]!;

/** How far a speed is from the next gait, or null at a gallop. */
export function nextGait(wpm: number): { gait: GaitStep; missing: number } | null {
  const gait = gaits.find(step => step.from > wpm);
  return gait ? { gait, missing: Math.ceil(gait.from - wpm) } : null;
}
