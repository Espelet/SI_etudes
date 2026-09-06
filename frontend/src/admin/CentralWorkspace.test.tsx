import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LocalWorkspace } from './LocalWorkspace';
vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test' } }),
}));
it('affiche les regroupements multisites sans navigation documentaire', async () => {
  const group = {
    id: 's',
    label: 'Site test',
    studies: 2,
    late: 1,
    replanning: 1,
    consumed: '10',
    remaining: '20',
    load: '20',
    capacity: '15',
    overload: '5',
  };
  const fetchMock = vi.fn((url: string) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          url.includes('/filter-options')
            ? {
                sites: [],
                sections: [],
                parks: [],
                skills: [],
                priorities: [],
                statuses: [],
                people: [],
              }
            : {
                start_date: '2026-09-07',
                end_date: '2026-09-11',
                studies: [],
                people: [],
                timeline: [],
                indicators: { études: 2 },
                parks: [],
                consumed: '10',
                remaining: '20',
                consumed_in_period: '10',
                sites: [group],
                specialities: [{ ...group, id: 'm', label: 'Mécanique' }],
                site_specialities: [
                  {
                    ...group,
                    site_id: 's',
                    site: 'Site test',
                    label: 'Électronique',
                    uncertain_studies: 0,
                  },
                ],
                site_parks: [
                  {
                    ...group,
                    site_id: 's',
                    site: 'Site test',
                    label: 'Parc test',
                    uncertain_studies: 0,
                  },
                ],
                site_natures: [
                  {
                    ...group,
                    site_id: 's',
                    site: 'Site test',
                    label: 'ETO',
                    uncertain_studies: 0,
                  },
                ],
                capacity_months: [
                  {
                    site_id: 's',
                    site: 'Site test',
                    skill_id: 'm',
                    speciality: 'Spécialité test',
                    month: '2026-09-01',
                    load: '20',
                    capacity: '20',
                    excess_hours: '5',
                    overloaded_months: 2,
                    uncertain_studies: 0,
                    study_references: ['ETU-DISCUSSION'],
                  },
                ],
                capacity: '15',
                overloaded_people: 1,
                overloaded_months: 2,
              },
        ),
      ),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/administration/planification']}>
        <LocalWorkspace central teamAccess />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Charge par site')).toBeVisible();
  expect(screen.getByText('Mécanique')).toBeVisible();
  expect(screen.getByText('Surcharge')).toBeVisible();
  expect(screen.getByText('Dépassement capacitaire')).toBeVisible();
  expect(screen.getByText('ETU-DISCUSSION')).toBeVisible();
  expect(
    screen.getByRole('link', { name: 'Simulation par site' }),
  ).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Scénarios centraux' })).toBeNull();
  expect(screen.getByText('Électronique')).toBeVisible();
  expect(screen.getByText('Charge par site et nature d’étude')).toBeVisible();
  expect(screen.getByText('ETO')).toBeVisible();
  expect(screen.getByText(/Mois en surcharge : 2/)).toBeVisible();
  for (const name of [
    'Documents',
    'Contrôle hebdomadaire',
    'Équipe et capacités',
    'Aide à l’affectation',
  ])
    expect(screen.queryByRole('link', { name })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Utilisateurs' })).toBeNull();
  expect(
    fetchMock.mock.calls.some(([url]) =>
      url.includes('/planning/central/load-plan'),
    ),
  ).toBe(true);
  fireEvent.change(screen.getByLabelText('Client'), {
    target: { value: 'Client test' },
  });
  await screen.findByText('Charge par spécialité');
});

it.each(['controle-pointages', 'equipe', 'affectation'])(
  'refuse l’accès direct central à %s',
  (path) => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[`/administration/${path}`]}>
          <LocalWorkspace central teamAccess />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Accès non autorisé');
    expect(fetchMock).not.toHaveBeenCalled();
  },
);
