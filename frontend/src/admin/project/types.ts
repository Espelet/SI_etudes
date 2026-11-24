/** Contracts for weekly time entries and the RP dashboard projection. */
export interface Study {
  id: string;
  reference: string;
  title: string;
  vehicle_park: string;
  nature?: string | null;
  park_priority?: string | null;
  site?: string;
  skill_distribution?: { skill_id: string; percentage: string }[];
  priority: string;
  status: string;
  planned_hours: string | null;
  consumed_hours: string;
  remaining_hours: string | null;
  progress_percent: string | null;
  requested_end_date: string;
  planned_end_date: string | null;
  requires_replanning: boolean;
}
export interface Entry {
  id: string;
  entry_date: string;
  hours: string;
  study_id: string | null;
  category_id: string | null;
  label?: string;
}
export interface Week {
  week: string;
  revision: string;
  daily_hours: string;
  entries: Entry[];
  review_status: 'pending' | 'reviewed' | 'changed';
  review_comment: string;
}
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function shift(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
}
export function monday(day = localDate()): string {
  const date = new Date(`${day}T12:00:00`);
  return shift(day, -((date.getDay() + 6) % 7));
}
export const targetOf = (entry: Entry) =>
  entry.study_id ? `study:${entry.study_id}` : `category:${entry.category_id}`;
export const cellKey = (target: string, day: string) => `${target}/${day}`;
export function cents(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount <= 24
    ? Math.round(amount * 100)
    : null;
}
export const hours = (value: number) =>
  (value / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
export const displayDate = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('fr-FR');
