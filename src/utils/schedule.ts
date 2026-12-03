import type { CategoryId } from '../data/categories';
import { MINUTES_PER_DAY, durationBetween, wrapMinuteOfDay } from './time';

/** A chronological entry on a nominal 24-hour day. start/end are minutes after midnight (0–1439). */
export interface ScheduleEntry {
  id: string;
  name: string;
  category: CategoryId;
  start: number;
  end: number;
}

/** Half-open interval [start, end) inside a single day, 0 ≤ start < end ≤ 1440. */
export interface Interval {
  start: number;
  end: number;
}

export interface Overlap {
  firstId: string;
  secondId: string;
  minutes: number;
}

/** A free period. end may be smaller than start when the gap crosses midnight. */
export interface Gap {
  start: number;
  end: number;
  minutes: number;
}

export interface ScheduleAnalysis {
  /** Minutes covered by at least one entry (overlaps counted once). */
  coveredMinutes: number;
  unscheduledMinutes: number;
  /** Naive sum of entry durations; larger than coveredMinutes when entries overlap. */
  sumOfDurations: number;
  overlaps: Overlap[];
  gaps: Gap[];
  /** Per-category time with overlaps inside the same category counted once. */
  categoryTotals: Partial<Record<CategoryId, number>>;
  zeroDurationIds: string[];
}

/** Splits a time range into same-day intervals; ranges crossing midnight become two intervals. */
export function toIntervals(start: number, end: number): Interval[] {
  const s = wrapMinuteOfDay(start);
  const e = wrapMinuteOfDay(end);
  if (s === e) return [];
  if (e > s) return [{ start: s, end: e }];
  const parts: Interval[] = [{ start: s, end: MINUTES_PER_DAY }];
  if (e > 0) parts.push({ start: 0, end: e });
  return parts;
}

export function entryDuration(entry: Pick<ScheduleEntry, 'start' | 'end'>): number {
  return durationBetween(entry.start, entry.end);
}

export function mergeIntervals(intervals: readonly Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Interval[] = [];
  for (const current of sorted) {
    const last = merged[merged.length - 1];
    if (last && current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}

export function totalLength(intervals: readonly Interval[]): number {
  return intervals.reduce((sum, i) => sum + (i.end - i.start), 0);
}

export function intersectionLength(a: readonly Interval[], b: readonly Interval[]): number {
  let total = 0;
  for (const x of a) {
    for (const y of b) {
      const overlap = Math.min(x.end, y.end) - Math.max(x.start, y.start);
      if (overlap > 0) total += overlap;
    }
  }
  return total;
}

export function findOverlaps(entries: readonly ScheduleEntry[]): Overlap[] {
  const intervals = entries.map((e) => toIntervals(e.start, e.end));
  const overlaps: Overlap[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const minutes = intersectionLength(intervals[i]!, intervals[j]!);
      if (minutes > 0) overlaps.push({ firstId: entries[i]!.id, secondId: entries[j]!.id, minutes });
    }
  }
  return overlaps;
}

export function findGaps(entries: readonly ScheduleEntry[]): Gap[] {
  const merged = mergeIntervals(entries.flatMap((e) => toIntervals(e.start, e.end)));
  if (merged.length === 0) return [{ start: 0, end: 0, minutes: MINUTES_PER_DAY }];

  const gaps: Gap[] = [];
  let cursor = 0;
  for (const interval of merged) {
    if (interval.start > cursor) gaps.push({ start: cursor, end: interval.start, minutes: interval.start - cursor });
    cursor = interval.end;
  }
  if (cursor < MINUTES_PER_DAY) gaps.push({ start: cursor, end: MINUTES_PER_DAY, minutes: MINUTES_PER_DAY - cursor });

  // Join a gap ending at midnight with a gap starting at midnight into one overnight gap.
  const first = gaps[0];
  const last = gaps[gaps.length - 1];
  if (gaps.length > 1 && first && last && first.start === 0 && last.end === MINUTES_PER_DAY) {
    gaps.pop();
    gaps.shift();
    gaps.push({ start: last.start, end: first.end, minutes: first.minutes + last.minutes });
  }
  return gaps
    .map((g) => ({ ...g, end: wrapMinuteOfDay(g.end) }))
    .sort((a, b) => a.start - b.start);
}

export function categoryTotals(entries: readonly ScheduleEntry[]): Partial<Record<CategoryId, number>> {
  const grouped = new Map<CategoryId, Interval[]>();
  for (const entry of entries) {
    const list = grouped.get(entry.category) ?? [];
    list.push(...toIntervals(entry.start, entry.end));
    grouped.set(entry.category, list);
  }
  const totals: Partial<Record<CategoryId, number>> = {};
  for (const [category, intervals] of grouped) {
    totals[category] = totalLength(mergeIntervals(intervals));
  }
  return totals;
}

export function analyzeSchedule(entries: readonly ScheduleEntry[]): ScheduleAnalysis {
  const coveredMinutes = totalLength(mergeIntervals(entries.flatMap((e) => toIntervals(e.start, e.end))));
  return {
    coveredMinutes,
    unscheduledMinutes: MINUTES_PER_DAY - coveredMinutes,
    sumOfDurations: entries.reduce((sum, e) => sum + entryDuration(e), 0),
    overlaps: findOverlaps(entries),
    gaps: findGaps(entries),
    categoryTotals: categoryTotals(entries),
    zeroDurationIds: entries.filter((e) => entryDuration(e) === 0).map((e) => e.id),
  };
}

export function sortByStart<T extends Pick<ScheduleEntry, 'start'>>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => a.start - b.start);
}

export interface MomentStatus {
  /** Entries in progress at the given minute, in start order. */
  current: ScheduleEntry[];
  /** The entry that starts soonest after the given minute (wrapping past midnight); never one already in progress. */
  next: ScheduleEntry | null;
  minutesUntilNext: number | null;
}

/** What is happening at a given minute of the day, and what starts next. */
export function statusAt(entries: readonly ScheduleEntry[], minuteOfDay: number): MomentStatus {
  const now = wrapMinuteOfDay(minuteOfDay);
  const current = sortByStart(
    entries.filter((e) => toIntervals(e.start, e.end).some((interval) => now >= interval.start && now < interval.end)),
  );

  let next: ScheduleEntry | null = null;
  let wait = MINUTES_PER_DAY;
  for (const entry of entries) {
    if (entryDuration(entry) === 0 || current.includes(entry)) continue;
    const untilStart = wrapMinuteOfDay(entry.start - now);
    if (untilStart < wait) {
      wait = untilStart;
      next = entry;
    }
  }
  return { current, next, minutesUntilNext: next ? wait : null };
}
