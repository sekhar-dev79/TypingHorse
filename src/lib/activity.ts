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
  const format = config.testMode === 'words' ? `${config.wordCount} words` : config.testMode === 'time' ? `${config.duration}s` : words ? `${words[1]} words` : time ? `${Number(time[1]) * (time[2] === 'm' ? 60 : 1)}s` : session.kind === 'lesson' ? numeric(data.lessonIndex) === null ? 'Targeted drill' : `Lesson ${Number(data.lessonIndex) + 1}` : '';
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
