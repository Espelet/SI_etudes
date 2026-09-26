import { MemoryRouter } from 'react-router-dom';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { SuperClientWorkspace } from './SuperClientWorkspace';
const api = vi.fn(),
  download = vi.fn();
vi.mock('./api', () => ({ useApi: () => api, useDownloadApi: () => download }));
const base = {
  description: 'Réparer le moteur',
  vehicle_park_id: 'park',
  vehicle_park: 'Clio',
  priority_id: 'p',
  priority: 'P1',
  budget_code: 'B',
  beneficiary: 'Atelier',
  technical_contact: 'Camille',
  requested_end_date: '2027-01-01',
  nature: 'ETO',
  status: 'En cours',
  status_code: 'EN_COURS',
  created_at: '2026-09-26T10:00:00Z',
  messages: [],
};
const studies = [
  {
    ...base,
    id: 'a',
    reference: 'A',
    title: 'Moteur',
    organization_id: 'org-a',
    organization: 'Organisme A',
    communicated_end_date: '2027-02-01',
    alerts: ['Échéance au-delà du besoin'],
  },
  {
    ...base,
    id: 'b',
    reference: 'B',
    title: 'Freinage',
    organization_id: 'org-b',
    organization: 'Organisme B',
    communicated_end_date: null,
    alerts: ['Échéance non communiquée'],
  },
];
beforeEach(() => {
  api.mockReset();
  download.mockReset();
  api.mockImplementation(async (path: string, init?: RequestInit) => {
    if (path === '/super-client/review')
      return {
        generated_at: '2026-09-26T12:00:00Z',
        items: studies.filter((s) =>
          (JSON.parse(String(init?.body)).ids as string[]).includes(s.id),
        ),
      };
    if (path.startsWith('/super-client/studies/'))
      return studies.find((s) => path.endsWith(s.id));
    return { items: studies, total: 2 };
  });
  download.mockResolvedValue(new Blob(['csv']));
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: vi.fn(() => 'blob:test'),
      revokeObjectURL: vi.fn(),
    }),
  );
});
function mount() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <SuperClientWorkspace />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
it('ouvre le portefeuille filtré depuis la synthèse et la fiche externe sans fonction de création', async () => {
  mount();
  await screen.findByRole('button', { name: 'A — Moteur' });
  expect(screen.queryByRole('button', { name: /Créer une étude/ })).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'Synthèse des besoins' }));
  fireEvent.click(screen.getByRole('button', { name: 'Organisme B : 1' }));
  expect(screen.queryByRole('button', { name: 'A — Moteur' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'B — Freinage' }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith('/super-client/studies/b'),
  );
  await screen.findByText('Aucun commentaire communiqué.');
  expect(screen.queryByText('Charge de travail')).toBeNull();
});
it('sélectionne une vue filtrée, génère une revue datée et exporte les mêmes lignes', async () => {
  mount();
  await screen.findByRole('button', { name: 'A — Moteur' });
  fireEvent.click(screen.getByRole('tab', { name: 'Échéancier mensuel' }));
  fireEvent.click(screen.getByRole('button', { name: 'Engagements 2027-02' }));
  expect(screen.queryByRole('button', { name: 'B — Freinage' })).toBeNull();
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Sélectionner la vue pour revue (max. 200)',
    }),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Préparer la revue (1)' }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Revue des études clients',
  });
  expect(within(dialog).getByText('1 études sélectionnées')).toBeVisible();
  expect(
    within(dialog).getAllByText(/Situation à la date de génération/)[0],
  ).toBeVisible();
  expect(
    within(dialog).getByRole('button', { name: 'A — Moteur' }),
  ).toBeVisible();
  expect(within(dialog).queryByText('B — Freinage')).toBeNull();
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Fermer la revue' }),
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Exporter la vue CSV (1)' }),
  );
  await waitFor(() =>
    expect(download).toHaveBeenCalledWith('/super-client/export', {
      method: 'POST',
      body: JSON.stringify({ ids: ['a'] }),
    }),
  );
});
it('affiche un refus serveur au lieu de produire une revue périmée', async () => {
  mount();
  await screen.findByRole('button', { name: 'A — Moteur' });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Sélectionner A' }));
  api.mockRejectedValueOnce(new Error('Sélection périmée'));
  fireEvent.click(
    screen.getByRole('button', { name: 'Préparer la revue (1)' }),
  );
  expect(await screen.findByText('Sélection périmée')).toBeVisible();
  expect(
    screen.queryByRole('dialog', { name: 'Revue des études clients' }),
  ).toBeNull();
});
