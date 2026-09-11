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
    status: index === 0 ? 'À replanifier' : 'En cours',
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
  expect(within(table).getByText('À replanifier')).toBeVisible();
  expect(within(table).queryByText('En retard')).toBeNull();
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

it('filtre avant pagination, trie les heures numériquement et affiche la ventilation', () => {
  const base = {
    title: 'Étude',
    park: 'Clio',
    priority: 'P1',
    status: 'En cours',
    planned_end_date: null,
    requested_end_date: '2027-01-01',
    planned_hours: '100',
    consumed_hours: '0',
    replanning: false,
  };
  const select = vi.fn();
  render(
    <StudyList
      onSelect={select}
      skills={[{ id: 'm', label: 'Mécanique' }]}
      rows={[
        {
          ...base,
          id: 'a',
          reference: 'A',
          site: 'Lyon',
          remaining_hours: '100',
          skill_distribution: [{ skill_id: 'm', percentage: '80' }],
        },
        {
          ...base,
          id: 'b',
          reference: 'B',
          site: 'Paris',
          remaining_hours: '20',
        },
      ]}
    />,
  );
  expect(screen.getByText('Mécanique')).toBeVisible();
  expect(screen.queryByText('Responsable / site / section')).toBeNull();
  fireEvent.click(screen.getByText('Charge (h)'));
  expect(
    within(screen.getByRole('table')).getAllByRole('row')[1],
  ).toHaveTextContent('B — Étude');
  fireEvent.change(screen.getByRole('combobox', { name: 'Filtrer Site' }), {
    target: { value: 'lyon' },
  });
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Filtrer Site' }), {
    key: 'Enter',
  });
  expect(screen.queryByRole('button', { name: 'B — Étude' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'A — Étude' }));
  expect(select).toHaveBeenCalledWith('a');
  fireEvent.change(screen.getByRole('combobox', { name: 'Filtrer Site' }), {
    target: { value: 'Paris' },
  });
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Filtrer Site' }), {
    key: 'Enter',
  });
  expect(screen.getByRole('button', { name: 'B — Étude' })).toBeVisible();
  fireEvent.change(
    screen.getByRole('combobox', { name: 'Filtrer Spécialités' }),
    { target: { value: 'Mécanique' } },
  );
  fireEvent.keyDown(
    screen.getByRole('combobox', { name: 'Filtrer Spécialités' }),
    { key: 'Enter' },
  );
  expect(screen.queryByRole('button', { name: 'B — Étude' })).toBeNull();
  expect(screen.getByRole('button', { name: 'A — Étude' })).toBeVisible();
});

it('cumule les tris dans l’ordre des colonnes choisies', () => {
  const base = {
    title: 'Test',
    park: 'Parc',
    priority: 'P1',
    status: 'En cours',
    planned_end_date: null,
    requested_end_date: '2027-01-01',
    planned_hours: '100',
    consumed_hours: '0',
    replanning: false,
  };
  render(
    <StudyList
      onSelect={vi.fn()}
      rows={[
        {
          ...base,
          id: 'a',
          reference: 'A',
          site: 'Paris',
          remaining_hours: '10',
        },
        {
          ...base,
          id: 'b',
          reference: 'B',
          site: 'Lyon',
          remaining_hours: '50',
        },
        {
          ...base,
          id: 'c',
          reference: 'C',
          site: 'Lyon',
          remaining_hours: '20',
        },
      ]}
    />,
  );
  fireEvent.click(screen.getByText('Site'));
  fireEvent.click(screen.getByText('Charge (h)'));
  const first = () => within(screen.getByRole('table')).getAllByRole('row')[1];
  expect(first()).toHaveTextContent('C — Test');
  fireEvent.click(screen.getByText('Charge (h)'));
  expect(first()).toHaveTextContent('B — Test');
  expect(screen.getByText('1. Site ↑')).toBeVisible();
  expect(screen.getByText('2. Charge (h) ↓')).toBeVisible();
  fireEvent.click(screen.getByText('Charge (h)'));
  expect(screen.queryByText('2. Charge (h) ↓')).toBeNull();
});
