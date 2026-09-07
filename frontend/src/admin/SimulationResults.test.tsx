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
  it('limite la sélection à trois sites et partage leur échelle', () => {
    render(<SimulationResults result={result} />);
    expect(screen.getAllByText('Échelle commune : 0 à 150 h')).toHaveLength(2);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Lille' }));
    expect(screen.getAllByText('Échelle commune : 0 à 200 h')).toHaveLength(3);
    expect(screen.getByRole('checkbox', { name: 'Brest' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Paris' }));
    expect(screen.getByRole('checkbox', { name: 'Brest' })).toBeEnabled();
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
