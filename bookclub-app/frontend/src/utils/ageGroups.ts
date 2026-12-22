import { AgeGroup, ClubEvent } from '../types';

export const AGE_GROUPS: { value: AgeGroup; label: string }[] = [
  { value: 'all-ages', label: 'All ages' },
  { value: 'under-5', label: 'Under 5' },
  { value: 'kids', label: 'Kids 5–12' },
  { value: 'teens', label: 'Teens 13–17' },
  { value: 'adults', label: 'Adults 18+' },
  { value: 'seniors', label: 'Seniors 60+' },
];

// Options shown in the browse filter ("All ages" is a tag, not a filter).
export const AGE_FILTERS = AGE_GROUPS.filter((g) => g.value !== 'all-ages');

export const ageGroupLabel = (value: AgeGroup) =>
  AGE_GROUPS.find((g) => g.value === value)?.label || value;

// An activity tagged "All ages" shows up under every age filter.
export const matchesAgeFilter = (evt: Pick<ClubEvent, 'ageGroups'>, filter: AgeGroup | 'any') => {
  if (filter === 'any') return true;
  const groups = evt.ageGroups || [];
  return groups.includes(filter) || groups.includes('all-ages');
};
