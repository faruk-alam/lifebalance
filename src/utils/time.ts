export const MINUTES_PER_HOUR = 60;
export const HOURS_PER_DAY = 24;
export const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;
export const DAYS_PER_WEEK = 7;

export interface HoursMinutes {
  hours: number;
  minutes: number;
}

function assertNonNegativeFinite(value: number, label: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
  if (value < 0) {
    throw new RangeError(`${label} cannot be negative.`);
  }
}

/** Converts hours and minutes into a whole number of minutes. */
export function toMinutes(hours: number, minutes = 0): number {
  assertNonNegativeFinite(hours, 'Hours');
  assertNonNegativeFinite(minutes, 'Minutes');
  return Math.round(hours * MINUTES_PER_HOUR + minutes);
}

/** Splits a non-negative minute total into whole hours and remaining minutes. */
export function fromMinutes(totalMinutes: number): HoursMinutes {
  assertNonNegativeFinite(totalMinutes, 'Total minutes');
  const rounded = Math.round(totalMinutes);
  return {
    hours: Math.floor(rounded / MINUTES_PER_HOUR),
    minutes: rounded % MINUTES_PER_HOUR,
  };
}

/** Human-readable duration such as "7 h 30 min", "45 min" or "0 min". */
export function formatDuration(totalMinutes: number): string {
  const { hours, minutes } = fromMinutes(Math.abs(totalMinutes));
  const sign = totalMinutes < 0 ? '−' : '';
  if (hours === 0) return `${sign}${minutes} min`;
  if (minutes === 0) return `${sign}${hours} h`;
  return `${sign}${hours} h ${minutes} min`;
}

/** Decimal hours, e.g. 450 → 7.5 */
export function toDecimalHours(totalMinutes: number, decimals = 2): number {
  return roundTo(totalMinutes / MINUTES_PER_HOUR, decimals);
}

export function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** Normalises any minute value into the 0–1439 range of a single day. */
export function wrapMinuteOfDay(minute: number): number {
  return ((Math.round(minute) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** Parses "HH:MM" (24-hour clock, as produced by <input type="time">) into minutes after midnight. */
export function parseTimeOfDay(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
}

/** Formats minutes after midnight as "HH:MM" (24-hour) or "h:MM AM/PM" (12-hour). */
export function formatTimeOfDay(minuteOfDay: number, clock: '24h' | '12h' = '24h'): string {
  const wrapped = wrapMinuteOfDay(minuteOfDay);
  const hours = Math.floor(wrapped / MINUTES_PER_HOUR);
  const minutes = wrapped % MINUTES_PER_HOUR;
  const mm = String(minutes).padStart(2, '0');
  if (clock === '24h') return `${String(hours).padStart(2, '0')}:${mm}`;
  const suffix = hours < 12 ? 'AM' : 'PM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${mm} ${suffix}`;
}

/**
 * Duration from a start to an end time of day on a nominal 24-hour clock.
 * An end earlier than the start is treated as crossing midnight (e.g. 22:00 → 06:00 = 8 h).
 * Equal start and end return 0; callers must decide whether that is valid.
 */
export function durationBetween(startMinute: number, endMinute: number): number {
  return wrapMinuteOfDay(endMinute - startMinute);
}

export function crossesMidnight(startMinute: number, endMinute: number): boolean {
  return wrapMinuteOfDay(endMinute) < wrapMinuteOfDay(startMinute);
}

/**
 * Real elapsed minutes between two actual date-times.
 * Uses absolute timestamps, so daylight-saving transitions and time-zone offsets are handled correctly
 * (e.g. a night that includes a DST change is 1 hour shorter or longer than the clock suggests).
 */
export function elapsedMinutesBetweenDates(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  if (!Number.isFinite(ms)) throw new RangeError('Invalid date.');
  if (ms < 0) throw new RangeError('End must not be before start.');
  return Math.round(ms / 60_000);
}

/** Shortest signed difference between two clock times, in the range −720…+720 minutes. */
export function signedClockDifference(fromMinute: number, toMinute: number): number {
  let diff = wrapMinuteOfDay(toMinute - fromMinute);
  if (diff > MINUTES_PER_DAY / 2) diff -= MINUTES_PER_DAY;
  return diff;
}
