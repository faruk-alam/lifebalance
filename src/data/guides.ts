export const GUIDE_CATEGORIES = {
  planning: 'Daily planning',
  sleep: 'Sleep & routines',
  productivity: 'Work & productivity',
  household: 'Household',
  fitness: 'Exercise & fitness',
} as const;

export type GuideCategory = keyof typeof GUIDE_CATEGORIES;
