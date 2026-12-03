import { DEFAULT_SCHEDULE, type DefaultScheduleEntry } from './defaults';

export interface ScheduleTemplate {
  id: string;
  label: string;
  entries: DefaultScheduleEntry[];
}

/** Starting points for the daily schedule planner. Each one is a complete day without overlaps. */
export const SCHEDULE_TEMPLATES: ScheduleTemplate[] = [
  { id: 'office', label: 'Office weekday', entries: DEFAULT_SCHEDULE },
  {
    id: 'remote',
    label: 'Remote work day',
    entries: [
      { name: 'Sleep', category: 'sleep', start: '23:30', end: '07:30' },
      { name: 'Morning routine', category: 'personal-care', start: '07:30', end: '08:00' },
      { name: 'Breakfast', category: 'meals', start: '08:00', end: '08:30' },
      { name: 'Focused work', category: 'work', start: '08:30', end: '12:00' },
      { name: 'Walk', category: 'exercise', start: '12:00', end: '12:30' },
      { name: 'Lunch', category: 'meals', start: '12:30', end: '13:15' },
      { name: 'Work', category: 'work', start: '13:15', end: '17:00' },
      { name: 'Tidy up and laundry', category: 'household', start: '17:00', end: '17:30' },
      { name: 'Exercise', category: 'exercise', start: '17:45', end: '18:30' },
      { name: 'Cooking and dinner', category: 'meals', start: '18:45', end: '20:00' },
      { name: 'Family time', category: 'family', start: '20:00', end: '21:00' },
      { name: 'Free time', category: 'leisure', start: '21:00', end: '22:45' },
      { name: 'Wind down', category: 'personal-care', start: '22:45', end: '23:30' },
    ],
  },
  {
    id: 'student',
    label: 'Student day',
    entries: [
      { name: 'Sleep', category: 'sleep', start: '00:00', end: '08:00' },
      { name: 'Morning routine', category: 'personal-care', start: '08:00', end: '08:30' },
      { name: 'Breakfast', category: 'meals', start: '08:30', end: '08:50' },
      { name: 'Commute', category: 'commute', start: '08:50', end: '09:20' },
      { name: 'Lectures', category: 'learning', start: '09:30', end: '12:30' },
      { name: 'Lunch', category: 'meals', start: '12:30', end: '13:15' },
      { name: 'Study session', category: 'learning', start: '13:30', end: '16:30' },
      { name: 'Commute', category: 'commute', start: '16:30', end: '17:00' },
      { name: 'Sport', category: 'exercise', start: '17:30', end: '18:30' },
      { name: 'Dinner', category: 'meals', start: '19:00', end: '19:45' },
      { name: 'Revision', category: 'learning', start: '20:00', end: '21:30' },
      { name: 'Free time', category: 'leisure', start: '21:30', end: '23:30' },
      { name: 'Wind down', category: 'personal-care', start: '23:30', end: '00:00' },
    ],
  },
  {
    id: 'night-shift',
    label: 'Night shift',
    entries: [
      { name: 'Sleep', category: 'sleep', start: '08:30', end: '16:00' },
      { name: 'Wake up and shower', category: 'personal-care', start: '16:00', end: '16:30' },
      { name: 'Main meal', category: 'meals', start: '16:30', end: '17:15' },
      { name: 'Household chores', category: 'household', start: '17:15', end: '18:00' },
      { name: 'Family time', category: 'family', start: '18:00', end: '19:30' },
      { name: 'Exercise', category: 'exercise', start: '19:30', end: '20:15' },
      { name: 'Meal before work', category: 'meals', start: '20:30', end: '21:00' },
      { name: 'Commute', category: 'commute', start: '21:15', end: '21:45' },
      { name: 'Night shift', category: 'work', start: '22:00', end: '02:00' },
      { name: 'Break', category: 'breaks', start: '02:00', end: '02:30' },
      { name: 'Night shift', category: 'work', start: '02:30', end: '06:00' },
      { name: 'Commute', category: 'commute', start: '06:15', end: '06:45' },
      { name: 'Light meal and wind down', category: 'meals', start: '07:00', end: '07:45' },
    ],
  },
  {
    id: 'parent',
    label: 'Parent at home',
    entries: [
      { name: 'Sleep', category: 'sleep', start: '22:30', end: '06:30' },
      { name: 'Morning routine', category: 'personal-care', start: '06:30', end: '07:00' },
      { name: 'Breakfast with the children', category: 'meals', start: '07:00', end: '07:45' },
      { name: 'School run', category: 'family', start: '08:00', end: '08:40' },
      { name: 'Household chores', category: 'household', start: '09:00', end: '10:30' },
      { name: 'Exercise', category: 'exercise', start: '10:30', end: '11:15' },
      { name: 'Errands and shopping', category: 'household', start: '11:15', end: '12:15' },
      { name: 'Lunch', category: 'meals', start: '12:30', end: '13:15' },
      { name: 'Personal project or learning', category: 'projects', start: '13:15', end: '15:00' },
      { name: 'School pick-up', category: 'family', start: '15:15', end: '15:50' },
      { name: 'Homework and play', category: 'family', start: '16:00', end: '18:00' },
      { name: 'Cooking and dinner', category: 'meals', start: '18:00', end: '19:15' },
      { name: 'Bath and bedtime routine', category: 'family', start: '19:15', end: '20:30' },
      { name: 'Tidy up', category: 'household', start: '20:30', end: '21:00' },
      { name: 'Free time', category: 'leisure', start: '21:00', end: '22:30' },
    ],
  },
  {
    id: 'day-off',
    label: 'Day off',
    entries: [
      { name: 'Sleep', category: 'sleep', start: '00:00', end: '08:30' },
      { name: 'Slow breakfast', category: 'meals', start: '09:00', end: '09:45' },
      { name: 'Cleaning and laundry', category: 'household', start: '10:00', end: '11:30' },
      { name: 'Grocery shopping', category: 'household', start: '11:30', end: '12:30' },
      { name: 'Lunch', category: 'meals', start: '13:00', end: '14:00' },
      { name: 'Outdoor activity', category: 'exercise', start: '14:30', end: '16:30' },
      { name: 'Hobby or personal project', category: 'projects', start: '17:00', end: '18:30' },
      { name: 'Cooking and dinner', category: 'meals', start: '19:00', end: '20:30' },
      { name: 'Family and friends', category: 'family', start: '20:30', end: '22:30' },
      { name: 'Relaxation', category: 'leisure', start: '22:30', end: '23:45' },
    ],
  },
];
