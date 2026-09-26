import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ProjectWorkspace } from '../ProjectWorkspace';
import { WeeklyGrid } from './WeeklyGrid';
import {
  cents,
  displayDate,
  monday,
  shift,
  type Study,
  type Week,
} from './types';
const api = vi.hoisted(() => vi.fn());
vi.mock('../api', () => ({
  useApi: () => api,
  allReferences: () => Promise.resolve([]),
}));
const study: Study = {
  id: 's1',
  reference: 'ETO-001',
  title: 'Adaptation',
  vehicle_park: 'Parc test',
  status: 'En cours',
  priority: 'P1',
  planned_hours: '10',
  consumed_hours: '3',
  remaining_hours: '7',
  progress_percent: '30',
  requested_end_date: '2026-12-31',
  planned_end_date: '2026-12-01',
  requires_replanning: false,
};
const week = shift(monday(), -7);
const initial: Week = {
  week,
  revision: 'a'.repeat(64),
  daily_hours: '7.60',
  review_status: 'reviewed',
  review_comment: 'Contrôle effectué',
  entries: [
    {
      id: 'e1',
      entry_date: week,
      study_id: 's1',
      category_id: null,
      hours: '1.00',
    },
    {
      id: 'e2',
      entry_date: week,
      study_id: 's1',
      category_id: null,
      hours: '2.00',
    },
  ],
};
function mount(element: React.ReactNode) {
  return render(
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
      <RouterProvider router={createMemoryRouter([{ path: '*', element }])} />
    </QueryClientProvider>,
  );
}
function grid() {
  return mount(
    <WeeklyGrid
      initial={initial}
      studies={[study]}
      categories={[]}
      extra={[]}
      onDirty={vi.fn()}
      onBusy={vi.fn()}
    />,
  );
}
beforeEach(() => {
  api.mockReset();
  api.mockImplementation((path: string) =>
    Promise.resolve(
      path === '/dashboard'
        ? [study]
        : path.startsWith('/time-week')
          ? { ...initial, week: monday(), entries: [] }
          : path.startsWith('/time-entries')
            ? { items: [], total: 0 }
            : {},
    ),
  );
});
it('présente les trois vues et le portefeuille filtrable', async () => {
  mount(<ProjectWorkspace />);
  expect(screen.getByRole('tab', { name: 'Mon pointage' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(
    await screen.findByRole('table', { name: 'Pointage hebdomadaire' }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Mes études' }));
  const table = await screen.findByRole('table', { name: 'Mes études' });
  expect(within(table).getByText('ETO-001 — Adaptation')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Étude' }));
  fireEvent.change(screen.getByLabelText('Valeurs Étude'), {
    target: { value: 'absente' },
  });
  fireEvent.keyDown(screen.getByLabelText('Valeurs Étude'), { key: 'Enter' });
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(
    within(screen.getByRole('table', { name: 'Mes études' })).getByText(
      /Aucune étude ne correspond/,
    ),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('tab', { name: 'Mon activité' }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(
      expect.stringMatching(/time-summary\?start_date=.*&end_date=/),
    ),
  );
});
it('cumule les fragments, conserve le focus et enregistre les virgules dans une seule requête', async () => {
  api.mockResolvedValue({
    ...initial,
    revision: 'b'.repeat(64),
    entries: [{ ...initial.entries[0], hours: '4.50' }],
  });
  grid();
  const input = screen.getByLabelText(
    `ETO-001 — Adaptation — ${displayDate(week)}`,
  );
  expect(input).toHaveValue('3');
  input.focus();
  fireEvent.change(input, { target: { value: '4,5' } });
  expect(input).toHaveFocus();
  const footer = screen.getByRole('row', { name: /Total journalier/ });
  expect(within(footer).getAllByText('4,5 h')).toHaveLength(2);
  fireEvent.click(
    screen.getByRole('button', { name: 'Enregistrer les modifications' }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(
      `/time-week?week=${week}`,
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          revision: initial.revision,
          cells: [
            {
              entry_date: week,
              hours: '4.50',
              study_id: 's1',
              category_id: null,
            },
          ],
        }),
      }),
    ),
  );
  expect(
    await screen.findByText('La semaine a été enregistrée.'),
  ).toBeVisible();
});
it('refuse une valeur invalide ou un dépassement et permet de vider une cellule', async () => {
  grid();
  const input = screen.getByLabelText(
    `ETO-001 — Adaptation — ${displayDate(week)}`,
  );
  const save = screen.getByRole('button', {
    name: 'Enregistrer les modifications',
  });
  for (const value of ['8', '-1', '1,234', 'abc']) {
    fireEvent.change(input, { target: { value } });
    expect(save).toBeDisabled();
  }
  fireEvent.change(input, { target: { value: '' } });
  expect(save).toBeEnabled();
  expect(api).not.toHaveBeenCalled();
});
it('conserve le brouillon si le serveur signale un conflit', async () => {
  api.mockRejectedValue(new Error('Les pointages ont changé.'));
  grid();
  const input = screen.getByLabelText(
    `ETO-001 — Adaptation — ${displayDate(week)}`,
  );
  fireEvent.change(input, { target: { value: '4' } });
  fireEvent.click(
    screen.getByRole('button', { name: 'Enregistrer les modifications' }),
  );
  expect(await screen.findByText(/Les pointages ont changé/)).toBeVisible();
  expect(input).toHaveValue('4');
});
it('calcule les lundis sans décalage UTC et les heures en centièmes', () => {
  expect(monday('2026-01-04')).toBe('2025-12-29');
  expect(shift('2026-03-27', 3)).toBe('2026-03-30');
  expect(cents('7,6')).toBe(760);
  expect(cents('0.29')).toBe(29);
  expect(cents('1e2')).toBeNull();
});

it('protège le brouillon lors du changement de semaine', async () => {
  api.mockImplementation((path: string) =>
    Promise.resolve(
      path === '/dashboard'
        ? [study]
        : path.startsWith('/time-week')
          ? {
              ...initial,
              week: monday(),
              entries: [{ ...initial.entries[0], entry_date: monday() }],
            }
          : {},
    ),
  );
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  mount(<ProjectWorkspace />);
  const input = await screen.findByLabelText(
    `ETO-001 — Adaptation — ${displayDate(monday())}`,
  );
  fireEvent.change(input, { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
  expect(confirm).toHaveBeenCalled();
  expect(input).toHaveValue('2');
  expect(screen.getByLabelText('Semaine contenant le')).toHaveValue(monday());
  confirm.mockRestore();
});

it('désactive les jours futurs et préserve les pointages de week-end', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-09-09T12:00:00'));
  const view = mount(
    <WeeklyGrid
      initial={{ ...initial, week: '2026-09-07', entries: [] }}
      studies={[study]}
      categories={[]}
      extra={['study:s1']}
      onDirty={vi.fn()}
      onBusy={vi.fn()}
    />,
  );
  expect(
    screen.getByLabelText('ETO-001 — Adaptation — 09/09/2026'),
  ).toBeEnabled();
  expect(
    screen.getByLabelText('ETO-001 — Adaptation — 10/09/2026'),
  ).toBeDisabled();
  view.unmount();
  mount(
    <WeeklyGrid
      initial={{
        ...initial,
        week: '2026-08-31',
        entries: [{ ...initial.entries[0], entry_date: '2026-09-06' }],
      }}
      studies={[study]}
      categories={[]}
      extra={[]}
      onDirty={vi.fn()}
      onBusy={vi.fn()}
    />,
  );
  expect(
    screen.getByText(/Des pointages de week-end sont conservés/),
  ).toBeVisible();
  vi.useRealTimers();
});
