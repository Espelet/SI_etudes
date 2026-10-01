import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SimulationResults } from './SimulationResults';
import type { Comparison } from './SiteAssignmentWorkspace';

const result: Comparison = {
  start_date: '2027-01-01',
  end_date: '2027-02-28',
  park: 'Parc',
  park_priority: 'P1',
  study_priority: 'P1',
  client_deadline_exceeded: false,
  candidates: ['Paris', 'Lyon', 'Lille', 'Brest'].map((site, index) => ({
    site_id: site,
    site,
    added_hours: '20',
    additional_excess: '10',
    missing_capacity: [],
    uncertain_studies: 0,
    before: [],
    after: [
      {
        site_id: site,
        site,
        skill_id: 'm',
        speciality: 'Mécanique',
        month: '2027-02-01',
        load: String(100 + index * 50),
        capacity: '90',
        excess_hours: '10',
        uncertain_studies: 0,
        study_references: [],
      },
    ],
  })),
};

describe('Comparaison visuelle des simulations', () => {
  it('limite la sélection à trois sites et partage leur échelle', async () => {
    render(<SimulationResults result={result} />);
    fireEvent.click(
      screen.getByRole('tab', { name: 'Trajectoires mensuelles' }),
    );
    expect(
      screen.getByRole('tabpanel', { name: 'Trajectoires mensuelles' }),
    ).toBeVisible();
    expect(
      screen.getByRole('tab', { name: 'Trajectoires mensuelles' }),
    ).toHaveAttribute('aria-controls', screen.getByRole('tabpanel').id);
    expect(screen.getAllByText('Échelle commune : 0 à 150 h')).toHaveLength(2);
    fireEvent.click(
      await screen.findByRole('tab', { name: 'Choisir les sites' }),
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Comparer Lille' }));
    fireEvent.click(
      screen.getByRole('tab', { name: 'Trajectoires mensuelles' }),
    );
    expect(screen.getAllByText('Échelle commune : 0 à 200 h')).toHaveLength(3);
    fireEvent.click(
      screen.getByRole('button', { name: /Voir les études — Paris/ }),
    );
    expect(
      within(screen.getByRole('dialog')).getByText('Études concurrentes'),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Revenir à la comparaison' }),
    );
    fireEvent.click(
      await screen.findByRole('tab', { name: 'Choisir les sites' }),
    );
    expect(
      screen.getByRole('checkbox', { name: 'Comparer Brest' }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Comparer Paris' }));
    expect(
      screen.getByRole('checkbox', { name: 'Comparer Brest' }),
    ).toBeEnabled();
  });
  it('ouvre le mois et la spécialité de l’alerte', () => {
    render(<SimulationResults result={result} />);
    fireEvent.click(screen.getByText('Alertes mensuelles — Paris'));
    fireEvent.click(
      screen.getAllByText('2027-02 · Mécanique · dépassement 10 h')[0],
    );
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText('Paris · 2027-02 · Mécanique'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/Capacité : 90 h/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Non renseignée/)).toBeInTheDocument();
  });
});

it('masque les mois sans changement dans le détail avant après', () => {
  const candidate = result.candidates[0];
  const unchanged = { ...candidate.after[0], month: '2027-01-01', load: '80' };
  const data = {
    ...result,
    candidates: [
      {
        ...candidate,
        before: [unchanged],
        after: [unchanged, ...candidate.after],
      },
    ],
  };
  render(<SimulationResults result={data} />);
  fireEvent.click(screen.getByText('Détail mensuel avant / après — Paris'));
  const table = screen.getByRole('table', { name: 'Impact mensuel Paris' });
  expect(within(table).queryByText('2027-01')).toBeNull();
  expect(within(table).getByText('2027-02')).toBeVisible();
});
