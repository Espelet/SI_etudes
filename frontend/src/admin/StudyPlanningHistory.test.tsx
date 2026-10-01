import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { StudyPlanningHistory } from './StudyPlanningHistory';
const api = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({ useApi: () => api }));
it('associe les indices validés aux commentaires sans inclure les refus', async () => {
  api.mockResolvedValue({
    index: 'B',
    history: [
      {
        id: 'b',
        kind: 'plan',
        stage: 'approved',
        index: 1,
        hours: '120',
        end: '2027-12-01',
        comment: 'Charge supplémentaire',
      },
      { id: 'c', kind: 'plan', stage: 'rejected', index: 2, comment: 'Refusé' },
    ],
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyPlanningHistory id="s" />
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Indice B')).toBeVisible();
  expect(
    screen.getByRole('heading', {
      name: 'Historique des replanifications (1)',
    }),
  ).toBeVisible();
  expect(screen.getByText('Charge supplémentaire')).toBeVisible();
  expect(screen.queryByText('Refusé')).toBeNull();
});
