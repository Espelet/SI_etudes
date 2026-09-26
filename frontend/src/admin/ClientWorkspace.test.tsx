import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { ClientWorkspace, type ClientStudy } from './ClientWorkspace';
const api = vi.fn();
vi.mock('./api', () => ({ useApi: () => api }));
const study: ClientStudy = {
  id: 'study-client',
  reference: '2026-09-0042',
  title: 'Réparation moteur',
  description: 'Besoin de réparation',
  vehicle_park_id: 'park',
  vehicle_park: 'Parc automobile',
  priority_id: 'priority',
  priority: 'P1',
  budget_code: 'BUDGET',
  beneficiary: 'Atelier',
  technical_contact: 'Camille',
  requested_end_date: '2027-01-01',
  communicated_end_date: null,
  nature: null,
  status: 'Ouvert',
  status_code: 'OUVERTE',
  created_at: '2026-09-25T10:00:00Z',
  messages: [],
};
beforeEach(() => {
  api.mockReset();
  api.mockImplementation(async (path: string, init?: RequestInit) => {
    if (path === '/users/me')
      return { role_code: 'CLIENT', permissions: ['client.portal'] };
    if (path === '/client/options')
      return {
        organization: 'Organisme Alpha',
        parks: [{ id: 'park', label: 'Parc automobile' }],
        priorities: [{ id: 'priority', label: 'Normale', code: 'P1' }],
      };
    if (init?.method === 'POST') return study;
    if (path === '/client/studies/study-client') return study;
    return { items: [study], total: 1 };
  });
});
function mount() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <ClientWorkspace />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it('ouvre une fiche externe sans données de charge et distingue une échéance absente', async () => {
  mount();
  await screen.findByRole('table', { name: 'Portefeuille d’études' });
  fireEvent.click(await screen.findByRole('button', { name: /2026-09-0042/ }));
  await screen.findByText('Aucun commentaire communiqué.');
  expect(screen.getByText('Non communiquée')).toBeInTheDocument();
  expect(screen.queryByText('Charge de travail')).not.toBeInTheDocument();
  expect(
    screen.queryByText('Spécialités et ventilation du reste à charge'),
  ).not.toBeInTheDocument();
  expect(api.mock.calls.some(([path]) => path.startsWith('/studies'))).toBe(
    false,
  );
});
it('dépose le besoin et le parc sans site ni champs réservés aux pilotes', async () => {
  mount();
  await screen.findByRole('table', { name: 'Portefeuille d’études' });
  fireEvent.click(screen.getByRole('button', { name: 'Créer une étude' }));
  await screen.findByLabelText(/Intitulé/);
  for (const [label, value] of [
    ['Intitulé', 'Réparation moteur'],
    ['Description', 'Besoin'],
    ['Bénéficiaire', 'Atelier'],
    ['Contact technique', 'Camille'],
    ['Code budgétaire', 'BUDGET'],
    ['Date de fin souhaitée', '2027-01-01'],
  ]) {
    fireEvent.change(screen.getByLabelText(new RegExp(label)), {
      target: { value },
    });
  }
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: /Nature de l’étude/ }),
  );
  fireEvent.click(await screen.findByRole('option', { name: 'ETO' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Parc/ }));
  fireEvent.click(
    await screen.findByRole('option', { name: 'Parc automobile' }),
  );
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: /Priorité de l’étude/ }),
  );
  fireEvent.click(await screen.findByRole('option', { name: 'Normale' }));
  fireEvent.click(screen.getByRole('button', { name: 'Créer l’étude' }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(
      '/client/studies',
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  const call = api.mock.calls.find(([, init]) => init?.method === 'POST');
  expect(JSON.parse(call?.[1].body)).toEqual({
    nature: 'ETO',
    title: 'Réparation moteur',
    description: 'Besoin',
    vehicle_park_id: 'park',
    priority_id: 'priority',
    budget_code: 'BUDGET',
    beneficiary: 'Atelier',
    technical_contact: 'Camille',
    requested_end_date: '2027-01-01',
  });
  expect(api.mock.calls.some(([path]) => path.startsWith('/studies'))).toBe(
    false,
  );
});

it('charge toutes les pages avant de proposer le tableau commun avec tris cumulables', async () => {
  api.mockImplementation(async (path: string) =>
    path.includes('offset=0')
      ? { items: [study], total: 2 }
      : {
          items: [
            {
              ...study,
              id: 'second',
              reference: '2026-09-0043',
              title: 'Autre véhicule',
            },
          ],
          total: 2,
        },
  );
  mount();
  await screen.findByRole('button', { name: /Autre véhicule/ });
  expect(api.mock.calls.some(([path]) => path.includes('offset=1'))).toBe(true);
  expect(screen.getByLabelText('Filtrer Étude')).toBeInTheDocument();
  for (const label of ['Étude', 'Priorité']) {
    fireEvent.click(screen.getByRole('button', { name: `Filtrer ${label}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Tri croissant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  }
  expect(screen.getByText('1. Étude ↑')).toBeInTheDocument();
  expect(screen.getByText('2. Priorité ↑')).toBeInTheDocument();
  expect(screen.queryByLabelText('Filtrer Charge (h)')).not.toBeInTheDocument();
});
