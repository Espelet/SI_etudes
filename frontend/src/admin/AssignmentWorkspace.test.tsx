import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { AssignmentWorkspace } from './AssignmentWorkspace';

vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test' } }),
}));

it('ne change aucune affectation avant confirmation motivée et affiche un conflit', async () => {
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    if (init.method === 'POST')
      return Promise.resolve(
        new Response(
          JSON.stringify({
            detail:
              'Les données ont changé. Recalculez les propositions avant de confirmer.',
          }),
          { status: 409 },
        ),
      );
    const body = url.endsWith('/assignment-studies')
      ? [{ id: 'study', reference: 'TEST-01', title: 'Étude de test' }]
      : {
          study_id: 'study',
          reference: 'TEST-01',
          title: 'Étude de test',
          current_responsible_id: 'old',
          section_id: 'section',
          start_date: '2030-01-07',
          end_date: '2030-01-11',
          requested_end_date: '2030-01-11',
          remaining: '10',
          park: 'Parc',
          park_priority: 'P0',
          study_priority: 'Haute',
          capacity_weight: '40',
          park_weight: '10',
          warnings: [],
          revision: 'a'.repeat(64),
          candidates: [
            {
              user_id: 'rp',
              name: 'Responsable A',
              section: 'Section A',
              section_id: 'section',
              eligible: true,
              score: '90',
              skill_score: '50',
              capacity_score: '40',
              park_score: '0',
              reasons: ['Capacité disponible'],
              available_after: '2',
              first_available: '2030-01-07',
              projected_finish: '2030-01-11',
            },
          ],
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
      <AssignmentWorkspace />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  fireEvent.mouseDown(screen.getByLabelText('Étude à affecter'));
  fireEvent.click(
    await screen.findByRole('option', { name: 'TEST-01 — Étude de test' }),
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Choisir Responsable A' }),
  );
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', {
    name: 'Confirmer l’affectation',
  });
  expect(confirm).toBeDisabled();
  expect(fetchMock.mock.calls.some(([, init]) => init.method === 'POST')).toBe(
    false,
  );
  fireEvent.change(within(dialog).getByLabelText(/Motif de la décision/), {
    target: { value: 'Capacité disponible' },
  });
  fireEvent.click(confirm);
  await within(dialog).findByText(/Les données ont changé/);
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining('/assignment/study'),
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        user_id: 'rp',
        revision: 'a'.repeat(64),
        reason: 'Capacité disponible',
      }),
    }),
  );
  expect(
    screen.queryByText('Affectation enregistrée et historisée.'),
  ).not.toBeInTheDocument();
});
