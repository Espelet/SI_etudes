import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { CentralStudyValidation } from './CentralStudyValidation';
const api = vi.fn(async (path: string) =>
  path.endsWith('creation-options')
    ? {
        sites: [
          { id: 'site', label: 'Lyon', is_active: true },
          { id: 'old', label: 'Archivé', is_active: false },
        ],
      }
    : { site_id: null, nature: null },
);
vi.mock('./api', () => ({ useApi: () => api }));
it('ouvre le choix du site et de la nature sans écrire puis valide en une confirmation', async () => {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <CentralStudyValidation id="study" />
    </QueryClientProvider>,
  );
  expect(
    screen.getByRole('tab', { name: 'Validation de l’étude' }),
  ).toBeInTheDocument();
  const button = screen.getByRole('button', { name: 'Valider l’étude' });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  expect(
    screen.getByRole('button', { name: 'Confirmer la validation' }),
  ).toBeDisabled();
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: /Site destinataire/ }),
  );
  expect(
    screen.queryByRole('option', { name: 'Archivé' }),
  ).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole('option', { name: 'Lyon' }));
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: /Nature de l’étude/ }),
  );
  fireEvent.click(await screen.findByRole('option', { name: 'ETO' }));
  expect(api.mock.calls.some(([p]) => p.endsWith('/lifecycle'))).toBe(false);
  fireEvent.click(
    screen.getByRole('button', { name: 'Confirmer la validation' }),
  );
  await screen.findByText('Étude validée et transmise pour planification.');
  expect(api).toHaveBeenCalledWith('/studies/study/lifecycle', {
    method: 'PUT',
    body: JSON.stringify({
      action: 'validate',
      site_id: 'site',
      nature: 'ETO',
    }),
  });
});
