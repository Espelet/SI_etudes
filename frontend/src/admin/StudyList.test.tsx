import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StudyList } from './StudyList';

it('pagine les études et ouvre la bonne fiche sans exposer toutes les descriptions', () => {
  const select = vi.fn();
  const rows = Array.from({ length: 30 }, (_, index) => ({
    id: String(index),
    reference: `REF-${index}`,
    title: 'Réparation',
    park: 'Clio',
    priority: 'P1',
    status: 'En cours',
    planned_end_date: null,
    requested_end_date: '2026-12-01',
    remaining_hours: '25',
    planned_hours: '100',
    consumed_hours: '75',
    replanning: index === 0,
    late: index === 0,
  }));
  render(<StudyList rows={rows} onSelect={select} />);
  const table = screen.getByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(26);
  expect(within(table).getByText('En retard')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'REF-29 — Réparation' }),
  ).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Page suivante' }));
  expect(within(table).getAllByRole('row')).toHaveLength(6);
  fireEvent.click(screen.getByRole('button', { name: 'REF-29 — Réparation' }));
  expect(select).toHaveBeenCalledWith('29');
  expect(
    within(table).getAllByText('Date souhaitée · non planifiée'),
  ).toHaveLength(5);
});
