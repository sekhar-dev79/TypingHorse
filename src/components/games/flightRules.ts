import type { Gait } from '../../lib/gaits';
import { recallSentences } from './recallRules';

export const flightLevels: { id: Gait; label: string; wpm: number; letters: number; note: string }[] = [
  { id: 'walk', label: 'First flight', wpm: 12, letters: 150, note: 'A short hop at an easy pace' }, { id: 'trot', label: 'Island hop', wpm: 24, letters: 260, note: 'Whole sentences at a steady pace' },
  { id: 'canter', label: 'Trade wind', wpm: 40, letters: 420, note: 'A longer way with less rest' }, { id: 'gallop', label: 'Head wind', wpm: 65, letters: 620, note: 'For quick hands' },
];
/** Letters between two rings. */
export const RING_GAP = 24;
/** Whole sentences until there is enough to type. */
export function flightText(letters: number, random: () => number = Math.random): string {
  const pool = [...new Set(recallSentences)].sort(() => random() - .5); let text = '';
  for (const sentence of pool) { if (text.length >= letters) break; if (text.length + sentence.length > letters * 1.25) continue; text += (text ? ' ' : '') + sentence; }
  return text;
}
export interface Flight { level: typeof flightLevels[number]; text: string; typed: number; errors: number; keys: number; seconds: number; /** 0 is the water, 1 is as high as it goes. */ height: number; /** How quickly letters come, smoothed, in words a minute. */ pace: number; since: number; slip: boolean; ringErrors: number; rings: ('gold' | 'silver')[]; low: number; over: boolean; landed: boolean; wrongAt: number[] }
export const newFlight = (level: Flight['level'], text: string): Flight => ({ level, text, typed: 0, errors: 0, keys: 0, seconds: 0, height: .62, pace: level.wpm, since: 0, slip: false, ringErrors: 0, rings: [], low: .62, over: false, landed: false, wrongAt: [] });
export const ringCount = (text: string) => Math.floor((text.length - 8) / RING_GAP);
/** Lift comes from typing at the pace of the course. Slower than that, the plane sinks. Nothing moves before the first key. */
export function advanceFlight(flight: Flight, seconds: number): 'splash' | null {
  if (flight.over || !flight.keys) return null;
  flight.seconds += seconds; flight.since += seconds; const wait = 12 / flight.level.wpm;
  if (flight.since > wait) flight.pace += (12 / flight.since - flight.pace) * Math.min(1, seconds * 1.6);
  const lift = Math.max(-1, Math.min(.75, flight.pace / flight.level.wpm - .82)); flight.height = Math.min(1, flight.height + lift * (lift < 0 ? .11 : .16) * seconds); flight.low = Math.min(flight.low, flight.height);
  if (flight.height > 0) return null; flight.height = 0; flight.over = true; return 'splash';
}
export function pressFlight(flight: Flight, key: string): 'right' | 'wrong' | 'ring' | 'landed' | null {
  if (flight.over || key.length !== 1) return null;
  flight.keys++; if (key !== flight.text[flight.typed]) { if (!flight.slip) flight.wrongAt.push(flight.typed); flight.errors++; flight.ringErrors++; flight.slip = true; flight.height = Math.max(.02, flight.height - .035); return 'wrong'; }
  if (flight.typed) flight.pace += (Math.min(flight.level.wpm * 2.2, 12 / Math.max(.03, flight.since)) - flight.pace) * .16;
  flight.typed++; flight.since = 0; flight.slip = false;
  if (flight.typed === flight.text.length) { flight.over = flight.landed = true; return 'landed'; }
  if (flight.typed % RING_GAP === 0 && flight.rings.length < ringCount(flight.text)) { flight.rings.push(flight.ringErrors ? 'silver' : 'gold'); flight.ringErrors = 0; return 'ring'; }
  return 'right';
}
export const flightScore = (flight: Flight) => flight.rings.reduce((sum, ring) => sum + (ring === 'gold' ? 100 : 40), 0) + (flight.landed ? 200 + Math.round(flight.height * 200) : 0);
