import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { StudyOverview } from './StudyOverview';

it('ventile le reste à charge et distingue le dépassement du consommé', () => {
  render(
    <StudyOverview
      study={{
        reference: 'AUTO-1',
        title: 'Outillage',
        planned_hours: '100',
        consumed_hours: '120',
        remaining_hours: '40',
        required_skill_ids: ['m'],
        skill_distribution: [{ skill_id: 'm', percentage: '80' }],
      }}
      skills={[{ id: 'm', label: 'Mécanique' }]}
    />,
  );
  expect(screen.getByText('Mécanique · 80 % · 32 h')).toBeInTheDocument();
  expect(screen.getByText('Estimation dépassée de 20 h.')).toBeInTheDocument();
  expect(
    screen.getByText(/ne mesurent pas l’avancement technique/),
  ).toBeInTheDocument();
});

it('signale les données manquantes sans inventer une estimation', () => {
  render(
    <StudyOverview
      study={{ title: 'Étude', planned_hours: null, remaining_hours: null }}
    />,
  );
  expect(screen.getByText(/Sans estimation/)).toBeInTheDocument();
  expect(screen.getByText('Aucune spécialité renseignée.')).toBeInTheDocument();
});

it('présente le titre et les échéances sans exposer de données internes au client', () => {
  render(
    <StudyOverview
      external
      study={{
        reference: 'CLIENT-1',
        title: 'Réparer le moteur',
        description: 'Besoin transmis',
        planned_hours: '100',
        site: 'Site interne',
        responsible: 'Responsable interne',
        requested_end_date: '2027-05-01',
        communicated_end_date: null,
      }}
    />,
  );
  expect(
    screen.getByRole('heading', { name: 'Réparer le moteur', level: 2 }),
  ).toBeInTheDocument();
  expect(screen.getByText('Non communiquée')).toBeInTheDocument();
  expect(screen.getByText('Besoin transmis')).toBeInTheDocument();
  expect(screen.queryByText('Charge de travail')).not.toBeInTheDocument();
  expect(screen.queryByText('Site interne')).not.toBeInTheDocument();
  expect(screen.queryByText('Responsable interne')).not.toBeInTheDocument();
});
