/** Percentage denominators, unknown forecasts and specialty capacity remain independent. */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CentralIndicators } from './CentralIndicators';
import type { Report } from './ReportWorkspace';
vi.mock('./StudyPlanningHistory', () => ({ StudyPlanningHistory: () => null }));
const study = {
  id: 'a',
  reference: 'A',
  title: 'Étude ouverte',
  status: 'Ouvert',
  status_code: 'OUVERTE',
  park_priority: 'P0',
  priority: 'P1',
  park: 'Clio',
  nature: 'ETO',
  site_id: 'site',
  planned_end_date: null,
  requested_end_date: '2027-01-31',
  planned_hours: null,
  remaining_hours: null,
  consumed_hours: '0',
  skill_distribution: [],
  required_skill_ids: [],
} as unknown as Report['studies'][number];
const report = {
  studies: [
    study,
    {
      ...study,
      id: 'b',
      reference: 'B',
      title: 'Étude terminée',
      status: 'Terminée',
      status_code: 'TERMINEE',
    },
  ],
} as Report;
it('affiche les pourcentages du portefeuille et ouvre la liste correspondant au statut', () => {
  render(<CentralIndicators report={report} filters={null} skills={[]} />);
  expect(
    screen.getByRole('button', { name: /Ouvert 1 étude.*50 %/ }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: /Terminée 1 étude.*50 %/ }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /Ouvert 1 étude.*50 %/ }));
  const dialog = screen.getByRole('dialog', { name: 'Ouvert' });
  expect(
    within(dialog).getByRole('button', { name: /A — Étude ouverte/ }),
  ).toBeVisible();
  expect(
    within(dialog).queryByRole('button', { name: /B — Étude terminée/ }),
  ).toBeNull();
});
it('ne transforme pas le portefeuille vide ou une absence de plan en taux de réussite', () => {
  render(
    <CentralIndicators
      report={{ ...report, studies: [] }}
      filters={null}
      skills={[]}
    />,
  );
  expect(
    screen.getByRole('button', { name: /Ouvert 0 étude.*—/ }),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: /— Fin planifiée conforme au besoin/ }),
  ).toBeVisible();
});
it('sépare les surcharges des marges et exclut les études terminées des prévisions manquantes', () => {
  const date = new Date();
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
  const row = {
    site_id: 'site',
    site: 'Site A',
    skill_id: 'm',
    speciality: 'Mécanique',
    month,
    load: '150',
    capacity: '100',
    excess_hours: '50',
    uncertain_studies: 0,
    study_references: ['A'],
  };
  render(
    <CentralIndicators
      report={report}
      plan={{
        ...report,
        capacity_months: [
          row,
          {
            ...row,
            skill_id: 'e',
            speciality: 'Électronique',
            load: '0',
            capacity: '200',
            excess_hours: '0',
          },
        ],
      }}
      filters={null}
      skills={[]}
    />,
  );
  expect(
    screen.getByText('1 cellules site × spécialité × mois en surcharge'),
  ).toBeVisible();
  expect(
    screen.getByRole('button', { name: /1 Sans estimation 1 étude/ }),
  ).toBeVisible();
  fireEvent.click(
    screen.getByText(
      'Détail — Dépassements sans compensation entre sites ou spécialités',
    ),
  );
  fireEvent.click(
    screen.getByText(
      'Détail — Capacité disponible par site, spécialité et mois',
    ),
  );
  expect(
    within(
      screen.getByRole('table', {
        name: 'Dépassements sans compensation entre sites ou spécialités',
      }),
    ).getByText('50'),
  ).toBeVisible();
  expect(
    within(
      screen.getByRole('table', {
        name: 'Capacité disponible par site, spécialité et mois',
      }),
    ).getByText('200'),
  ).toBeVisible();
});
