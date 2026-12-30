import type { SavedSession, SessionKind } from '../hooks/useAccount';

export type Data = Record<string, unknown>;
export const object = (value: unknown): Data => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Data : {};
export const numeric = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const text = (value: unknown) => typeof value === 'string' ? value : '';
export const kindLabels: Record<SessionKind, string> = { test: 'Tests', practice: 'Practice', lesson: 'Learning', game: 'Games' };
export interface ActivityRow {
  session: SavedSession; timestamp: number; vocabulary: string; format: string; textType: string; difficulty: string;
  seconds: number | null; wpm: number | null; accuracy: number | null; consistency: number | null;
  score: number | null; scoreUnit: string; outcome: string; group: string; groupLabel: string;
}
function measure(data: Data, names: string[]) {
  const metrics = [...(Array.isArray(data.metrics) ? data.metrics : []), ...(Array.isArray(data.details) ? data.details : [])].map(object);
  return metrics.find(item => names.includes(text(item.label).toLowerCase()))?.value;
}
function metricNumber(value: unknown): number | null {
  if (typeof value === 'number') return numeric(value);
  if (typeof value !== 'string' || !/^\d+(\.\d+)?(%|s| seconds)?$/.test(value)) return null;
  return numeric(parseFloat(value));
}

// Older sessions retain their original labels; unknown measurements stay unknown.
export function activityRow(session: SavedSession): ActivityRow {
  const data = session.data, config = object(data.configuration), settings = object(data.settings);
  const isTyping = session.kind !== 'game';
  const vocabulary = text(config.vocabulary) || (/^(Simple English|English \d+k)/i.exec(session.mode)?.[1] ?? '');
  const words = /(?:^|·)\s*(\d+) words\b/i.exec(session.mode);
  const time = /(?:^|·)\s*(\d+(?:\.\d+)?)(s|m)\b/i.exec(session.mode);
  const format = text(config.format) || (config.testMode === 'words' ? `${config.wordCount} words` : config.testMode === 'time' ? `${config.duration}s` : words ? `${words[1]} words` : time ? `${Number(time[1]) * (time[2] === 'm' ? 60 : 1)}s` : session.kind === 'lesson' ? numeric(data.lessonIndex) === null ? 'Targeted drill' : `Lesson ${Number(data.lessonIndex) + 1}` : '');
  const textType = text(config.textType) || (session.kind === 'lesson' ? 'guided lesson' : isTyping ? /alpha.?numeric/i.test(session.mode) ? 'alphanumeric' : /numbers/i.test(session.mode) ? 'numbers' : /punctuation/i.test(session.mode) ? 'punctuation' : 'words' : '');
  const difficulty = text(config.difficulty) || text(settings.difficulty) || text(data.difficulty);
  const records = Array.isArray(data.records) ? data.records.map(object) : [];
  const stats = object(data.stats);
  const seconds = numeric(data.elapsedMs) !== null ? Number(data.elapsedMs) / 1000 : numeric(data.activeSeconds) ?? numeric(data.seconds) ?? numeric(data.elapsed) ?? numeric(stats.elapsed) ?? (records.length && records.every(row => numeric(row.seconds) !== null) ? records.reduce((sum, row) => sum + Number(row.seconds), 0) : metricNumber(measure(data, ['active time'])));
  const score = numeric(data.score) ?? (records.length ? records.filter(row => row.solved === true).length : null);
  const scoreUnit = numeric(data.score) !== null ? 'pts' : 'solved';
  const outcome = data.outcome === 'abandoned' ? 'Abandoned' : data.outcome === 'stopped' ? 'Stopped' : data.isFailed === true || data.outcome === 'failed' ? 'Failed' : session.kind === 'lesson' ? data.passed === true ? 'Mastered' : 'Retry' : data.outcome === 'completed' ? 'Completed' : session.kind === 'game' ? 'Recorded' : 'Completed';
  // A game result subtitle can contain achieved round count, which is not a mode.
  const gameMode = session.mode.replace(/ · \d+ of \d+ challenges completed$/, '');
  const rules = ['stopOnError', 'confidenceMode', 'blindMode', 'freedomMode', 'quickEnd', 'minSpeed', 'minAccuracy'].map(key => [key, config[key] ?? settings[key] ?? null]);
  const ruleLabels = rules.filter(([, value]) => value !== null && value !== false && value !== 'off' && value !== 0).map(([key, value]) => `${String(key).replace(/([A-Z])/g, ' $1').toLowerCase()}: ${value}`);
  const groupLabel = isTyping ? [session.kind === 'lesson' ? session.mode : vocabulary, session.kind === 'lesson' ? '' : format, textType, difficulty || 'legacy rules', ...ruleLabels].filter(Boolean).join(' · ') : gameMode;
  const group = JSON.stringify(isTyping ? [session.kind, session.kind === 'lesson' ? session.mode : vocabulary, format, textType, difficulty, rules] : ['game', gameMode, data.difficulty ?? '', data.tempo ?? '', data.duration ?? '', scoreUnit]);
  return { session, timestamp: Date.parse(session.occurred_at), vocabulary, format, textType, difficulty, seconds, wpm: numeric(data.wpm), accuracy: numeric(data.accuracy) ?? metricNumber(measure(data, ['accuracy', 'key accuracy'])), consistency: numeric(data.consistency), score, scoreUnit, outcome, group, groupLabel };
}
export function mean(values: (number | null)[]): number | null {
  let count = 0, total = 0;
  for (const value of values) if (value !== null) { count++; total += value; }
  return count ? total / count : null;
}
export const localDay = (value: Date | number) => { const date = new Date(value); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
export function dailyActivity(rows: ActivityRow[], now = new Date(), days = 28) {
  const counts = new Map<string, { count: number; seconds: number }>();
  for (const row of rows) {
    const key = localDay(row.timestamp), old = counts.get(key) ?? { count: 0, seconds: 0 };
    counts.set(key, { count: old.count + 1, seconds: old.seconds + (row.seconds ?? 0) });
  }
  return Array.from({ length: days }, (_, index) => { const date = new Date(now); date.setDate(date.getDate() - days + index + 1); const key = localDay(date); return { day: key, ...counts.get(key) ?? { count: 0, seconds: 0 } }; });
}
export function streaks(rows: ActivityRow[], now = new Date()) {
  const days = new Set(rows.map(row => localDay(row.timestamp)));
  const ordered = [...days].sort();
  let longest = 0, run = 0;
  for (let index = 0; index < ordered.length; index++) {
    const day = new Date(`${ordered[index]}T12:00:00`); day.setDate(day.getDate() - 1);
    run = index && localDay(day) === ordered[index - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const cursor = new Date(now);
  if (!days.has(localDay(cursor))) cursor.setDate(cursor.getDate() - 1);
  let current = 0;
  while (days.has(localDay(cursor))) { current++; cursor.setDate(cursor.getDate() - 1); }
  return { current, longest, days: days.size };
}
export function compareGroup(rows: ActivityRow[]) {
  // Compare two equally sized, non-overlapping batches, up to five sessions each.
  const eligible = rows.filter(recordEligible).sort((a, b) => a.timestamp - b.timestamp);
  const size = Math.min(5, Math.floor(eligible.length / 2));
  const previous = size ? eligible.slice(-2 * size, -size) : [], recent = size ? eligible.slice(-size) : [];
  const value = (row: ActivityRow) => row.session.kind === 'game' ? row.score : row.wpm;
  return { size, previous: mean(previous.map(value)), recent: mean(recent.map(value)), previousAccuracy: mean(previous.map(row => row.accuracy)), recentAccuracy: mean(recent.map(row => row.accuracy)) };
}
export const recordEligible = (row: ActivityRow) => !['Failed', 'Abandoned', 'Stopped'].includes(row.outcome) && (row.wpm !== null || row.score !== null);
export function durationLabel(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${Math.round(seconds * 10) / 10}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}m`;
}
export function csvCell(value: unknown) {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Time in words short enough for a figure: 45 s, 12 min, 3 h 5 min. */
export function timeLabel(seconds: number | null): string {
  if (seconds === null) return '–';
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}
export function dayLabel(value: number, now = new Date()): string {
  const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
  if (localDay(value) === localDay(now)) return 'Today';
  if (localDay(value) === localDay(yesterday)) return 'Yesterday';
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
}
/** What someone did, in the words the rest of the app uses. */
export function runTitle(row: ActivityRow): string {
  const { session } = row;
  if (session.kind === 'test') return 'Speed test';
  if (session.kind === 'practice') return 'Practice';
  if (session.kind === 'game') return text(session.data.game) || session.mode;
  return text(session.data.lessonTitle) || session.mode.replace(/^Lesson · /, '');
}
export function runDetail(row: ActivityRow): string {
  const { session } = row;
  if (session.kind === 'game') return session.mode.replace(runTitle(row), '').replace(/^[\s·:-]+/, '');
  if (session.kind === 'lesson') return session.data.review === true ? 'Review' : 'Lesson';
  const length = row.format.replace(/^(\d+)s$/, (_, seconds: string) => Number(seconds) % 60 ? `${seconds} seconds` : seconds === '60' ? '1 minute' : `${Number(seconds) / 60} minutes`);
  // Drills carry their own word choice, so the vocabulary says nothing about them.
  const kind = row.textType === 'words' ? row.vocabulary : row.textType && row.textType[0]!.toUpperCase() + row.textType.slice(1);
  const rules = ({ expert: 'stops at a wrong word', master: 'stops at a wrong key' } as Record<string, string>)[row.difficulty] ?? '';
  return [kind, length, rules].filter(Boolean).join(', ');
}
export const outcomeLabels: Record<string, string> = { Mastered: 'Passed', Retry: 'Not passed yet', Failed: 'Failed', Stopped: 'Stopped', Abandoned: 'Left early' };
/** Mean of each value and the ones just before it, to show the direction under the noise. */
export const trailingMean = (values: number[], size = 5) => values.map((_, index) => { const part = values.slice(Math.max(0, index - size + 1), index + 1); return part.reduce((sum, value) => sum + value, 0) / part.length; });
/** Round axis steps that cover the values. */
export function axisTicks(low: number, high: number, count = 4): number[] {
  const span = Math.max(high - low, 1), rough = span / count, power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map(value => value * power).find(value => value >= rough) ?? power * 10);
  const from = Math.max(0, Math.floor(low / step) * step), to = Math.max(from + step, Math.ceil(high / step) * step);
  return Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step);
}
