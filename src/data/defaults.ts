import type { CategoryId } from './categories';

export interface DefaultAllocation {
  name: string;
  category: CategoryId;
  minutes: number;
}

/** Example weekday used as the starting point of the 24-hour calculator (20 minutes intentionally left unallocated). */
export const DEFAULT_ALLOCATION: DefaultAllocation[] = [
  { name: 'Sleep', category: 'sleep', minutes: 480 },
  { name: 'Paid work', category: 'work', minutes: 480 },
  { name: 'Breaks', category: 'breaks', minutes: 30 },
  { name: 'Commuting', category: 'commute', minutes: 40 },
  { name: 'Household chores', category: 'household', minutes: 45 },
  { name: 'Cooking', category: 'meals', minutes: 40 },
  { name: 'Meals', category: 'meals', minutes: 60 },
  { name: 'Personal hygiene', category: 'personal-care', minutes: 40 },
  { name: 'Exercise', category: 'exercise', minutes: 30 },
  { name: 'Walking', category: 'exercise', minutes: 20 },
  { name: 'Family responsibilities', category: 'family', minutes: 30 },
  { name: 'Childcare', category: 'family', minutes: 0 },
  { name: 'Reading and learning', category: 'learning', minutes: 30 },
  { name: 'Entertainment', category: 'leisure', minutes: 45 },
  { name: 'Relaxation', category: 'leisure', minutes: 30 },
  { name: 'Personal projects', category: 'projects', minutes: 20 },
  { name: 'Other activities', category: 'other', minutes: 0 },
];

export interface DefaultScheduleEntry {
  name: string;
  category: CategoryId;
  start: string;
  end: string;
}

export const DEFAULT_SCHEDULE: DefaultScheduleEntry[] = [
  { name: 'Sleep', category: 'sleep', start: '23:00', end: '07:00' },
  { name: 'Morning routine', category: 'personal-care', start: '07:00', end: '07:45' },
  { name: 'Breakfast', category: 'meals', start: '07:45', end: '08:10' },
  { name: 'Commute', category: 'commute', start: '08:20', end: '08:50' },
  { name: 'Work', category: 'work', start: '09:00', end: '13:00' },
  { name: 'Lunch break', category: 'meals', start: '13:00', end: '13:45' },
  { name: 'Work', category: 'work', start: '13:45', end: '17:30' },
  { name: 'Commute', category: 'commute', start: '17:30', end: '18:00' },
  { name: 'Exercise', category: 'exercise', start: '18:15', end: '19:00' },
  { name: 'Cooking and dinner', category: 'meals', start: '19:15', end: '20:15' },
  { name: 'Tidy up', category: 'household', start: '20:15', end: '20:40' },
  { name: 'Free time', category: 'leisure', start: '20:45', end: '22:30' },
  { name: 'Reading', category: 'learning', start: '22:30', end: '23:00' },
];

export interface DefaultFrequencyActivity {
  name: string;
  minutesPerSession: number;
  sessionsPerWeek: number;
}

export const DEFAULT_CHORES: DefaultFrequencyActivity[] = [
  { name: 'Cleaning', minutesPerSession: 30, sessionsPerWeek: 3 },
  { name: 'Cooking', minutesPerSession: 40, sessionsPerWeek: 7 },
  { name: 'Washing dishes', minutesPerSession: 15, sessionsPerWeek: 7 },
  { name: 'Laundry', minutesPerSession: 30, sessionsPerWeek: 2 },
  { name: 'Grocery shopping', minutesPerSession: 60, sessionsPerWeek: 1 },
  { name: 'Gardening', minutesPerSession: 0, sessionsPerWeek: 0 },
  { name: 'Home maintenance', minutesPerSession: 30, sessionsPerWeek: 1 },
  { name: 'Other household tasks', minutesPerSession: 0, sessionsPerWeek: 0 },
];

export const DEFAULT_EXERCISE: DefaultFrequencyActivity[] = [
  { name: 'Walking', minutesPerSession: 30, sessionsPerWeek: 5 },
  { name: 'Running', minutesPerSession: 0, sessionsPerWeek: 0 },
  { name: 'Strength training', minutesPerSession: 40, sessionsPerWeek: 2 },
  { name: 'Cardio', minutesPerSession: 0, sessionsPerWeek: 0 },
  { name: 'Stretching', minutesPerSession: 10, sessionsPerWeek: 3 },
  { name: 'Recovery and rest activities', minutesPerSession: 0, sessionsPerWeek: 0 },
];

export const DEFAULT_PERSONAL: DefaultFrequencyActivity[] = [
  { name: 'Meals', minutesPerSession: 75, sessionsPerWeek: 7 },
  { name: 'Personal care', minutesPerSession: 40, sessionsPerWeek: 7 },
  { name: 'Family time', minutesPerSession: 60, sessionsPerWeek: 7 },
  { name: 'Learning', minutesPerSession: 30, sessionsPerWeek: 3 },
  { name: 'Reading', minutesPerSession: 20, sessionsPerWeek: 5 },
  { name: 'Entertainment', minutesPerSession: 60, sessionsPerWeek: 7 },
  { name: 'Relaxation', minutesPerSession: 30, sessionsPerWeek: 7 },
  { name: 'Hobbies', minutesPerSession: 90, sessionsPerWeek: 2 },
];
