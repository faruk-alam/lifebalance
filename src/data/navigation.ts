export interface NavLink {
  href: string;
  label: string;
}

export interface CalculatorInfo extends NavLink {
  summary: string;
  icon: string;
  group: 'planning' | 'sleep' | 'work' | 'home' | 'fitness' | 'personal';
}

export const CALCULATORS: CalculatorInfo[] = [
  {
    href: '/24-hour-calculator/',
    label: '24-Hour Time Allocation Calculator',
    summary: 'Split your 24 hours between sleep, work, chores, exercise and free time, and see what is left.',
    icon: '🕒',
    group: 'planning',
  },
  {
    href: '/daily-schedule-planner/',
    label: 'Daily Schedule Planner',
    summary: 'Build a chronological timetable, spot overlaps and gaps, and save reusable schedules.',
    icon: '🗓️',
    group: 'planning',
  },
  {
    href: '/sleep-calculator/',
    label: 'Sleep Calculator',
    summary: 'Plan bedtimes and wake times, measure sleep duration and compare weekdays with weekends.',
    icon: '🌙',
    group: 'sleep',
  },
  {
    href: '/bedtime-calculator/',
    label: 'Bedtime Calculator',
    summary: 'Find when to go to bed for your target sleep before a fixed wake-up time.',
    icon: '🛏️',
    group: 'sleep',
  },
  {
    href: '/wake-up-calculator/',
    label: 'Wake-Up Time Calculator',
    summary: 'Find the wake-up time that gives you your target sleep after a chosen bedtime.',
    icon: '⏰',
    group: 'sleep',
  },
  {
    href: '/sleep-duration-calculator/',
    label: 'Sleep Duration Calculator',
    summary: 'Separate time in bed from estimated sleep, including time to fall asleep.',
    icon: '⏱️',
    group: 'sleep',
  },
  {
    href: '/working-hours-calculator/',
    label: 'Working Hours Calculator',
    summary: 'Calculate daily working hours, unpaid breaks, overtime and commute time.',
    icon: '💼',
    group: 'work',
  },
  {
    href: '/weekly-working-hours-calculator/',
    label: 'Weekly Working Hours Calculator',
    summary: 'Total a full week of office, remote and days off, with commuting and overtime.',
    icon: '📊',
    group: 'work',
  },
  {
    href: '/household-chores-calculator/',
    label: 'Household Chores Calculator',
    summary: 'Add up cleaning, cooking, laundry and other chores per day and per week.',
    icon: '🧺',
    group: 'home',
  },
  {
    href: '/exercise-time-calculator/',
    label: 'Exercise Time Calculator',
    summary: 'Total walking, running, strength, cardio and stretching time per day and week.',
    icon: '🏃',
    group: 'fitness',
  },
  {
    href: '/weekly-exercise-calculator/',
    label: 'Weekly Exercise Planner',
    summary: 'Plan exercise day by day and compare your week with a weekly activity target.',
    icon: '📅',
    group: 'fitness',
  },
  {
    href: '/personal-time-calculator/',
    label: 'Personal Time Calculator',
    summary: 'See how much time goes to meals, family, learning, hobbies and relaxation.',
    icon: '🌿',
    group: 'personal',
  },
];

export const PRIMARY_NAV: NavLink[] = [
  { href: '/24-hour-calculator/', label: '24-Hour Calculator' },
  { href: '/daily-schedule-planner/', label: 'Schedule Planner' },
  { href: '/sleep-calculator/', label: 'Sleep' },
  { href: '/working-hours-calculator/', label: 'Work' },
  { href: '/calculators/', label: 'All tools' },
  { href: '/guides/', label: 'Guides' },
];

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: 'Planners',
    links: [
      { href: '/24-hour-calculator/', label: '24-hour calculator' },
      { href: '/daily-schedule-planner/', label: 'Daily schedule planner' },
      { href: '/personal-time-calculator/', label: 'Personal time' },
      { href: '/calculators/', label: 'All calculators' },
    ],
  },
  {
    title: 'Sleep & health',
    links: [
      { href: '/sleep-calculator/', label: 'Sleep calculator' },
      { href: '/bedtime-calculator/', label: 'Bedtime calculator' },
      { href: '/exercise-time-calculator/', label: 'Exercise time' },
      { href: '/weekly-exercise-calculator/', label: 'Weekly exercise' },
    ],
  },
  {
    title: 'Work & home',
    links: [
      { href: '/working-hours-calculator/', label: 'Working hours' },
      { href: '/weekly-working-hours-calculator/', label: 'Weekly working hours' },
      { href: '/household-chores-calculator/', label: 'Household chores' },
      { href: '/guides/', label: 'Guides' },
    ],
  },
  {
    title: 'DailyBalance',
    links: [
      { href: '/about/', label: 'About' },
      { href: '/contact/', label: 'Contact' },
      { href: '/privacy-policy/', label: 'Privacy policy' },
      { href: '/cookie-policy/', label: 'Cookie policy' },
      { href: '/terms-and-conditions/', label: 'Terms' },
      { href: '/affiliate-disclosure/', label: 'Affiliate disclosure' },
      { href: '/install/', label: 'Install the app' },
    ],
  },
];

export function calculatorsByHref(hrefs: string[]): CalculatorInfo[] {
  return hrefs
    .map((href) => CALCULATORS.find((c) => c.href === href))
    .filter((c): c is CalculatorInfo => Boolean(c));
}
