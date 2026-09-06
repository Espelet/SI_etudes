import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { WeeklyReviewWorkspace } from './WeeklyReviewWorkspace';
vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test' } }),
}));
it('affiche les totaux et conserve le refus si les pointages ont changé', async () => {
  const fetchMock = vi.fn((_url: string, init: RequestInit) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          init.method === 'POST'
            ? {
                detail:
                  'Les pointages ont changé. Rechargez la semaine avant de confirmer.',
              }
            : [
                {
                  user_id: 'rp',
                  name: 'RP local',
                  week: '2025-01-06',
                  end_date: '2025-01-12',
                  total: '7.60',
                  status: 'changed',
                  revision: 'a'.repeat(64),
                  reviewed_at: null,
                  comment: '',
                  can_review: true,
                  daily: { '2025-01-06': '7.60' },
                  entries: [
                    {
                      id: 'entry',
                      entry_date: '2025-01-06',
                      hours: '7.60',
                      label: 'ETU-TEST',
                    },
                  ],
                },
              ],
        ),
        { status: init.method === 'POST' ? 409 : 200 },
      ),
    ),
  );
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
      <WeeklyReviewWorkspace />
    </QueryClientProvider>,
  );
  await screen.findByText('RP local — À recontrôler');
  expect(screen.getByText('Total hebdomadaire : 7.60 h')).toBeVisible();
  expect(fetchMock.mock.calls.every(([, init]) => init.method !== 'POST')).toBe(
    true,
  );
  fireEvent.change(screen.getByLabelText('Observation pour RP local'), {
    target: { value: 'Vérification' },
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Confirmer le contrôle de RP local' }),
  );
  await screen.findByText(
    'Les pointages ont changé. Rechargez la semaine avant de confirmer.',
  );
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining('/weekly-reviews/rp/2025-01-06'),
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        revision: 'a'.repeat(64),
        comment: 'Vérification',
      }),
    }),
  );
});
