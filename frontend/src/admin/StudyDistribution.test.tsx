import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { StudyDistribution } from './StudyDistribution';

const api = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock('./api', () => ({ useApi: () => api }));
const skills = [
  { id: 'a', label: 'Mécanique' },
  { id: 'b', label: 'Électronique' },
];
function mount(editable: boolean) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudyDistribution
        id="study"
        required={['a', 'b']}
        skills={skills}
        remaining="120"
        editable={editable}
        shares={[
          { skill_id: 'a', percentage: '80' },
          { skill_id: 'b', percentage: '20' },
        ]}
      />
    </QueryClientProvider>,
  );
}
it('calcule la ventilation et exige 100 % avant enregistrement', async () => {
  mount(true);
  expect(screen.getByText(/96 h/)).toBeVisible();
  expect(screen.getByText(/24 h/)).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Pourcentage 2/), {
    target: { value: '10' },
  });
  expect(
    screen.getByRole('button', { name: 'Enregistrer la ventilation' }),
  ).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Pourcentage 2/), {
    target: { value: '20' },
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Enregistrer la ventilation' }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith('/studies/study/distribution', {
      method: 'PUT',
      body: JSON.stringify({
        shares: [
          { skill_id: 'a', percentage: '80' },
          { skill_id: 'b', percentage: '20' },
        ],
      }),
    }),
  );
});
it('présente une consultation seule sans permission de ventilation', () => {
  mount(false);
  expect(screen.getByText(/96 h/)).toBeVisible();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByLabelText('Pourcentage 1')).toBeNull();
});
