import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SimulationDisplacements } from './SimulationDisplacements';
import type { Comparison } from './SiteAssignmentWorkspace';

it('regroupe les reports et ne donne aucune fin certaine aux heures sans créneau', () => {
  const candidate: Comparison['candidates'][number] = {
    site_id: 's',
    site: 'Site',
    added_hours: '20',
    additional_excess: '0',
    missing_capacity: [],
    uncertain_studies: 0,
    before: [],
    after: [],
    displacements: [
      {
        reference: 'ETU-1',
        speciality: 'Mécanique',
        from_month: '2027-01-01',
        to_month: '2027-02-01',
        hours: '7',
      },
      {
        reference: 'ETU-1',
        speciality: 'Mécanique',
        from_month: '2027-02-01',
        to_month: '2027-03-01',
        hours: '3',
      },
      {
        reference: 'ETU-1',
        speciality: 'Optique',
        from_month: '2027-02-01',
        to_month: null,
        hours: '5',
      },
      {
        reference: 'ETU-2',
        speciality: 'Optique',
        from_month: '2027-03-01',
        to_month: '2027-04-01',
        hours: '20',
      },
    ],
  };
  render(
    <SimulationDisplacements
      candidate={candidate}
      month="2027-01-01"
      speciality="Mécanique"
    />,
  );
  expect(screen.getAllByText('ETU-1')).toHaveLength(1);
  expect(screen.queryByText('ETU-2')).toBeNull();
  expect(screen.getByText('15 h')).toBeVisible();
  expect(
    screen.getByText(/Mécanique · 10 h · Fin non renseignée → 2027-03/),
  ).toBeVisible();
  expect(screen.getByText('Indéterminée')).toBeVisible();
  expect(screen.getByText('Heures sans créneau')).toBeVisible();
});
