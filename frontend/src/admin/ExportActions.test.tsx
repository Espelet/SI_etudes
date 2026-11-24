import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { ExportActions } from './ExportActions';
const download = vi.hoisted(() => vi.fn().mockResolvedValue(new Blob(['csv'])));
vi.mock('./api', () => ({ useDownloadApi: () => download }));
it('distingue export complet et filtré sans perdre les dates de consultation', async () => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:test'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExportActions
        params={{
          nature: 'ETO',
          start_date: '2026-01-01',
          end_date: '2026-12-31',
        }}
      />
    </QueryClientProvider>,
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Exporter avec les filtres' }),
  );
  await waitFor(() =>
    expect(download).toHaveBeenCalledWith(
      '/exports/archive?nature=ETO&start_date=2026-01-01&end_date=2026-12-31',
    ),
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Exporter tout mon périmètre' }),
    ).toBeEnabled(),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Exporter tout mon périmètre' }),
  );
  await waitFor(() =>
    expect(download).toHaveBeenCalledWith('/exports/archive?'),
  );
});
