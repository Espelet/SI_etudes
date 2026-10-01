import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SimulationComparison } from './SimulationComparison';
import type { Comparison } from './SiteAssignmentWorkspace';
const month = {
  site_id: 'a',
  site: 'Site A',
  skill_id: 'm',
  speciality: 'Mécanique',
  month: '2026-10-01',
  load: '120',
  capacity: '90',
  excess_hours: '30',
  uncertain_studies: 0,
  study_references: [],
};
const result: Comparison = {
  start_date: '2026-10-01',
  end_date: '2026-10-31',
  park: 'Parc',
  park_priority: 'P0',
  study_priority: 'P1',
  client_deadline_exceeded: false,
  candidates: [
    {
      site_id: 'a',
      site: 'Site A',
      added_hours: '15',
      additional_excess: '0',
      missing_capacity: [],
      uncertain_studies: 0,
      before: [month],
      after: [
        {
          ...month,
          load: '100',
          added_hours: '15',
          received_hours: '0',
          displaced_hours: '35',
          excess_hours: '10',
        },
      ],
    },
  ],
};
it('présente les mêmes totaux avant/après dans les barres et le tableau, sans confondre ajout et charge totale', () => {
  render(
    <SimulationComparison
      result={result}
      selected={['a']}
      onMonth={() => {}}
      updatedAt={Date.UTC(2026, 8, 27)}
    />,
  );
  expect(screen.getByRole('img')).toHaveAccessibleName(
    '2026-10 : avant 120, après 100, capacité 90 heures',
  );
  const table = screen.getByRole('table', {
    name: 'Valeurs mensuelles — Site A',
  });
  const cells = within(table).getAllByRole('cell');
  expect(cells.map((c) => c.textContent)).toEqual([
    '120',
    '100',
    '90',
    '15',
    '0',
    '35',
    '10',
    'Dépassement capacitaire',
  ]);
  fireEvent.click(
    screen.getByRole('link', { name: 'Consulter les valeurs du graphique' }),
  );
  expect(
    screen.getByRole('region', { name: 'Valeurs mensuelles — Site A' }),
  ).toHaveFocus();
});
it('ne transforme pas un état avant inconnu en zéro et garde le diagnostic incertain', () => {
  const candidate = result.candidates[0];
  render(
    <SimulationComparison
      result={{
        ...result,
        candidates: [
          {
            ...candidate,
            before: [],
            after: [
              { ...candidate.after[0], capacity: '0', uncertain_studies: 1 },
            ],
          },
        ],
      }}
      selected={['a']}
      onMonth={() => {}}
    />,
  );
  expect(screen.getByRole('img')).toHaveAccessibleName(
    /avant inconnu, après 100, capacité 0/,
  );
  expect(
    within(screen.getByRole('table')).getAllByRole('cell')[0],
  ).toHaveTextContent('—');
  expect(screen.getByText('Sans capacité · À confirmer')).toBeVisible();
});
