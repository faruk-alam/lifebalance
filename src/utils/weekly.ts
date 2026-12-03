import { DAYS_PER_WEEK, roundTo } from './time';

/** Sum of per-day minute values (any number of days, typically 7). */
export function weeklyTotal(dailyMinutes: readonly number[]): number {
  return dailyMinutes.reduce((sum, value) => {
    if (!Number.isFinite(value) || value < 0) throw new RangeError('Daily minutes must be non-negative numbers.');
    return sum + value;
  }, 0);
}

/** Weekly minutes from a session length and the number of sessions per week. */
export function weeklyFromFrequency(minutesPerSession: number, sessionsPerWeek: number): number {
  if (!Number.isFinite(minutesPerSession) || minutesPerSession < 0) {
    throw new RangeError('Minutes per session must be a non-negative number.');
  }
  if (!Number.isInteger(sessionsPerWeek) || sessionsPerWeek < 0 || sessionsPerWeek > 21) {
    throw new RangeError('Sessions per week must be a whole number between 0 and 21.');
  }
  return minutesPerSession * sessionsPerWeek;
}

/** Average minutes per day across a 7-day week. */
export function dailyAverage(weeklyMinutes: number, days = DAYS_PER_WEEK): number {
  if (days <= 0) return 0;
  return roundTo(weeklyMinutes / days, 1);
}

export interface FrequencyActivity {
  id: string;
  name: string;
  minutesPerSession: number;
  sessionsPerWeek: number;
}

export interface FrequencyTotals {
  items: Array<FrequencyActivity & { weeklyMinutes: number; dailyAverageMinutes: number }>;
  weeklyMinutes: number;
  dailyAverageMinutes: number;
}

export function calculateFrequencyTotals(activities: readonly FrequencyActivity[]): FrequencyTotals {
  const items = activities.map((a) => {
    const weekly = weeklyFromFrequency(a.minutesPerSession, a.sessionsPerWeek);
    return { ...a, weeklyMinutes: weekly, dailyAverageMinutes: dailyAverage(weekly) };
  });
  const weeklyMinutes = items.reduce((sum, i) => sum + i.weeklyMinutes, 0);
  return { items, weeklyMinutes, dailyAverageMinutes: dailyAverage(weeklyMinutes) };
}

export function progressTowardTarget(actualMinutes: number, targetMinutes: number) {
  const remaining = Math.max(0, targetMinutes - actualMinutes);
  return {
    met: actualMinutes >= targetMinutes,
    remainingMinutes: remaining,
    percent: targetMinutes > 0 ? roundTo((actualMinutes / targetMinutes) * 100, 0) : 0,
  };
}

export interface ExerciseDay {
  moderateMinutes: number;
  vigorousMinutes: number;
  strength: boolean;
}

export interface ExerciseWeekSummary {
  moderateMinutes: number;
  vigorousMinutes: number;
  /**
   * Moderate-equivalent minutes, counting 1 vigorous minute as 2 moderate minutes —
   * the equivalence used in the WHO 2020 physical activity guidelines.
   */
  moderateEquivalentMinutes: number;
  strengthDays: number;
  activeDays: number;
  totalMinutes: number;
}

export function summarizeExerciseWeek(days: readonly ExerciseDay[]): ExerciseWeekSummary {
  let moderate = 0;
  let vigorous = 0;
  let strengthDays = 0;
  let activeDays = 0;
  for (const d of days) {
    if (d.moderateMinutes < 0 || d.vigorousMinutes < 0) throw new RangeError('Exercise minutes cannot be negative.');
    moderate += d.moderateMinutes;
    vigorous += d.vigorousMinutes;
    if (d.strength) strengthDays++;
    if (d.moderateMinutes + d.vigorousMinutes > 0 || d.strength) activeDays++;
  }
  return {
    moderateMinutes: moderate,
    vigorousMinutes: vigorous,
    moderateEquivalentMinutes: moderate + vigorous * 2,
    strengthDays,
    activeDays,
    totalMinutes: moderate + vigorous,
  };
}
