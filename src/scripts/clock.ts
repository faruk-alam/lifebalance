import { browserStore } from '../utils/storage';
import { formatTimeOfDay } from '../utils/time';

/**
 * Clock format for times shown in results (12-hour or 24-hour).
 * Defaults to the browser's locale so results match what <input type="time"> displays; the user can override it.
 */
export type ClockFormat = '12h' | '24h';

const STORAGE_KEY = 'clock';
const CHANGE_EVENT = 'clockchange';
const store = browserStore();

const isStoredFormat = (value: unknown): value is ClockFormat | null => value === null || value === '12h' || value === '24h';

function detect(): ClockFormat {
  try {
    const { hourCycle, hour12 } = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
    return hourCycle === 'h11' || hourCycle === 'h12' || hour12 === true ? '12h' : '24h';
  } catch {
    return '24h';
  }
}

let current: ClockFormat = store.get<ClockFormat | null>(STORAGE_KEY, null, isStoredFormat) ?? detect();

export function clockFormat(): ClockFormat {
  return current;
}

/** Formats minutes after midnight in the user's clock format. */
export function formatClock(minuteOfDay: number): string {
  return formatTimeOfDay(minuteOfDay, current);
}

export function onClockChange(fn: () => void): void {
  document.addEventListener(CHANGE_EVENT, fn);
}

const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-clock]')];
const sync = () => {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.clock === current));
};

for (const button of buttons) {
  button.addEventListener('click', () => {
    const chosen = button.dataset.clock;
    if ((chosen !== '12h' && chosen !== '24h') || chosen === current) return;
    current = chosen;
    store.set(STORAGE_KEY, current);
    sync();
    document.dispatchEvent(new Event(CHANGE_EVENT));
  });
}
sync();
