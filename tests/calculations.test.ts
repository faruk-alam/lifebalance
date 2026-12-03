import { describe, expect, it } from 'vitest';
import {
  crossesMidnight,
  durationBetween,
  elapsedMinutesBetweenDates,
  formatDuration,
  formatTimeOfDay,
  fromMinutes,
  parseTimeOfDay,
  signedClockDifference,
  toMinutes,
} from '../src/utils/time';
import { calculateAllocation, calculateRemaining } from '../src/utils/allocation';
import { analyzeSchedule, findGaps, findOverlaps, statusAt, toIntervals, type ScheduleEntry } from '../src/utils/schedule';
import { toIcs } from '../src/utils/calendar';
import { decodeSharedSchedule, encodeSharedSchedule, readShareToken, type SharedSchedule } from '../src/utils/share';
import { SCHEDULE_TEMPLATES } from '../src/data/templates';
import {
  approximateCycleOptions,
  bedtimeForWakeTime,
  compareWeekdayWeekend,
  sleepDuration,
  wakeTimeForBedtime,
} from '../src/utils/sleep';
import {
  calculateFrequencyTotals,
  progressTowardTarget,
  summarizeExerciseWeek,
  weeklyFromFrequency,
  weeklyTotal,
} from '../src/utils/weekly';
import { calculateOvertime, calculateWorkDay, calculateWorkWeek } from '../src/utils/work';
import { parseNumberInput, sanitizeText, validateHoursMinutes, validateTimeOfDay } from '../src/utils/validation';
import { toCsv } from '../src/utils/export';
import { createStore } from '../src/utils/storage';
import { sanitizeAnalyticsParams } from '../src/utils/analytics';

const t = (hhmm: string) => parseTimeOfDay(hhmm)!;

describe('time conversion', () => {
  it('converts hours and minutes to minutes and back', () => {
    expect(toMinutes(7, 30)).toBe(450);
    expect(toMinutes(1.5)).toBe(90);
    expect(fromMinutes(450)).toEqual({ hours: 7, minutes: 30 });
    expect(fromMinutes(0)).toEqual({ hours: 0, minutes: 0 });
  });

  it('rejects negative and non-finite input instead of silently fixing it', () => {
    expect(() => toMinutes(-1)).toThrow(RangeError);
    expect(() => toMinutes(1, Number.NaN)).toThrow(RangeError);
    expect(() => fromMinutes(-5)).toThrow(RangeError);
  });

  it('formats durations and clock times', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(480)).toBe('8 h');
    expect(formatDuration(-90)).toBe('−1 h 30 min');
    expect(formatTimeOfDay(t('00:05'), '12h')).toBe('12:05 AM');
    expect(formatTimeOfDay(t('13:30'), '12h')).toBe('1:30 PM');
    expect(formatTimeOfDay(-30)).toBe('23:30');
  });

  it('parses only valid HH:MM strings', () => {
    expect(parseTimeOfDay('07:45')).toBe(465);
    expect(parseTimeOfDay('24:00')).toBeNull();
    expect(parseTimeOfDay('7:45')).toBeNull();
    expect(parseTimeOfDay('')).toBeNull();
  });

  it('handles activities crossing midnight', () => {
    expect(durationBetween(t('22:00'), t('06:00'))).toBe(480);
    expect(durationBetween(t('23:30'), t('00:15'))).toBe(45);
    expect(crossesMidnight(t('22:00'), t('06:00'))).toBe(true);
    expect(durationBetween(t('09:00'), t('09:00'))).toBe(0);
  });

  it('uses real elapsed time across daylight-saving changes', () => {
    // Italy, spring forward on 29 March 2026: 01:00 CET → 08:00 CEST is 6 real hours, not 7.
    const start = new Date('2026-03-29T01:00:00+01:00');
    const end = new Date('2026-03-29T08:00:00+02:00');
    expect(elapsedMinutesBetweenDates(start, end)).toBe(360);
    // Autumn back on 25 October 2026: 01:00 CEST → 08:00 CET is 8 real hours.
    expect(
      elapsedMinutesBetweenDates(new Date('2026-10-25T01:00:00+02:00'), new Date('2026-10-25T08:00:00+01:00')),
    ).toBe(480);
    expect(() => elapsedMinutesBetweenDates(end, start)).toThrow(RangeError);
  });

  it('computes the shortest signed clock difference', () => {
    expect(signedClockDifference(t('23:00'), t('01:00'))).toBe(120);
    expect(signedClockDifference(t('01:00'), t('23:00'))).toBe(-120);
  });
});

describe('24-hour allocation', () => {
  const act = (id: string, minutes: number, category: 'sleep' | 'work' | 'other' = 'other') => ({
    id,
    name: id,
    category,
    minutes,
  });

  it('reports exactly 24 hours allocated', () => {
    const r = calculateAllocation([act('sleep', 480, 'sleep'), act('work', 480, 'work'), act('rest', 480)]);
    expect(r.status).toBe('exact');
    expect(r.totalMinutes).toBe(1440);
    expect(r.remainingMinutes).toBe(0);
    expect(r.overMinutes).toBe(0);
    expect(r.items.map((i) => i.percentOfDay)).toEqual([33.3, 33.3, 33.3]);
  });

  it('reports remaining time when less than 24 hours is allocated', () => {
    const r = calculateAllocation([act('sleep', 450, 'sleep'), act('work', 480, 'work')]);
    expect(r.status).toBe('under');
    expect(r.remainingMinutes).toBe(510);
    expect(r.unallocatedPercent).toBe(35.4);
    expect(calculateRemaining(930)).toBe(510);
  });

  it('flags over-allocation without reporting negative remaining time', () => {
    const r = calculateAllocation([act('sleep', 600, 'sleep'), act('work', 720, 'work'), act('x', 180)]);
    expect(r.status).toBe('over');
    expect(r.remainingMinutes).toBe(0);
    expect(r.overMinutes).toBe(60);
  });

  it('handles zero-duration activities', () => {
    const r = calculateAllocation([act('a', 0), act('b', 60)]);
    expect(r.items[0]!.percentOfDay).toBe(0);
    expect(r.items[0]!.percentOfAllocated).toBe(0);
    expect(r.totalMinutes).toBe(60);
    expect(calculateAllocation([]).remainingMinutes).toBe(1440);
    expect(calculateAllocation([act('a', 0)]).items[0]!.percentOfAllocated).toBe(0);
  });

  it('groups by category and rejects invalid durations', () => {
    const r = calculateAllocation([act('a', 60, 'work'), act('b', 30, 'work')]);
    expect(r.byCategory.work).toBe(90);
    expect(() => calculateAllocation([act('bad', -5)])).toThrow(RangeError);
  });
});

describe('chronological schedule', () => {
  const entry = (id: string, start: string, end: string, category: ScheduleEntry['category'] = 'other'): ScheduleEntry => ({
    id,
    name: id,
    category,
    start: t(start),
    end: t(end),
  });

  it('splits entries crossing midnight', () => {
    expect(toIntervals(t('22:00'), t('06:00'))).toEqual([
      { start: 1320, end: 1440 },
      { start: 0, end: 360 },
    ]);
    expect(toIntervals(t('22:00'), t('00:00'))).toEqual([{ start: 1320, end: 1440 }]);
  });

  it('detects overlapping activities, including across midnight', () => {
    const overlaps = findOverlaps([
      entry('sleep', '23:00', '07:00', 'sleep'),
      entry('reading', '22:30', '23:30', 'learning'),
      entry('gym', '06:30', '07:30', 'exercise'),
      entry('work', '09:00', '17:00', 'work'),
    ]);
    expect(overlaps).toEqual([
      { firstId: 'sleep', secondId: 'reading', minutes: 30 },
      { firstId: 'sleep', secondId: 'gym', minutes: 30 },
    ]);
  });

  it('does not double count overlapping time in totals', () => {
    const a = analyzeSchedule([entry('w1', '09:00', '13:00', 'work'), entry('w2', '12:00', '17:00', 'work')]);
    expect(a.sumOfDurations).toBe(540);
    expect(a.coveredMinutes).toBe(480);
    expect(a.categoryTotals.work).toBe(480);
    expect(a.unscheduledMinutes).toBe(960);
  });

  it('detects empty periods and merges an overnight gap', () => {
    const gaps = findGaps([entry('work', '09:00', '17:00'), entry('dinner', '19:00', '20:00')]);
    expect(gaps).toEqual([
      { start: t('17:00'), end: t('19:00'), minutes: 120 },
      { start: t('20:00'), end: t('09:00'), minutes: 780 },
    ]);
    expect(findGaps([])).toEqual([{ start: 0, end: 0, minutes: 1440 }]);
    expect(findGaps([entry('sleep', '22:00', '22:00')])).toEqual([{ start: 0, end: 0, minutes: 1440 }]);
  });

  it('reports no gaps for a fully covered day and flags zero-duration entries', () => {
    const a = analyzeSchedule([
      entry('sleep', '22:00', '06:00', 'sleep'),
      entry('day', '06:00', '22:00'),
      entry('empty', '10:00', '10:00'),
    ]);
    expect(a.gaps).toEqual([]);
    expect(a.coveredMinutes).toBe(1440);
    expect(a.zeroDurationIds).toEqual(['empty']);
  });
});

describe('sleep calculations', () => {
  it('calculates sleep duration with a fall-asleep buffer', () => {
    const r = sleepDuration(t('23:00'), t('07:00'), 20);
    expect(r.timeInBedMinutes).toBe(480);
    expect(r.sleepMinutes).toBe(460);
    expect(r.sleepOnset).toBe(t('23:20'));
  });

  it('never returns negative sleep when the buffer exceeds time in bed', () => {
    const r = sleepDuration(t('06:50'), t('07:00'), 30);
    expect(r.sleepMinutes).toBe(0);
    expect(r.sleepOnset).toBe(t('07:00'));
  });

  it('plans bedtime from a wake time and wake time from a bedtime', () => {
    const bed = bedtimeForWakeTime(t('06:30'), 480, 15);
    expect(bed.bedtime).toBe(t('22:15'));
    expect(bed.sleepOnset).toBe(t('22:30'));
    expect(bed.timeInBedMinutes).toBe(495);
    const wake = wakeTimeForBedtime(t('23:45'), 450, 15);
    expect(wake.wakeTime).toBe(t('07:30'));
  });

  it('produces approximate cycle-based options', () => {
    const opts = approximateCycleOptions(t('07:00'), 'bedtimes-for-wake', 15);
    expect(opts.map((o) => formatTimeOfDay(o.time))).toEqual(['21:45', '23:15', '00:45']);
  });

  it('compares weekday and weekend schedules', () => {
    const c = compareWeekdayWeekend(
      { bedtime: t('23:00'), wakeTime: t('06:30') },
      { bedtime: t('00:30'), wakeTime: t('09:00') },
      15,
    );
    expect(c.weekday.sleepMinutes).toBe(435);
    expect(c.weekend.sleepMinutes).toBe(495);
    expect(c.sleepDifferenceMinutes).toBe(60);
    expect(c.midpointShiftMinutes).toBe(120);
    expect(c.weeklySleepMinutes).toBe(435 * 5 + 495 * 2);
  });
});

describe('weekly totals', () => {
  it('sums different weekly schedules', () => {
    expect(weeklyTotal([480, 480, 480, 480, 240, 0, 0])).toBe(2160);
    expect(weeklyTotal([30, 0, 45, 0, 30, 90, 0])).toBe(195);
    expect(() => weeklyTotal([60, -1])).toThrow(RangeError);
  });

  it('calculates frequency-based totals', () => {
    expect(weeklyFromFrequency(30, 5)).toBe(150);
    const r = calculateFrequencyTotals([
      { id: 'walk', name: 'Walk', minutesPerSession: 30, sessionsPerWeek: 5 },
      { id: 'gym', name: 'Gym', minutesPerSession: 60, sessionsPerWeek: 2 },
    ]);
    expect(r.weeklyMinutes).toBe(270);
    expect(r.dailyAverageMinutes).toBe(38.6);
    expect(() => weeklyFromFrequency(30, 2.5)).toThrow(RangeError);
  });

  it('summarises an exercise week with vigorous minutes counted double', () => {
    const s = summarizeExerciseWeek([
      { moderateMinutes: 30, vigorousMinutes: 0, strength: false },
      { moderateMinutes: 0, vigorousMinutes: 25, strength: true },
      { moderateMinutes: 0, vigorousMinutes: 0, strength: false },
      { moderateMinutes: 45, vigorousMinutes: 0, strength: true },
      { moderateMinutes: 0, vigorousMinutes: 0, strength: false },
      { moderateMinutes: 60, vigorousMinutes: 20, strength: false },
      { moderateMinutes: 0, vigorousMinutes: 0, strength: false },
    ]);
    expect(s.moderateMinutes).toBe(135);
    expect(s.vigorousMinutes).toBe(45);
    expect(s.moderateEquivalentMinutes).toBe(225);
    expect(s.strengthDays).toBe(2);
    expect(s.activeDays).toBe(4);
    expect(progressTowardTarget(s.moderateEquivalentMinutes, 150).met).toBe(true);
    expect(progressTowardTarget(100, 150)).toEqual({ met: false, remainingMinutes: 50, percent: 67 });
  });
});

describe('work calculations', () => {
  it('calculates a working day with breaks and overtime', () => {
    const d = calculateWorkDay({ start: t('08:30'), end: t('17:30'), unpaidBreakMinutes: 60 });
    expect(d.workedMinutes).toBe(480);
    expect(calculateOvertime(d.workedMinutes, 450)).toBe(30);
    expect(calculateOvertime(420, 480)).toBe(0);
  });

  it('supports night shifts and rejects invalid breaks', () => {
    expect(calculateWorkDay({ start: t('22:00'), end: t('06:00'), unpaidBreakMinutes: 30 }).workedMinutes).toBe(450);
    expect(() => calculateWorkDay({ start: t('09:00'), end: t('10:00'), unpaidBreakMinutes: 90 })).toThrow();
    expect(() => calculateWorkDay({ start: t('09:00'), end: t('09:00'), unpaidBreakMinutes: 0 })).toThrow();
  });

  it('calculates a hybrid week with commuting only on office days', () => {
    const r = calculateWorkWeek(
      [
        { day: 'Mon', mode: 'office', workedMinutes: 480, commuteMinutes: 60 },
        { day: 'Tue', mode: 'remote', workedMinutes: 480, commuteMinutes: 60 },
        { day: 'Wed', mode: 'office', workedMinutes: 540, commuteMinutes: 60 },
        { day: 'Thu', mode: 'remote', workedMinutes: 480, commuteMinutes: 0 },
        { day: 'Fri', mode: 'office', workedMinutes: 420, commuteMinutes: 60 },
        { day: 'Sat', mode: 'off', workedMinutes: 300, commuteMinutes: 0 },
        { day: 'Sun', mode: 'off', workedMinutes: 0, commuteMinutes: 0 },
      ],
      2400,
    );
    expect(r.workedMinutes).toBe(2400);
    expect(r.commuteMinutes).toBe(180);
    expect(r.overtimeMinutes).toBe(0);
    expect(r.officeDays).toBe(3);
    expect(r.remoteDays).toBe(2);
    expect(r.daysOff).toBe(2);
  });
});

describe('validation and safety', () => {
  it('validates hours and minutes without altering them', () => {
    expect(validateHoursMinutes(7, 30).valid).toBe(true);
    expect(validateHoursMinutes(24, 0).valid).toBe(true);
    expect(validateHoursMinutes(24, 1).errors[0]).toMatch(/cannot exceed/);
    expect(validateHoursMinutes(1, 60).errors[0]).toMatch(/0 and 59/);
    expect(validateHoursMinutes(-1, 0).valid).toBe(false);
    expect(validateHoursMinutes(null, 0).valid).toBe(false);
  });

  it('parses numeric input strictly', () => {
    expect(parseNumberInput('')).toBe(0);
    expect(parseNumberInput('12')).toBe(12);
    expect(parseNumberInput('-3')).toBeNull();
    expect(parseNumberInput('1e3')).toBeNull();
    expect(validateTimeOfDay('', 'Bedtime').valid).toBe(false);
  });

  it('sanitises text and CSV output', () => {
    expect(sanitizeText('  Gym\u0000 ')).toBe('Gym');
    expect(toCsv([['Name', 'Minutes'], ['=HYPERLINK("x")', 30], ['A, B', 5]])).toBe(
      'Name,Minutes\r\n"\'=HYPERLINK(""x"")",30\r\n"A, B",5',
    );
  });

  it('stores data locally under a namespace and can delete it all', () => {
    const map = new Map<string, string>();
    const storage = {
      get length() {
        return map.size;
      },
      key: (i: number) => [...map.keys()][i] ?? null,
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
      clear: () => map.clear(),
    } as Storage;
    map.set('other-site', 'keep');
    const store = createStore(storage);
    store.set('schedules', [{ id: 1 }]);
    store.set('theme', 'dark');
    expect(store.get('schedules', [])).toEqual([{ id: 1 }]);
    map.set('dailybalance:broken', '{not json');
    expect(store.get('broken', 'fallback')).toBe('fallback');
    expect(store.clearAll()).toBe(3);
    expect([...map.keys()]).toEqual(['other-site']);
  });

  it('never forwards personal values to analytics', () => {
    expect(
      sanitizeAnalyticsParams({ calculator: 'sleep', bedtime: '23:00', format: 'csv', merchant: 'Bad Value!' }),
    ).toEqual({ calculator: 'sleep', format: 'csv' });
  });
});

describe('schedule in daily use', () => {
  const entry = (id: string, start: string, end: string): ScheduleEntry => ({ id, name: id, category: 'other', start: t(start), end: t(end) });
  const day = [entry('sleep', '23:00', '07:00'), entry('work', '09:00', '17:00'), entry('gym', '18:00', '19:00')];
  const at = (time: string, entries = day) => {
    const status = statusAt(entries, t(time));
    return { current: status.current.map((e) => e.id), next: status.next?.id ?? null, wait: status.minutesUntilNext };
  };

  it('reports what is in progress and what starts next', () => {
    expect(at('10:00')).toEqual({ current: ['work'], next: 'gym', wait: 480 });
    expect(at('08:00')).toEqual({ current: [], next: 'work', wait: 60 });
    expect(at('09:00')).toEqual({ current: ['work'], next: 'gym', wait: 540 });
    expect(at('17:00')).toEqual({ current: [], next: 'gym', wait: 60 });
  });

  it('looks past midnight for overnight and next-day activities', () => {
    expect(at('02:00')).toEqual({ current: ['sleep'], next: 'work', wait: 420 });
    expect(at('20:00')).toEqual({ current: [], next: 'sleep', wait: 180 });
    expect(at('23:30')).toEqual({ current: ['sleep'], next: 'work', wait: 570 });
  });

  it('has no next activity when nothing else is planned', () => {
    expect(at('01:00', [entry('sleep', '23:00', '07:00')])).toEqual({ current: ['sleep'], next: null, wait: null });
    expect(at('12:00', [])).toEqual({ current: [], next: null, wait: null });
    expect(at('12:00', [entry('empty', '13:00', '13:00')])).toEqual({ current: [], next: null, wait: null });
  });

  it('ships templates that are valid days without overlaps', () => {
    for (const template of SCHEDULE_TEMPLATES) {
      for (const e of template.entries) {
        expect(parseTimeOfDay(e.start), `${template.id}: ${e.name} start`).not.toBeNull();
        expect(parseTimeOfDay(e.end), `${template.id}: ${e.name} end`).not.toBeNull();
      }
      const analysis = analyzeSchedule(
        template.entries.map((e, i) => ({ id: `${e.name} #${i}`, name: e.name, category: e.category, start: t(e.start), end: t(e.end) })),
      );
      expect(analysis.overlaps, template.id).toEqual([]);
      expect(analysis.zeroDurationIds, template.id).toEqual([]);
    }
  });
});

describe('calendar export', () => {
  const stamp = new Date(Date.UTC(2026, 11, 3, 8, 0, 0));
  const work = { id: 'w-1', name: 'Work', start: t('09:00'), end: t('17:30'), category: 'Work' };

  it('writes floating local times and carries overnight activities into the next day', () => {
    const ics = toIcs(
      [{ id: 's-1', name: 'Sleep', start: t('23:00'), end: t('07:00') }, { id: 'e-1', name: 'Evening', start: t('22:00'), end: t('00:00') }, { id: 'z-1', name: 'No duration', start: 600, end: 600 }],
      { date: { year: 2026, month: 12, day: 31 }, stamp },
    );
    const lines = ics.split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(2);
    expect(lines.filter((l) => l.startsWith('DTSTART:'))).toEqual(['DTSTART:20261231T230000', 'DTSTART:20261231T220000']);
    expect(lines.filter((l) => l.startsWith('DTEND:'))).toEqual(['DTEND:20270101T070000', 'DTEND:20270101T000000']);
    expect(lines).toContain('DTSTAMP:20261203T080000Z');
    expect(ics).not.toContain('RRULE');
    expect(ics).not.toContain('No duration');
  });

  it('starts a repeating series on a day that matches its rule', () => {
    const thursday = { year: 2026, month: 12, day: 3 };
    const saturday = { year: 2026, month: 12, day: 5 };
    const daily = toIcs([work], { date: saturday, repeat: 'daily', stamp });
    expect(daily).toContain('DTSTART:20261205T090000');
    expect(daily).toContain('RRULE:FREQ=DAILY');

    const weekdays = toIcs([work], { date: saturday, repeat: 'weekdays', stamp });
    expect(weekdays).toContain('DTSTART:20261207T090000');
    expect(weekdays).toContain('DTEND:20261207T173000');
    expect(weekdays).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    expect(toIcs([work], { date: thursday, repeat: 'weekdays', stamp })).toContain('DTSTART:20261203T090000');

    const weekends = toIcs([work], { date: thursday, repeat: 'weekends', stamp });
    expect(weekends).toContain('DTSTART:20261205T090000');
    expect(weekends).toContain('RRULE:FREQ=WEEKLY;BYDAY=SA,SU');
  });

  it('escapes text and folds long lines to 75 bytes', () => {
    const name = `Déjeuner; salade, pâtes \\ café ${'é'.repeat(40)}`;
    const ics = toIcs([{ ...work, name }], { date: { year: 2026, month: 12, day: 3 }, stamp });
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain(`SUMMARY:Déjeuner\\; salade\\, pâtes \\\\ café ${'é'.repeat(40)}\r\n`);
  });
});

describe('share links', () => {
  const schedule: SharedSchedule = {
    name: 'Día típico ☀',
    entries: [
      { name: 'Café & croissant', category: 'meals', start: 450, end: 480 },
      { name: 'Sleep', category: 'sleep', start: 1380, end: 420 },
    ],
  };
  const forge = (payload: unknown) => btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  it('round-trips a schedule through a URL-safe token', () => {
    const token = encodeSharedSchedule(schedule);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeSharedSchedule(token)).toEqual(schedule);
    expect(readShareToken(`#plan=${token}`)).toBe(token);
    expect(readShareToken('#compare')).toBeNull();
    expect(readShareToken('')).toBeNull();
  });

  it('rejects damaged, outdated or malformed links instead of guessing', () => {
    const token = encodeSharedSchedule(schedule);
    expect(decodeSharedSchedule('')).toBeNull();
    expect(decodeSharedSchedule('not a token!')).toBeNull();
    expect(decodeSharedSchedule(token.slice(0, -8))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 2, n: 'x', e: [] }))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 1, n: 'x', e: [['Work', 'not-a-category', 0, 60]] }))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 1, n: 'x', e: [['Work', 'work', 0, 1440]] }))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 1, n: 'x', e: [['Work', 'work', 0.5, 60]] }))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 1, n: 'x', e: [['   ', 'work', 0, 60]] }))).toBeNull();
    expect(decodeSharedSchedule(forge({ v: 1, n: 'x', e: Array.from({ length: 101 }, () => ['A', 'work', 0, 60]) }))).toBeNull();
  });

  it('cleans names taken from a link', () => {
    expect(decodeSharedSchedule(forge({ v: 1, n: '  Plan\u0000 ', e: [['x'.repeat(80), 'work', 0, 60]] }))).toEqual({
      name: 'Plan',
      entries: [{ name: 'x'.repeat(60), category: 'work', start: 0, end: 60 }],
    });
  });
});
