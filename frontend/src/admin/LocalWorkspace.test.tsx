import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AdminLayout } from './AdminLayout';

vi.mock('../auth/context', () => ({
  useAuth: () => ({
    ready: true,
    user: { access_token: 'test', profile: { sub: 'local' } },
    signOut: vi.fn(),
  }),
}));
const person = {
  id: 'rp',
  name: 'Responsable A',
  email: 'rp@example.test',
  role: 'RESPONSABLE_PROJET',
  site_id: null,
  section_id: null,
  active: true,
  daily_hours: '7.60',
  specialities: [],
  months: [],
};
function mount(path: string) {
  const fetchMock = vi.fn((url: string) => {
    let body: unknown = { items: [], total: 0 };
    if (url.endsWith('/users/me'))
      body = { display_name: 'Pilote', permissions: ['planning.manage'] };
    if (url.endsWith('/planning/team')) body = [person];
    if (url.endsWith('/study-priorities') || url.endsWith('/study-statuses'))
      body = [];
    if (url.includes('/overview?') || url.includes('/load-plan?'))
      body = {
        start_date: '2026-09-01',
        end_date: '2026-09-30',
        studies: [],
        people: [
          {
            user_id: 'rp',
            name: 'RP',
            capacity: '80',
            load: '100',
            available: '-20',
            rate: '125',
          },
        ],
        timeline: [],
        indicators: { études: 0 },
        consumed: '0',
        consumed_in_period: '0',
        remaining: '0',
      };
    return Promise.resolve(new Response(JSON.stringify(body)));
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <AdminLayout />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return fetchMock;
}
it('consulte une période à la volée sans enregistrer de période', async () => {
  const fetchMock = mount('/administration/pilotage');
  await screen.findByLabelText('Début de consultation');
  fireEvent.change(screen.getByLabelText('Début de consultation'), {
    target: { value: '2026-01-01' },
  });
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('start_date=2026-01-01'),
      expect.anything(),
    ),
  );
  expect(screen.queryByText('Créer la période')).not.toBeInTheDocument();
  expect(fetchMock.mock.calls.every(([url]) => !url.includes('/periods'))).toBe(
    true,
  );
});
it('affiche le plan automatique sans sélection de dates', async () => {
  mount('/administration/planification');
  expect(await screen.findByText('Surcharge')).toBeVisible();
  expect(
    screen.queryByLabelText('Début de consultation'),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText('Données chronologiques du plan de charges'),
  ).toBeVisible();
});
it('enregistre séparément le plafond journalier et le taux mensuel', async () => {
  const fetchMock = mount('/administration/equipe');
  fireEvent.change(
    await screen.findByLabelText(/Plafond journalier de Responsable A/),
    { target: { value: '8' } },
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Enregistrer le profil capacitaire' }),
  );
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/team/rp'),
      expect.objectContaining({
        method: 'PUT',
        body: '{"daily_hours":"8","specialities":[]}',
      }),
    ),
  );
  fireEvent.change(screen.getByLabelText(/Mois de Responsable A/), {
    target: { value: '2027-02' },
  });
  fireEvent.change(screen.getByLabelText(/Disponibilité mensuelle/), {
    target: { value: '0' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le mois' }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/months/2027-02-01'),
      expect.objectContaining({ method: 'PUT', body: '{"percentage":"0"}' }),
    ),
  );
});
