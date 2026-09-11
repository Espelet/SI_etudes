import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { SiteAssignmentWorkspace } from './SiteAssignmentWorkspace';
const api = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({ useApi: () => api }));
function mount(allowed: boolean) {
  api.mockReset().mockImplementation(async (path: string) => {
    if (path === '/users/me')
      return { permissions: allowed ? ['steering.central'] : [] };
    if (path === '/studies/creation-options')
      return {
        sites: [],
        sections: [],
        people: [],
        statuses: [],
        parks: [{ id: 'p', label: 'Parc test', priority: 'P1' }],
        priorities: [{ id: 'q', label: 'Normale' }],
        skills: [
          { id: 'm', label: 'Mécanique' },
          { id: 'e', label: 'Électronique' },
        ],
      };
    if (path === '/planning/central/site-preview')
      return {
        start_date: '2027-01-04',
        end_date: '2027-01-08',
        park: 'Parc test',
        park_priority: 'P1',
        study_priority: 'Normale',
        client_deadline_exceeded: false,
        candidates: [
          {
            site_id: 'a',
            site: 'Accueil A',
            added_hours: '20',
            additional_excess: '3',
            uncertain_studies: 0,
            missing_capacity: [],
            before: [],
            after: [],
          },
        ],
      };
    throw Error(path);
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <SiteAssignmentWorkspace />
    </QueryClientProvider>,
  );
}
it('refuse un profil local avant de lire les options', async () => {
  mount(false);
  expect(await screen.findByText('Accès non autorisé')).toBeVisible();
  expect(api.mock.calls.map(([path]) => path)).toEqual(['/users/me']);
});
it('compare un besoin sans création, sauvegarde ou transfert', async () => {
  mount(true);
  await screen.findByRole('button', { name: 'Comparer les sites' });
  for (const [label, option] of [
    ['Parc', 'Parc test'],
    ['Priorité de l’étude', 'Normale'],
    ['Spécialité 1', 'Mécanique'],
    ['Spécialité 2', 'Électronique'],
  ]) {
    fireEvent.mouseDown(
      screen.getByRole('combobox', { name: new RegExp(`^${label}`) }),
    );
    fireEvent.click(screen.getByRole('option', { name: option }));
  }
  for (const [label, value] of [
    ['Charge estimée', '20'],
    ['Pourcentage 1', '80'],
    ['Pourcentage 2', '20'],
    ['Début', '2027-01-04'],
    ['Date souhaitée', '2027-01-08'],
  ]) {
    fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
      target: { value },
    });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Comparer les sites' }));
  expect(await screen.findByText('Accueil A')).toBeVisible();
  const writes = api.mock.calls.filter(([, init]) => init?.method);
  expect(writes).toHaveLength(1);
  expect(writes[0][0]).toBe('/planning/central/site-preview');
  expect(screen.queryByLabelText(/Date planifiée/i)).toBeNull();
  expect(JSON.parse(writes[0][1].body)).not.toHaveProperty('planned_end_date');
  expect(JSON.parse(writes[0][1].body).shares).toEqual([
    { skill_id: 'm', percentage: '80' },
    { skill_id: 'e', percentage: '20' },
  ]);
  expect(
    screen.getByRole('button', {
      name: 'Détail mensuel avant / après — Accueil A',
    }),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: /Transférer|Appliquer|Sauvegarder/ }),
  ).toBeNull();
  fireEvent.change(screen.getByLabelText(/^Charge estimée/), {
    target: { value: '30' },
  });
  await waitFor(() => expect(screen.queryByText('Accueil A')).toBeNull());
});
