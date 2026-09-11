import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { StudyReviewWorkflow } from './StudyReviewWorkflow';
const api = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({ useApi: () => api }));
it('affiche la proposition et transmet une décision confirmée avec son identifiant', async () => {
  api.mockResolvedValue({
    actions: ['approve', 'reject'],
    index: 'A',
    history: [],
    study: { status: 'À planifier' },
    pending: {
      id: 'proposal',
      kind: 'plan',
      stage: 'section',
      comment: 'Besoin nouveau',
      hours: '120',
      end: '2027-12-01',
    },
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <StudyReviewWorkflow id="study" />
    </QueryClientProvider>,
  );
  await screen.findByText(/Validation chef de section attendue/);
  expect(screen.queryByRole('button', { name: 'Changer de site' })).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Refuser la proposition' }),
  ).toBeDisabled();
  fireEvent.click(
    screen.getByRole('button', { name: 'Valider la proposition' }),
  );
  expect(api.mock.calls.filter(([, init]) => init?.method)).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
  await vi.waitFor(() =>
    expect(api).toHaveBeenCalledWith('/studies/study/workflow', {
      method: 'PUT',
      body: JSON.stringify({
        action: 'approve',
        comment: '',
        site_id: null,
        request_id: 'proposal',
      }),
    }),
  );
});

it('ouvre les outils RP à la demande sans écrire avant confirmation', async () => {
  api.mockReset().mockResolvedValue({
    actions: ['plan', 'block', 'replan'],
    index: 'A',
    history: [],
    pending: null,
    study: {
      status: 'En cours',
      planned_hours: '100',
      planned_end_date: '2027-12-01',
      start_date: '2027-01-01',
    },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyReviewWorkflow id="rp-study" />
    </QueryClientProvider>,
  );
  await screen.findByRole('button', { name: 'Demander une replanification' });
  expect(screen.queryByLabelText(/Charge estimée/)).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: 'Demander une replanification' }),
  );
  expect(screen.getByLabelText(/Charge estimée/)).toBeVisible();
  expect(api.mock.calls.filter(([, init]) => init?.method)).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Signaler un blocage' }));
  const confirm = screen.getByRole('button', {
    name: 'Confirmer la demande de blocage',
  });
  expect(confirm).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Justification du blocage/), {
    target: { value: 'Pièce manquante' },
  });
  fireEvent.click(confirm);
  await vi.waitFor(() =>
    expect(api).toHaveBeenCalledWith('/studies/rp-study/workflow', {
      method: 'PUT',
      body: JSON.stringify({
        action: 'block',
        comment: 'Pièce manquante',
        site_id: null,
        request_id: null,
      }),
    }),
  );
});

it('ouvre automatiquement la proposition pour une étude à replanifier', async () => {
  api.mockReset().mockResolvedValue({
    actions: ['plan', 'block'],
    index: 'A',
    history: [],
    pending: null,
    study: {
      status: 'À replanifier',
      planned_hours: '100',
      planned_end_date: '2027-12-01',
      start_date: '2027-01-01',
    },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyReviewWorkflow id="late-study" />
    </QueryClientProvider>,
  );
  expect(await screen.findByLabelText(/Charge estimée/)).toBeVisible();
});

it('affiche les noms de départ et d’arrivée dans l’historique du transfert', async () => {
  api
    .mockReset()
    .mockResolvedValue({
      actions: [],
      index: 'A',
      pending: null,
      study: { status: 'À planifier' },
      history: [
        {
          id: 'transfer',
          kind: 'transfer',
          stage: 'approved',
          at: '2026-09-08',
          comment: '',
          previous_site_label: 'Site Alpha',
          site_label: 'Site Beta',
        },
      ],
    });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyReviewWorkflow id="moved" />
    </QueryClientProvider>,
  );
  fireEvent.click(
    await screen.findByText('Historique des propositions et décisions'),
  );
  expect(
    screen.getByText('Changement de site : Site Alpha ==> Site Beta'),
  ).toBeVisible();
});
