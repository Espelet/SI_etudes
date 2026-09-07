import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { LoadHeatmap } from './LoadHeatmap';
import type { CapacityMonth } from './CapacityMonths';

const row: CapacityMonth = {
  site_id: 'a',
  site: 'Site A',
  skill_id: 'm',
  speciality: 'Mécanique',
  month: '2026-09-01',
  load: '150',
  capacity: '100',
  excess_hours: '50',
  uncertain_studies: 0,
  study_references: ['CONFIDENTIEL'],
};
it('ouvre la série chronologique du seul site et de la seule spécialité choisis', () => {
  render(
    <LoadHeatmap
      rows={[
        { ...row, month: '2026-11-01', load: '20', excess_hours: '0' },
        { ...row, site_id: 'b', site: 'Site B', month: '2026-10-01' },
        row,
      ]}
    />,
  );
  expect(screen.queryByText('CONFIDENTIEL')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: /Site A · Mécanique · sept/ }),
  );
  expect(screen.getByRole('img', { name: /Site A, Mécanique/ })).toBeVisible();
  const table = screen.getByRole('table', { name: 'Valeurs de l’histogramme' });
  const rows = within(table).getAllByRole('row');
  expect(rows[1]).toHaveTextContent('sept. 2026');
  expect(rows[1]).toHaveTextContent('150');
  expect(rows[2]).toHaveTextContent('Donnée absente');
  expect(rows[3]).toHaveTextContent('nov. 2026');
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le graphique' }));
});
it('distingue capacité nulle, absence et charge incertaine sans taux infini', () => {
  render(
    <LoadHeatmap
      rows={[
        { ...row, capacity: '0', excess_hours: '150', uncertain_studies: 1 },
        {
          ...row,
          site_id: 'b',
          site: 'Site B',
          load: '0',
          capacity: '0',
          excess_hours: '0',
        },
      ]}
    />,
  );
  expect(screen.getByText('Sans capacité')).toBeVisible();
  expect(screen.getByText('Sans charge ni capacité')).toBeVisible();
  const button = screen.getByRole('button', { name: /Site A.*à confirmer/ });
  button.focus();
  expect(button).toHaveFocus();
  fireEvent.click(button);
  expect(screen.getByRole('alert')).toHaveTextContent('disponibilité certaine');
  expect(screen.queryByText(/Infinity|NaN/)).toBeNull();
});
it('présente un état vide explicite', () => {
  render(<LoadHeatmap rows={[]} />);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Aucune donnée capacitaire',
  );
  expect(screen.queryByRole('table')).toBeNull();
});
