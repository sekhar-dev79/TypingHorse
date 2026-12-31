import type { EngineState } from '../core/TypingEngine';
import { supabase } from './supabase';

export type BoardPeriod = 'day' | 'week';
export interface BoardRow { place: number; name: string; /** Words a minute, or for a week the best speeds of its days added up. */ score: number; accuracy: number; days: number; me: boolean }
export interface Board { joined: boolean; riders: number; rows: BoardRow[]; mine: BoardRow | null }
export type PagePeriod = BoardPeriod | 'all';
export interface PageRow { place: number; name: string; score: number; accuracy: number | null; days: number; day: string; me: boolean }
export interface PageBoard { joined: boolean; riders: number; rows: PageRow[]; mine: PageRow | null }
export interface Leader { board: string; name: string; score: number; riders: number; mine: number | null }
export const PAGE_ROWS = 50;
export interface RideRun { id: string; day: string; state: Pick<EngineState, 'replay' | 'correctChars' | 'accuracy'> }

/** The database has no leaderboards yet, so nothing about them is shown. */
export class NoBoards extends Error {}
async function ask<T>(name: string, values: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new NoBoards();
  const { data, error } = await supabase.rpc(name, values);
  if (error) throw error.code === 'PGRST202' || error.code === '42883' ? new NoBoards() : new Error(error.message);
  return data as T;
}
export const readLeaderboard = (board: string, period: PagePeriod, day: string, from: number) => ask<PageBoard>('leaderboard', { p_board: board, p_period: period, p_day: day, p_from: from });
export const readLeaders = (period: PagePeriod, day: string) => ask<{ joined: boolean; boards: Leader[] }>('leaders', { p_period: period, p_day: day });
export const readBoard = (period: BoardPeriod, day: string) => ask<Board>('ride_board', { p_period: period, p_day: day });

const reasons: Record<string, string> = {
  accuracy: 'Runs count from 80% accuracy.', unfinished: 'Too many words were left wrong for this run to count.', 'old-day': 'This ride is over. Today has a new one.',
  'other-text': 'The text was not today\u2019s ride. Load the page again and take another run.', recording: 'This run could not be checked, so it does not count.',
};
const sent = new Set<string>();
/** Tells every leaderboard on the page that places have changed. */
export const BOARD_CHANGED = 'th-board-changed';
export async function joinBoard(join: boolean) {
  await ask<null>('ride_join', { p_join: join });
  // Leaving removes the results, so a run may be entered again after coming back.
  if (!join) sent.clear();
  window.dispatchEvent(new Event(BOARD_CHANGED));
}
/** Sends a run once. Gives back why it does not count, or null when it does. */
export async function enterRide({ id, day, state }: RideRun): Promise<string | null> {
  const { replay } = state;
  if (!replay) return reasons.recording!;
  if (sent.has(id)) return null;
  const answer = await ask<string | null>('ride_enter', { p_day: day, p_text: replay.text, p_keys: replay.keys, p_gaps: replay.gaps, p_total: replay.total, p_correct: state.correctChars, p_accuracy: state.accuracy });
  if (answer) return reasons[answer] ?? reasons.recording!;
  sent.add(id);
  window.dispatchEvent(new Event(BOARD_CHANGED));
  return null;
}
