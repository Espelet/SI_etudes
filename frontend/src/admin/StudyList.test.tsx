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
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Charge (h)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tri croissant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(
    within(screen.getByRole('table')).getAllByRole('row')[1],
  ).toHaveTextContent('B — Étude');
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Site' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Valeurs Site' }), {
    target: { value: 'lyon' },
  });
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Valeurs Site' }), {
    key: 'Enter',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(screen.queryByRole('button', { name: 'B — Étude' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'A — Étude' }));
  expect(select).toHaveBeenCalledWith('a');
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Site' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Valeurs Site' }), {
    target: { value: 'Paris' },
  });
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Valeurs Site' }), {
    key: 'Enter',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(screen.getByRole('button', { name: 'B — Étude' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Spécialités' }));
  fireEvent.change(
    screen.getByRole('combobox', { name: 'Valeurs Spécialités' }),
    { target: { value: 'Mécanique' } },
  );
  fireEvent.keyDown(
    screen.getByRole('combobox', { name: 'Valeurs Spécialités' }),
    { key: 'Enter' },
  );
  expect(screen.queryByRole('button', { name: 'B — Étude' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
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
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Site' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tri croissant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Charge (h)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tri croissant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  const first = () => within(screen.getByRole('table')).getAllByRole('row')[1];
  expect(first()).toHaveTextContent('C — Test');
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Charge (h)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Tri décroissant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(first()).toHaveTextContent('B — Test');
  expect(screen.getByText('1. Site ↑')).toBeVisible();
  expect(screen.getByText('2. Charge (h) ↓')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Charge (h)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Retirer ce tri' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(screen.queryByText('2. Charge (h) ↓')).toBeNull();
});

it('sépare priorité et statut, supprime les alertes et filtre une année avant pagination', async () => {
  const base = {
    title: 'Étude',
    park: 'Clio',
    priority: 'P0',
    status: 'Ouvert',
    planned_end_date: null,
    planned_hours: null,
    remaining_hours: null,
    consumed_hours: '0',
    replanning: false,
  };
  render(
    <StudyList
      rows={[
        {
          ...base,
          id: 'a',
          reference: '2028-A',
          requested_end_date: '2028-02-29',
        },
        {
          ...base,
          id: 'b',
          reference: '2029-B',
          requested_end_date: '2029-01-01',
        },
      ]}
      onSelect={vi.fn()}
    />,
  );
  expect(
    screen.getByRole('button', { name: 'Filtrer Priorité' }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Filtrer Statut' })).toBeVisible();
  expect(screen.queryByRole('columnheader', { name: /Alertes/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Échéance' }));
  fireEvent.mouseDown(screen.getByLabelText('Condition temporelle'));
  fireEvent.click(await screen.findByRole('option', { name: 'Une année' }));
  fireEvent.change(screen.getByLabelText('Année'), {
    target: { value: '2028' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Appliquer' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(screen.getByRole('button', { name: '2028-A — Étude' })).toBeVisible();
  expect(screen.queryByRole('button', { name: '2029-B — Étude' })).toBeNull();
});
