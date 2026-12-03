import type { CategoryId } from '../data/categories';
import { MINUTES_PER_DAY, roundTo } from './time';

export interface AllocationActivity {
  id: string;
  name: string;
  category: CategoryId;
  minutes: number;
}

export type AllocationStatus = 'under' | 'exact' | 'over';

export interface AllocationItemResult extends AllocationActivity {
  /** Share of the full 24-hour day. */
  percentOfDay: number;
  /** Share of the time the user actually allocated. */
  percentOfAllocated: number;
}

export interface AllocationResult {
  totalMinutes: number;
  /** Unallocated minutes; 0 when the day is fully or over-allocated. */
  remainingMinutes: number;
  /** Minutes beyond 24 hours; 0 unless status is "over". */
  overMinutes: number;
  status: AllocationStatus;
  unallocatedPercent: number;
  items: AllocationItemResult[];
  byCategory: Partial<Record<CategoryId, number>>;
}

/** Remaining time = 24 hours − total allocated duration (never negative; excess is reported separately). */
export function calculateRemaining(totalAllocatedMinutes: number, dayMinutes = MINUTES_PER_DAY): number {
  return Math.max(0, dayMinutes - totalAllocatedMinutes);
}

export function calculatePercentage(part: number, whole: number, decimals = 1): number {
  if (whole <= 0) return 0;
  return roundTo((part / whole) * 100, decimals);
}

export function calculateAllocation(activities: AllocationActivity[]): AllocationResult {
  for (const activity of activities) {
    if (!Number.isFinite(activity.minutes) || activity.minutes < 0) {
      throw new RangeError(`Invalid duration for "${activity.name}".`);
    }
  }

  const totalMinutes = activities.reduce((sum, a) => sum + a.minutes, 0);
  const status: AllocationStatus =
    totalMinutes === MINUTES_PER_DAY ? 'exact' : totalMinutes < MINUTES_PER_DAY ? 'under' : 'over';
  const remainingMinutes = calculateRemaining(totalMinutes);
  const overMinutes = Math.max(0, totalMinutes - MINUTES_PER_DAY);

  const byCategory: Partial<Record<CategoryId, number>> = {};
  for (const a of activities) {
    byCategory[a.category] = (byCategory[a.category] ?? 0) + a.minutes;
  }

  return {
    totalMinutes,
    remainingMinutes,
    overMinutes,
    status,
    unallocatedPercent: calculatePercentage(remainingMinutes, MINUTES_PER_DAY),
    items: activities.map((a) => ({
      ...a,
      percentOfDay: calculatePercentage(a.minutes, MINUTES_PER_DAY),
      percentOfAllocated: calculatePercentage(a.minutes, totalMinutes),
    })),
    byCategory,
  };
}
