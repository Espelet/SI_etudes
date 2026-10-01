/** Shared study form types, defaults and reference-data preparation. */
import { useQuery } from '@tanstack/react-query';
import { useApi } from './api';
import type { Reference } from './types';
export interface Demand {
  site_id: string;
  vehicle_park_id: string;
  priority_id: string;
  park_priority: string;
  required_skill_ids: string[];
  planned_hours: string;
  start_date: string;
  requested_end_date: string;
  planned_end_date: string;
}
export interface StudyOptions {
  sites: Reference[];
  sections: Reference[];
  parks: Reference[];
  skills: Reference[];
  priorities: Reference[];
  statuses: Reference[];
  people: {
    id: string;
    name: string;
    site_id: string | null;
    section_id: string | null;
    specialities: { skill_id: string }[];
  }[];
}
export function blankDemand(): Demand {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    site_id: '',
    vehicle_park_id: '',
    priority_id: '',
    park_priority: '',
    required_skill_ids: [],
    planned_hours: '',
    start_date: today,
    requested_end_date: '',
    planned_end_date: '',
  };
}
export function useStudyOptions(enabled = true) {
  const api = useApi();
  return useQuery({
    queryKey: ['study-options'],
    enabled,
    queryFn: () => api<StudyOptions>('/studies/creation-options'),
  });
}

export const studyNatures = [
  'RAC',
  'ETO',
  'Ingénierie de production',
  'Innovation/MCO-T',
  'Innovation/Hors MCO-T',
  'Expertise technique',
];
