import * as palette from '../design-system/charts/palette';
vi.mock('./StudyReviewWorkflow', () => ({ StudyReviewWorkflow: () => null }));
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi, beforeEach, afterEach } from 'vitest';
vi.mock('./StudyPlanningHistory', () => ({ StudyPlanningHistory: () => null }));
import { LoadHeatmap } from './LoadHeatmap';
import type { CapacityMonth } from './CapacityMonths';
import type { Report } from './ReportWorkspace';
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-09-08T12:00:00'));
});
afterEach(() => vi.useRealTimers());

it('affiche uniquement les études du site et du mois sélectionnés', async () => {
  const study = {
    id: 'study',
    reference: 'AUTO-1',
    title: 'Réparation optique',
    site_id: 'a',
    park: 'Clio',
    park_priority: 'P0',
    priority: 'Urgente',
    status: 'En cours',
    responsible: 'RP test',
    remaining_hours: '80',
    requested_end_date: '2026-10-01',
    planned_end_date: '2026-09-30',
  } as Report['studies'][number];
  render(
    <LoadHeatmap
      rows={[{ ...row, study_references: ['AUTO-1', 'AUTO-3', 'AUTO-4'] }]}
      studies={[
        { ...study, priority: 'P1', priority_rank: 20 },
        { ...study, id: 'other', reference: 'AUTO-2' },
        {
          ...study,
          id: 'third',
          reference: 'AUTO-3',
          park_priority: 'P1',
          priority_rank: 0,
        },
        {
          ...study,
          id: 'fourth',
          reference: 'AUTO-4',
          priority: 'P0',
          priority_rank: 30,
        },
      ]}
    />,
  );
  fireEvent.click(
    screen.getByRole('button', { name: /Site A · Mécanique · sept/ }),
  );
  const table = screen.getByRole('table', {
    name: 'Études du mois sélectionné',
  });
  expect(within(table).getByRole('button', { name: /AUTO-1/ })).toBeVisible();
  expect(within(table).queryByText('AUTO-2')).toBeNull();
  expect(within(table).getAllByText('Clio')).toHaveLength(3);
  expect(within(table).getAllByText('80 h restantes')).toHaveLength(3);
  const studyRows = within(table).getAllByRole('row');
  expect(studyRows[1]).toHaveTextContent('AUTO-4');
  expect(studyRows[2]).toHaveTextContent('AUTO-1');
  expect(studyRows[3]).toHaveTextContent('AUTO-3');
  fireEvent.click(within(table).getByRole('button', { name: /AUTO-1/ }));
  const detail = screen.getByRole('dialog', { name: 'Fiche étude' });
  expect(within(detail).getByText('Charge de travail')).toBeVisible();
  fireEvent.click(
    within(detail).getByRole('button', { name: 'Revenir aux études du mois' }),
  );
  expect(
    await screen.findByRole('table', { name: 'Études du mois sélectionné' }),
  ).toBeVisible();
});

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
  expect(screen.getByRole('alert')).toHaveTextContent(
    'disponibilité incertaine',
  );
  expect(screen.queryByText(/Infinity|NaN/)).toBeNull();
});
it('présente un état vide explicite', () => {
  render(<LoadHeatmap rows={[]} />);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Aucune donnée capacitaire',
  );
  expect(screen.queryByRole('table')).toBeNull();
});

it('limite la carte aux dix-huit mois à partir du mois courant', () => {
  render(
    <LoadHeatmap
      rows={[
        { ...row, month: '2026-08-01' },
        { ...row, month: '2026-09-01' },
        { ...row, month: '2028-02-01' },
        { ...row, month: '2028-03-01' },
      ]}
    />,
  );
  expect(
    screen
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-label')?.includes('Site A')),
  ).toHaveLength(2);
  expect(
    screen.getByLabelText('Gradient de charge de 0 à 100 %'),
  ).toBeVisible();
});

it('cadre les mois affichés sans changer les valeurs de charge des cellules', () => {
  render(
    <LoadHeatmap
      monthRange={{ from: '2026-10', to: '2026-10' }}
      rows={[
        row,
        { ...row, month: '2026-10-01', load: '42' },
        { ...row, month: '2026-11-01' },
      ]}
    />,
  );
  expect(
    screen.queryByRole('button', { name: /Site A · Mécanique · sept/ }),
  ).toBeNull();
  expect(
    screen.queryByRole('button', { name: /Site A · Mécanique · nov/ }),
  ).toBeNull();
  expect(
    screen.getByRole('button', { name: /Site A · Mécanique · oct/ }),
  ).toHaveTextContent('42 %');
});

it('change le mois depuis la barre et le clavier sans recalculer la grille inchangée', () => {
  const color = vi.spyOn(palette, 'heatColor');
  render(<LoadHeatmap rows={[row, { ...row, month: '2026-10-01' }]} />);
  const initialCalls = color.mock.calls.length;
  const opener = screen.getByRole('button', {
    name: /Site A · Mécanique · sept/,
  });
  opener.focus();
  fireEvent.click(opener);
  expect(color.mock.calls.length).toBe(initialCalls);
  const bars = document.querySelectorAll('.si-chart-month-hit');
  fireEvent.click(bars[1]);
  expect(
    screen.getByRole('heading', { name: /Études concernées — oct/ }),
  ).toBeVisible();
  const monthButtons = screen.getByRole('group', {
    name: 'Choisir le mois du graphique',
  });
  fireEvent.click(within(monthButtons).getByRole('button', { name: /sept/ }));
  expect(
    screen.getByRole('heading', { name: /Études concernées — sept/ }),
  ).toBeVisible();
  const studies = screen.getByRole('table', {
    name: 'Études du mois sélectionné',
  });
  const totals = screen.getByRole('table', {
    name: 'Valeurs de l’histogramme',
  });
  expect(
    studies.compareDocumentPosition(totals) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le graphique' }));
  expect(color.mock.calls.length).toBe(initialCalls);
  expect(opener).toHaveFocus();
  color.mockRestore();
});

it('ordonne les lignes par site quand ce tri est demandé', () => {
  render(
    <LoadHeatmap
      sortBy="site"
      rows={[
        { ...row, site: 'Site Z', speciality: 'Électronique' },
        { ...row, site_id: 'b', site: 'Site A', speciality: 'Mécanique' },
      ]}
    />,
  );
  const table = screen.getByRole('table', {
    name: 'Carte de chaleur mensuelle',
  });
  expect(within(table).getAllByRole('rowheader')[0]).toHaveTextContent(
    'Site A',
  );
});
