import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Providers } from '../app/providers';
import { HomePage } from './HomePage';

describe('Accueil', () => {
  it('affiche le chargement', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    render(
      <Providers>
        <HomePage />
      </Providers>,
    );
    expect(
      screen.getByRole('heading', { name: 'SI Études' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vérification du service',
    );
  });

  it('appelle le bon endpoint et affiche la disponibilité', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: 'ok' })));
    vi.stubGlobal('fetch', fetchMock);
    render(
      <Providers>
        <HomePage />
      </Providers>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Connexion au service établie',
    );
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/health', {
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    () => Promise.resolve(new Response('', { status: 503 })),
    () => Promise.reject(new TypeError('network error')),
    () =>
      Promise.resolve(new Response(JSON.stringify({ status: 'unexpected' }))),
  ])(
    'affiche une erreur en cas de service inaccessible ou de réponse invalide',
    async (fetcher) => {
      vi.stubGlobal('fetch', vi.fn(fetcher));
      render(
        <Providers>
          <HomePage />
        </Providers>,
      );
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Service indisponible',
      );
    },
  );
});
