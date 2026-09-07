import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { StudyPlanning } from './StudyWorkflow';

const api = vi.fn(async () => ({}));
vi.mock('./api', () => ({ useApi: () => api }));

it('enregistre uniquement l’estimation et la date par la route RP dédiée', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyPlanning id="study" hours={null} end={null} start="2026-09-01" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(/Charge estimée/), {
    target: { value: '120' },
  });
  fireEvent.change(screen.getByLabelText(/Date de fin planifiée/), {
    target: { value: '2026-10-01' },
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Enregistrer ma planification' }),
  );
  await screen.findByText('Planification enregistrée.');
  expect(api).toHaveBeenCalledWith('/studies/study/planning', {
    method: 'PUT',
    body: JSON.stringify({
      planned_hours: '120',
      planned_end_date: '2026-10-01',
    }),
  });
});
