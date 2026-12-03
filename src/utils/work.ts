import { MINUTES_PER_DAY, durationBetween } from './time';

export interface WorkDayInput {
  start: number;
  end: number;
  /** Unpaid break minutes deducted from the span between start and end. */
  unpaidBreakMinutes: number;
}

export interface WorkDayResult {
  spanMinutes: number;
  workedMinutes: number;
  breakMinutes: number;
  breakPercent: number;
}

export function calculateWorkDay({ start, end, unpaidBreakMinutes }: WorkDayInput): WorkDayResult {
  if (!Number.isFinite(unpaidBreakMinutes) || unpaidBreakMinutes < 0) {
    throw new RangeError('Break time cannot be negative.');
  }
  const spanMinutes = durationBetween(start, end);
  if (spanMinutes === 0) throw new RangeError('Start and end time cannot be the same.');
  if (unpaidBreakMinutes > spanMinutes) throw new RangeError('Break time cannot be longer than the working period.');
  const workedMinutes = spanMinutes - unpaidBreakMinutes;
  return {
    spanMinutes,
    workedMinutes,
    breakMinutes: unpaidBreakMinutes,
    breakPercent: Math.round((unpaidBreakMinutes / spanMinutes) * 1000) / 10,
  };
}

/** Minutes worked beyond a threshold (daily or weekly). */
export function calculateOvertime(workedMinutes: number, thresholdMinutes: number): number {
  if (workedMinutes < 0 || thresholdMinutes < 0) throw new RangeError('Values cannot be negative.');
  return Math.max(0, workedMinutes - thresholdMinutes);
}

export type WorkMode = 'office' | 'remote' | 'off';

export interface WorkWeekDay {
  day: string;
  mode: WorkMode;
  workedMinutes: number;
  /** Round-trip commute; only counted on office days. */
  commuteMinutes: number;
}

export interface WorkWeekResult {
  workedMinutes: number;
  commuteMinutes: number;
  /** Worked + commute: total time committed to work. */
  workRelatedMinutes: number;
  overtimeMinutes: number;
  underMinutes: number;
  officeDays: number;
  remoteDays: number;
  daysOff: number;
  averagePerWorkingDay: number;
}

export function calculateWorkWeek(days: readonly WorkWeekDay[], contractedWeeklyMinutes: number): WorkWeekResult {
  let workedMinutes = 0;
  let commuteMinutes = 0;
  let officeDays = 0;
  let remoteDays = 0;
  let daysOff = 0;
  for (const d of days) {
    if (d.workedMinutes < 0 || d.commuteMinutes < 0) throw new RangeError(`Invalid values for ${d.day}.`);
    if (d.workedMinutes > MINUTES_PER_DAY) throw new RangeError(`${d.day} cannot exceed 24 hours of work.`);
    if (d.mode === 'off') {
      daysOff++;
      continue;
    }
    workedMinutes += d.workedMinutes;
    if (d.mode === 'office') {
      officeDays++;
      commuteMinutes += d.commuteMinutes;
    } else {
      remoteDays++;
    }
  }
  const workingDays = officeDays + remoteDays;
  return {
    workedMinutes,
    commuteMinutes,
    workRelatedMinutes: workedMinutes + commuteMinutes,
    overtimeMinutes: calculateOvertime(workedMinutes, contractedWeeklyMinutes),
    underMinutes: Math.max(0, contractedWeeklyMinutes - workedMinutes),
    officeDays,
    remoteDays,
    daysOff,
    averagePerWorkingDay: workingDays > 0 ? Math.round(workedMinutes / workingDays) : 0,
  };
}

/** How the rest of a day looks after work, commute and sleep are accounted for. */
export function workRestBalance(workMinutes: number, commuteMinutes: number, sleepMinutes: number) {
  const committed = workMinutes + commuteMinutes + sleepMinutes;
  return {
    committedMinutes: committed,
    remainingMinutes: Math.max(0, MINUTES_PER_DAY - committed),
    overMinutes: Math.max(0, committed - MINUTES_PER_DAY),
  };
}
