import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryRouter,
  RouterProvider,
  Route,
  Routes,
} from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminLayout } from './AdminLayout';
import { ReferencePage } from './ReferencePage';

vi.mock('../auth/context', () => ({
  useAuth: () => ({
    ready: true,
    user: { access_token: 'synthetic-test-token', profile: { sub: 'test' } },
    manager: {},
    error: null,
    testRole: '',
    setTestRole: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));
function mount(element: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter([{ path: '*', element }])} />
    </QueryClientProvider>,
  );
}

describe('Administration', () => {
  it('prépare les données de démonstration depuis le compte administrateur', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        new Response(
          JSON.stringify(
            url.endsWith('/test-data')
              ? { created: 5 }
              : {
                  display_name: 'Admin',
                  permissions: ['users.manage'],
                  role_testing_enabled: true,
                  actual_role_code: 'ADMIN',
                  testable_roles: [
                    { code: 'PILOTE_LOCAL', label: 'Pilote local' },
                  ],
                },
          ),
        ),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    mount(<AdminLayout />);
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Préparer les données de test',
      }),
    );
    expect(
      await screen.findByText(/Données de démonstration prêtes/),
    ).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/users/me/test-data'),
      expect.objectContaining({ method: 'POST' }),
    );
  });
  it('affiche le pointage pour le responsable de projet', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(
          new Response(
            JSON.stringify(
              url.endsWith('/users/me')
                ? {
                    display_name: 'RP test',
                    permissions: ['users.self', 'time_entries.manage'],
                  }
                : url.endsWith('/dashboard')
                  ? []
                  : url.includes('/time-week')
                    ? {
                        week: '2026-01-05',
                        revision: 'r'.repeat(64),
                        daily_hours: '7.60',
                        entries: [],
                        review_status: 'pending',
                        review_comment: '',
                      }
                    : url.endsWith('/time-summary')
                      ? {}
                      : { items: [], total: 0 },
            ),
          ),
        ),
      ),
    );
    mount(<AdminLayout />);
    expect(
      await screen.findByRole('tab', { name: 'Mon pointage' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Mes études' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Mon activité' })).toBeVisible();
  });
  it('ne montre pas les écrans de gestion sans permission backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            display_name: 'Profil local',
            role_code: 'ADMIN',
            permissions: ['users.self'],
          }),
        ),
      ),
    );
    mount(
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<div>Écran confidentiel</div>} />
        </Route>
      </Routes>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'réservées à l’administrateur',
    );
    expect(screen.queryByText('Écran confidentiel')).not.toBeInTheDocument();
  });
  it('affiche le refus du backend pour un compte désactivé', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ detail: 'Compte non habilité ou désactivé' }),
            { status: 403 },
          ),
        ),
    );
    mount(<AdminLayout />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Compte non habilité ou désactivé',
    );
  });
  it('valide le formulaire de référence avant envoi', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [], total: 0 })));
    vi.stubGlobal('fetch', fetchMock);
    mount(<ReferencePage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Créer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Code obligatoire')).toBeVisible();
    expect(screen.getByText('Libellé obligatoire')).toBeVisible();
    expect(
      fetchMock.mock.calls.every(([, options]) => options.method !== 'POST'),
    ).toBe(true);
  });
  it('conserve la saisie et affiche un conflit de code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, options: RequestInit) =>
        Promise.resolve(
          options.method === 'POST'
            ? new Response(JSON.stringify({ detail: 'Code déjà utilisé' }), {
                status: 409,
              })
            : new Response(JSON.stringify({ items: [], total: 0 })),
        ),
      ),
    );
    mount(<ReferencePage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Créer' }));
    fireEvent.change(screen.getByLabelText('Code'), {
      target: { value: 'SITE' },
    });
    fireEvent.change(screen.getByLabelText('Libellé'), {
      target: { value: 'Site test' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Code déjà utilisé',
    );
    expect(screen.getByLabelText('Libellé')).toHaveValue('Site test');
  });
});
