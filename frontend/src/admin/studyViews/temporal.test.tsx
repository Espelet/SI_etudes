import { expect, it } from 'vitest';
import {
  dateBounds,
  emptyDateFilter,
  matchesDate,
  selectedDate,
  validDateFilter,
} from './temporal';
it('gère les fins de mois bissextiles, les années et les bornes exclusives', () => {
  expect(
    dateBounds({ ...emptyDateFilter, mode: 'month', from: '2028-02' }),
  ).toEqual({ after: '2028-02-01', before: '2028-02-29' });
  expect(
    matchesDate('2028-12-31', {
      ...emptyDateFilter,
      mode: 'year',
      from: '2028',
    }),
  ).toBe(true);
  expect(
    matchesDate('2029-01-01', {
      ...emptyDateFilter,
      mode: 'year',
      from: '2028',
    }),
  ).toBe(false);
  const before = {
    ...emptyDateFilter,
    mode: 'before' as const,
    from: '2028-03-01',
  };
  expect(matchesDate('2028-03-01', before)).toBe(false);
  expect(matchesDate('2028-02-29', before)).toBe(true);
  expect(matchesDate('2028-03-01', { ...before, mode: 'after' })).toBe(false);
});
it('distingue absence de planification, date souhaitée et fenêtre glissante', () => {
  expect(selectedDate(null, '2028-01-01', 'planned')).toBeNull();
  expect(selectedDate(null, '2028-01-01', 'effective')).toBe('2028-01-01');
  expect(matchesDate(null, { ...emptyDateFilter, mode: 'missing' })).toBe(true);
  expect(
    matchesDate(null, { ...emptyDateFilter, mode: 'year', from: '2028' }),
  ).toBe(false);
  expect(
    dateBounds({ ...emptyDateFilter, mode: 'next30' }, '2028-02-01'),
  ).toEqual({ after: '2028-02-01', before: '2028-03-01' });
  expect(
    validDateFilter({
      ...emptyDateFilter,
      mode: 'between',
      from: '2028-03-01',
      to: '2028-02-01',
    }),
  ).toBe(false);
  expect(
    matchesDate('2028-03-01', {
      ...emptyDateFilter,
      mode: 'between',
      from: '2028-03-01',
      to: '2028-03-01',
    }),
  ).toBe(true);
});
