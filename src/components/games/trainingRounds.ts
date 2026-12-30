export const gardenPairs = ['th', 'he', 'in', 'er', 'an', 'on', 'at', 'es', 'nd', 'st', 'ou', 'ed'];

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

const people = ['Maya Chen', 'Alex Rivera', 'Sam Patel', 'Robin Lee', 'Noor Haddad', 'Jonas Berg', 'Elif Kaya', 'Tomas Novak', 'Grace Okoro', 'Hana Sato', 'Luca Rossi', 'Ines Duarte', 'Omar Farouk', 'Priya Nair', 'Kofi Mensah', 'Clara Weiss'];
const sides = ['North', 'East', 'South', 'West', 'Harbour', 'Airport'];
export const DELIVERIES = 4;
/** Four labels that are different every time you open the desk. */
export function createDeliveries(random = Math.random): Delivery[] {
  const names = [...people];
  const letter = () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(random() * 20)]!;
  return Array.from({ length: DELIVERIES }, () => ({
    recipient: names.splice(Math.floor(random() * names.length), 1)[0]!,
    route: `${sides[Math.floor(random() * sides.length)]!} / Bay ${1 + Math.floor(random() * 9)}`,
    reference: `${letter()}${letter()}-${1000 + Math.floor(random() * 9000)}`,
  }));
}

export function deliveryMatches(input: Delivery, expected: Delivery) {
  return (Object.keys(expected) as (keyof Delivery)[]).every(key => input[key] === expected[key]);
}
