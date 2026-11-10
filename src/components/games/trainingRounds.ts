export const gardenPairs = ['th', 'he', 'in', 'er', 'an', 're', 'on', 'at', 'en', 'nd', 'st', 'ou'];

export function nextGardenPair(round: number, mistakes: Record<string, number>, previous = '') {
  const weak = Object.entries(mistakes).filter(([pair, count]) => count > 0 && pair !== previous).sort((a, b) => b[1] - a[1]);
  // Alternate varied practice with a second chance at a difficult transition.
  return round % 2 === 1 && weak.length ? weak[0]![0] : gardenPairs[round % gardenPairs.length]!;
}
export const gardenSequence = (pair: string) => `${pair} ${pair.split('').reverse().join('')} ${pair}`;

export interface Delivery { recipient: string; route: string; reference: string }
export const deliveries: Delivery[] = [
  { recipient: 'Maya Chen', route: 'North / Bay 4', reference: 'PK-2048' },
  { recipient: 'Alex Rivera', route: 'East / Bay 2', reference: 'BX-7316' },
  { recipient: 'Sam Patel', route: 'West / Bay 7', reference: 'TR-5903' },
  { recipient: 'Robin Lee', route: 'South / Bay 1', reference: 'QZ-8625' },
];

export function deliveryMatches(input: Delivery, expected: Delivery) {
  return (Object.keys(expected) as (keyof Delivery)[]).every(key => input[key] === expected[key]);
}
