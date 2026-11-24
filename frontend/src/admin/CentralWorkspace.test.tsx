import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LocalWorkspace } from './LocalWorkspace';
import { ReportWorkspace } from './ReportWorkspace';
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
  expect(
    await screen.findByRole('table', { name: 'Carte de chaleur mensuelle' }),
  ).toBeVisible();
  expect(
    screen.getByRole('table', { name: 'Carte de chaleur mensuelle' }),
  ).toBeVisible();
  expect(screen.queryByText('ETU-DISCUSSION')).toBeNull();
  expect(screen.queryByText('Études concernées')).toBeNull();
  expect(
    screen.getByRole('link', { name: 'Simulation par site' }),
  ).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Scénarios centraux' })).toBeNull();
  expect(
    screen.queryByRole('table', { name: 'Sites et spécialités' }),
  ).toBeNull();
  fireEvent.click(screen.getByText('Répartition par parc et nature d’étude'));
  expect(screen.getByText('Charge par site et nature d’étude')).toBeVisible();
  expect(screen.getByText('ETO')).toBeVisible();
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
  fireEvent.click(
    screen.getByRole('button', { name: 'Filtrer Autres critères' }),
  );
  fireEvent.mouseDown(screen.getByLabelText('Critère'));
  fireEvent.click(await screen.findByRole('option', { name: 'Client' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Client' }), {
    target: { value: 'Client test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  await screen.findByRole('table', { name: 'Carte de chaleur mensuelle' });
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

it('sépare synthèse et portefeuille et affiche En cours', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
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
              : url.includes('/users/me')
                ? { permissions: [] }
                : {
                    start_date: '2026-09-01',
                    end_date: '2026-09-30',
                    indicators: { 'non terminées': 1 },
                    consumed: '10',
                    consumed_in_period: '3',
                    remaining: '80',
                    parks: [],
                    people: [],
                    timeline: [],
                    site_specialities: [
                      {
                        id: 's:m',
                        site_id: 's',
                        site: 'Site A',
                        label: 'Mécanique',
                        remaining: '64',
                        load: '0',
                        capacity: '50',
                        uncertain_studies: 0,
                      },
                    ],
                    studies: [
                      {
                        id: 'study',
                        reference: 'ETO-101',
                        title: 'Étude de test',
                        required_skill_ids: [],
                        planned_hours: '100',
                        consumed_hours: '20',
                        remaining_hours: '80',
                      },
                    ],
                  },
          ),
        ),
      ),
    ),
  );
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ReportWorkspace central mode="overview" />
    </QueryClientProvider>,
  );
  expect(await screen.findByText('ETO-101 — Étude de test')).toBeVisible();
  expect(
    screen.queryByRole('tab', { name: 'Synthèse de pilotage' }),
  ).toBeNull();
  expect(
    screen.getByRole('tab', { name: 'Portefeuilles d’études' }),
  ).toHaveAttribute('aria-selected', 'true');
  expect(screen.queryByLabelText('Début de consultation')).toBeNull();
  expect(screen.queryByLabelText('Fin de consultation')).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Plan de charges' }));
  await screen.findByText('Aucune donnée capacitaire sur ce périmètre.');
  expect(screen.queryByText('ETO-101 — Étude de test')).toBeNull();
  expect(screen.queryByText(/Consommé total/)).toBeNull();
  expect(screen.queryByText(/^Période :/)).toBeNull();
  expect(
    screen.queryByRole('table', { name: 'Sites et spécialités' }),
  ).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Portefeuilles d’études' }));
  expect(await screen.findByText('ETO-101 — Étude de test')).toBeVisible();
});
