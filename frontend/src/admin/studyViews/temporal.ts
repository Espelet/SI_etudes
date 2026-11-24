/**
 * Interpret portfolio deadline filters consistently for absent dates and period
 * boundaries.
 */
export type DateMode =
  | 'all'
  | 'year'
  | 'month'
  | 'before'
  | 'after'
  | 'between'
  | 'next30'
  | 'past'
  | 'missing';
export type DateBasis = 'effective' | 'planned' | 'requested';
export interface DateFilter {
  mode: DateMode;
  basis: DateBasis;
  from: string;
  to: string;
}
export const emptyDateFilter: DateFilter = {
  mode: 'all',
  basis: 'effective',
  from: '',
  to: '',
};
export const dateModes: Record<DateMode, string> = {
  all: 'Toutes les dates',
  year: 'Une année',
  month: 'Un mois',
  before: 'Avant le',
  after: 'Après le',
  between: 'Entre deux dates',
  next30: 'Dans les 30 prochains jours',
  past: 'Dates dépassées',
  missing: 'Sans date renseignée',
};
export const localISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (s: string, days: number) => {
  const d = new Date(`${s}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localISO(d);
};
export function validDateFilter(f: DateFilter): boolean {
  if (['all', 'next30', 'past', 'missing'].includes(f.mode)) return true;
  if (f.mode === 'year')
    return (
      /^\d{4}$/.test(f.from) && Number(f.from) >= 1900 && Number(f.from) <= 9998
    );
  if (f.mode === 'month') return /^\d{4}-(0[1-9]|1[0-2])$/.test(f.from);
  const valid = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !Number.isNaN(Date.parse(v)) &&
    localISO(new Date(`${v}T12:00:00`)) === v;
  return (
    valid(f.from) && (f.mode !== 'between' || (valid(f.to) && f.from <= f.to))
  );
}
export function dateBounds(
  f: DateFilter,
  today = localISO(new Date()),
): { after?: string; before?: string } {
  if (!validDateFilter(f)) return {};
  switch (f.mode) {
    case 'year':
      return { after: `${f.from}-01-01`, before: `${f.from}-12-31` };
    case 'month': {
      const [y, m] = f.from.split('-').map(Number);
      return { after: `${f.from}-01`, before: localISO(new Date(y, m, 0, 12)) };
    }
    case 'before':
      return { before: shift(f.from, -1) };
    case 'after':
      return { after: shift(f.from, 1) };
    case 'between':
      return { after: f.from, before: f.to };
    case 'next30':
      return { after: today, before: shift(today, 29) };
    case 'past':
      return { before: shift(today, -1) };
    default:
      return {};
  }
}
export const selectedDate = (
  planned: string | null,
  requested: string,
  basis: DateBasis,
) =>
  basis === 'requested'
    ? requested
    : basis === 'planned'
      ? planned
      : (planned ?? requested);
export function matchesDate(
  value: string | null,
  f: DateFilter,
  today?: string,
) {
  if (f.mode === 'all') return true;
  if (f.mode === 'missing') return !value;
  if (!value || !validDateFilter(f)) return false;
  const bounds = dateBounds(f, today);
  return (
    (!bounds.after || value >= bounds.after) &&
    (!bounds.before || value <= bounds.before)
  );
}
export function dateFilterLabel(f: DateFilter) {
  return `${dateModes[f.mode]}${f.from ? ` ${f.from}` : ''}${f.mode === 'between' ? ` et ${f.to}` : ''}`;
}
