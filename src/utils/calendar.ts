import { MINUTES_PER_DAY, MINUTES_PER_HOUR, durationBetween, wrapMinuteOfDay } from './time';

export const CALENDAR_REPEATS = ['none', 'daily', 'weekdays', 'weekends'] as const;
export type CalendarRepeat = (typeof CALENDAR_REPEATS)[number];

/** A calendar date without a time zone. month is 1–12. */
export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export interface CalendarEntry {
  id: string;
  name: string;
  /** Minutes after midnight (0–1439). An end earlier than the start continues into the next day. */
  start: number;
  end: number;
  category?: string;
}

export interface IcsOptions {
  /** Earliest day the events may fall on (normally today). */
  date: CalendarDate;
  repeat?: CalendarRepeat;
  /** Creation timestamp written to DTSTAMP. */
  stamp?: Date;
  calendarName?: string;
}

const RRULES: Record<CalendarRepeat, string | null> = {
  none: null,
  daily: 'FREQ=DAILY',
  weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  weekends: 'FREQ=WEEKLY;BYDAY=SA,SU',
};

export function isCalendarRepeat(value: unknown): value is CalendarRepeat {
  return typeof value === 'string' && (CALENDAR_REPEATS as readonly string[]).includes(value);
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

function addDays(date: CalendarDate, days: number): CalendarDate {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function isWeekend(date: CalendarDate): boolean {
  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/** First day on or after `date` that a repeating series may start on (DTSTART must match its own rule). */
export function firstOccurrence(date: CalendarDate, repeat: CalendarRepeat): CalendarDate {
  let current = date;
  if (repeat === 'weekdays') while (isWeekend(current)) current = addDays(current, 1);
  if (repeat === 'weekends') while (!isWeekend(current)) current = addDays(current, 1);
  return current;
}

/** Floating local date-time: no time zone, so 07:00 stays 07:00 wherever the calendar is opened. */
function formatLocal(date: CalendarDate, minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / MINUTES_PER_HOUR);
  return `${pad(date.year, 4)}${pad(date.month)}${pad(date.day)}T${pad(hours)}${pad(minuteOfDay % MINUTES_PER_HOUR)}00`;
}

function formatUtc(date: Date): string {
  return (
    `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** RFC 5545 limits lines to 75 octets; longer lines continue on the next line after a single space. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/**
 * Builds an iCalendar (.ics) file that Google Calendar, Apple Calendar and Outlook can import.
 * Entries without a duration are skipped.
 */
export function toIcs(entries: readonly CalendarEntry[], options: IcsOptions): string {
  const repeat = options.repeat ?? 'none';
  const first = firstOccurrence(options.date, repeat);
  const stamp = formatUtc(options.stamp ?? new Date());
  const dayKey = `${pad(first.year, 4)}${pad(first.month)}${pad(first.day)}`;
  const rule = RRULES[repeat];

  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DailyBalance//Daily Schedule Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  if (options.calendarName) lines.push(`X-WR-CALNAME:${escapeText(options.calendarName)}`);

  for (const entry of entries) {
    const duration = durationBetween(entry.start, entry.end);
    if (duration === 0) continue;
    const start = wrapMinuteOfDay(entry.start);
    const endTotal = start + duration;
    const endDate = endTotal >= MINUTES_PER_DAY ? addDays(first, 1) : first;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${entry.id.replace(/[^A-Za-z0-9-]/g, '')}-${dayKey}-${repeat}@dailybalance`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatLocal(first, start)}`,
      `DTEND:${formatLocal(endDate, endTotal % MINUTES_PER_DAY)}`,
      `SUMMARY:${escapeText(entry.name)}`,
    );
    if (entry.category) lines.push(`CATEGORIES:${escapeText(entry.category)}`);
    if (rule) lines.push(`RRULE:${rule}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
