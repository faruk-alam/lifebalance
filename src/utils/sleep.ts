import { durationBetween, signedClockDifference, wrapMinuteOfDay } from './time';

export const DEFAULT_FALL_ASLEEP_MINUTES = 15;
/** Commonly cited average; real sleep cycles vary between people and across a night, so results are estimates. */
export const APPROXIMATE_CYCLE_MINUTES = 90;

export interface SleepPlan {
  /** Time you get into bed and try to sleep. */
  bedtime: number;
  /** Estimated moment you fall asleep (bedtime + fall-asleep buffer). */
  sleepOnset: number;
  wakeTime: number;
  /** Bedtime → wake time. */
  timeInBedMinutes: number;
  /** Estimated actual sleep: time in bed minus the fall-asleep buffer. */
  sleepMinutes: number;
  fallAsleepMinutes: number;
}

function assertMinutes(value: number, label: string, max = 24 * 60): void {
  if (!Number.isFinite(value) || value < 0 || value > max) {
    throw new RangeError(`${label} must be between 0 and ${max} minutes.`);
  }
}

/** Bedtime needed to get the target sleep before a fixed wake time. */
export function bedtimeForWakeTime(
  wakeTime: number,
  targetSleepMinutes: number,
  fallAsleepMinutes = DEFAULT_FALL_ASLEEP_MINUTES,
): SleepPlan {
  assertMinutes(targetSleepMinutes, 'Target sleep', 20 * 60);
  assertMinutes(fallAsleepMinutes, 'Fall-asleep time', 180);
  const sleepOnset = wrapMinuteOfDay(wakeTime - targetSleepMinutes);
  const bedtime = wrapMinuteOfDay(sleepOnset - fallAsleepMinutes);
  return {
    bedtime,
    sleepOnset,
    wakeTime: wrapMinuteOfDay(wakeTime),
    timeInBedMinutes: targetSleepMinutes + fallAsleepMinutes,
    sleepMinutes: targetSleepMinutes,
    fallAsleepMinutes,
  };
}

/** Wake time that provides the target sleep after a given bedtime. */
export function wakeTimeForBedtime(
  bedtime: number,
  targetSleepMinutes: number,
  fallAsleepMinutes = DEFAULT_FALL_ASLEEP_MINUTES,
): SleepPlan {
  assertMinutes(targetSleepMinutes, 'Target sleep', 20 * 60);
  assertMinutes(fallAsleepMinutes, 'Fall-asleep time', 180);
  const sleepOnset = wrapMinuteOfDay(bedtime + fallAsleepMinutes);
  return {
    bedtime: wrapMinuteOfDay(bedtime),
    sleepOnset,
    wakeTime: wrapMinuteOfDay(sleepOnset + targetSleepMinutes),
    timeInBedMinutes: targetSleepMinutes + fallAsleepMinutes,
    sleepMinutes: targetSleepMinutes,
    fallAsleepMinutes,
  };
}

/**
 * Time in bed and estimated sleep between a bedtime and wake time (crossing midnight supported).
 * If the fall-asleep buffer is longer than the time in bed, estimated sleep is 0.
 */
export function sleepDuration(
  bedtime: number,
  wakeTime: number,
  fallAsleepMinutes = DEFAULT_FALL_ASLEEP_MINUTES,
): SleepPlan {
  assertMinutes(fallAsleepMinutes, 'Fall-asleep time', 180);
  const timeInBedMinutes = durationBetween(bedtime, wakeTime);
  const sleepMinutes = Math.max(0, timeInBedMinutes - fallAsleepMinutes);
  return {
    bedtime: wrapMinuteOfDay(bedtime),
    sleepOnset: wrapMinuteOfDay(bedtime + Math.min(fallAsleepMinutes, timeInBedMinutes)),
    wakeTime: wrapMinuteOfDay(wakeTime),
    timeInBedMinutes,
    sleepMinutes,
    fallAsleepMinutes,
  };
}

export interface CycleOption {
  cycles: number;
  sleepMinutes: number;
  /** Bedtime (when planning backwards from a wake time) or wake time (when planning forwards). */
  time: number;
}

/**
 * Optional bedtimes/wake times aligned with an *approximate* cycle length.
 * This is a rough planning aid only — cycle length varies and is not a precise biological rule.
 */
export function approximateCycleOptions(
  anchorTime: number,
  direction: 'bedtimes-for-wake' | 'wake-times-for-bed',
  fallAsleepMinutes = DEFAULT_FALL_ASLEEP_MINUTES,
  cycleCounts: readonly number[] = [6, 5, 4],
  cycleMinutes = APPROXIMATE_CYCLE_MINUTES,
): CycleOption[] {
  return cycleCounts.map((cycles) => {
    const sleepMinutes = cycles * cycleMinutes;
    const time =
      direction === 'bedtimes-for-wake'
        ? wrapMinuteOfDay(anchorTime - sleepMinutes - fallAsleepMinutes)
        : wrapMinuteOfDay(anchorTime + fallAsleepMinutes + sleepMinutes);
    return { cycles, sleepMinutes, time };
  });
}

/** Clock time halfway through the estimated sleep period. */
export function sleepMidpoint(plan: Pick<SleepPlan, 'sleepOnset' | 'sleepMinutes'>): number {
  return wrapMinuteOfDay(plan.sleepOnset + plan.sleepMinutes / 2);
}

export interface WeekdayWeekendComparison {
  weekday: SleepPlan;
  weekend: SleepPlan;
  /** weekend − weekday estimated sleep (minutes). */
  sleepDifferenceMinutes: number;
  /** Signed shift of the sleep midpoint from weekdays to weekends (positive = later on weekends). */
  midpointShiftMinutes: number;
  /** Average estimated nightly sleep across 5 weekday nights and 2 weekend nights. */
  weeklyAverageSleepMinutes: number;
  weeklySleepMinutes: number;
}

export function compareWeekdayWeekend(
  weekday: { bedtime: number; wakeTime: number },
  weekend: { bedtime: number; wakeTime: number },
  fallAsleepMinutes = DEFAULT_FALL_ASLEEP_MINUTES,
  weekdayNights = 5,
): WeekdayWeekendComparison {
  const wd = sleepDuration(weekday.bedtime, weekday.wakeTime, fallAsleepMinutes);
  const we = sleepDuration(weekend.bedtime, weekend.wakeTime, fallAsleepMinutes);
  const weekendNights = 7 - weekdayNights;
  const weeklySleepMinutes = wd.sleepMinutes * weekdayNights + we.sleepMinutes * weekendNights;
  return {
    weekday: wd,
    weekend: we,
    sleepDifferenceMinutes: we.sleepMinutes - wd.sleepMinutes,
    midpointShiftMinutes: signedClockDifference(sleepMidpoint(wd), sleepMidpoint(we)),
    weeklyAverageSleepMinutes: Math.round(weeklySleepMinutes / 7),
    weeklySleepMinutes,
  };
}
