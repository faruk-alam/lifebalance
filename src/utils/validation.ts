import { MINUTES_PER_DAY, MINUTES_PER_HOUR, parseTimeOfDay } from './time';

export interface ValidationOutcome {
  valid: boolean;
  errors: string[];
}

export const MAX_NAME_LENGTH = 60;

/** Parses a raw form value into a number without silently altering it. Empty strings are treated as 0. */
export function parseNumberInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return 0;
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function validateHoursMinutes(
  hours: number | null,
  minutes: number | null,
  { maxTotalMinutes = MINUTES_PER_DAY }: { maxTotalMinutes?: number } = {},
): ValidationOutcome {
  const errors: string[] = [];
  if (hours === null || !Number.isFinite(hours)) errors.push('Hours must be a whole number of 0 or more.');
  else if (hours < 0) errors.push('Hours cannot be negative.');
  else if (!Number.isInteger(hours)) errors.push('Hours must be a whole number (use the minutes field for parts of an hour).');

  if (minutes === null || !Number.isFinite(minutes)) errors.push('Minutes must be a whole number of 0 or more.');
  else if (minutes < 0) errors.push('Minutes cannot be negative.');
  else if (!Number.isInteger(minutes)) errors.push('Minutes must be a whole number.');
  else if (minutes >= MINUTES_PER_HOUR) errors.push('Minutes must be between 0 and 59.');

  if (errors.length === 0 && hours !== null && minutes !== null) {
    const total = hours * MINUTES_PER_HOUR + minutes;
    if (total > maxTotalMinutes) {
      errors.push(`A single entry cannot exceed ${maxTotalMinutes / MINUTES_PER_HOUR} hours.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateMinutesValue(
  value: number | null,
  label: string,
  { min = 0, max = MINUTES_PER_DAY }: { min?: number; max?: number } = {},
): ValidationOutcome {
  const errors: string[] = [];
  if (value === null || !Number.isFinite(value)) errors.push(`${label} must be a whole number of 0 or more.`);
  else if (!Number.isInteger(value)) errors.push(`${label} must be a whole number.`);
  else if (value < min) errors.push(`${label} cannot be less than ${min}.`);
  else if (value > max) errors.push(`${label} cannot be more than ${max}.`);
  return { valid: errors.length === 0, errors };
}

export function validateTimeOfDay(value: string, label: string): ValidationOutcome {
  if (value.trim() === '') return { valid: false, errors: [`${label} is required.`] };
  return parseTimeOfDay(value) === null
    ? { valid: false, errors: [`${label} must be a valid time (HH:MM).`] }
    : { valid: true, errors: [] };
}

/** Removes control characters and surrounding whitespace; output is still rendered with textContent, never innerHTML. */
export function sanitizeText(value: string, maxLength = MAX_NAME_LENGTH): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function validateActivityName(value: string): ValidationOutcome {
  const clean = sanitizeText(value, Number.MAX_SAFE_INTEGER);
  if (clean.length === 0) return { valid: false, errors: ['Activity name is required.'] };
  if (clean.length > MAX_NAME_LENGTH) {
    return { valid: false, errors: [`Activity name must be ${MAX_NAME_LENGTH} characters or fewer.`] };
  }
  return { valid: true, errors: [] };
}
