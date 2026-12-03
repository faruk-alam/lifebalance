export const CATEGORY_IDS = [
  'sleep',
  'work',
  'breaks',
  'commute',
  'household',
  'meals',
  'personal-care',
  'exercise',
  'family',
  'learning',
  'leisure',
  'projects',
  'other',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface Category {
  id: CategoryId;
  label: string;
  /** Chart colour; chosen to remain distinguishable for common colour-vision deficiencies when combined with labels. */
  color: string;
}

export const CATEGORIES: Record<CategoryId, Category> = {
  sleep: { id: 'sleep', label: 'Sleep', color: '#4f46e5' },
  work: { id: 'work', label: 'Work', color: '#0f766e' },
  breaks: { id: 'breaks', label: 'Breaks', color: '#65a30d' },
  commute: { id: 'commute', label: 'Commuting', color: '#a16207' },
  household: { id: 'household', label: 'Household', color: '#c2410c' },
  meals: { id: 'meals', label: 'Meals & cooking', color: '#db2777' },
  'personal-care': { id: 'personal-care', label: 'Personal care', color: '#9333ea' },
  exercise: { id: 'exercise', label: 'Exercise', color: '#16a34a' },
  family: { id: 'family', label: 'Family & care', color: '#e11d48' },
  learning: { id: 'learning', label: 'Learning', color: '#0284c7' },
  leisure: { id: 'leisure', label: 'Leisure & relaxation', color: '#ca8a04' },
  projects: { id: 'projects', label: 'Personal projects', color: '#7c3aed' },
  other: { id: 'other', label: 'Other', color: '#64748b' },
};

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORY_IDS as readonly string[]).includes(value);
}
