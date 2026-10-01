import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { User } from 'oidc-client-ts';
import type { UserManager } from 'oidc-client-ts';
import { expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './context';
import { useApi } from '../admin/api';

it('renews five-minute tokens without losing the workspace, and still clears ended sessions', async () => {
  vi.useFakeTimers();
  const authority = 'https://identity.example.test';
  const clientId = 'test-client';
  const cache = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  const session: { manager: UserManager | null } = { manager: null };
  let refreshCount = 0;
  let rejectRefresh = false;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const fetcher = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/config')) {
        return json({
          enabled: true,
          authority,
          client_id: clientId,
          scope: 'openid profile email',
        });
      }
      if (url.endsWith('/.well-known/openid-configuration')) {
        return json({
          issuer: authority,
          token_endpoint: `${authority}/token`,
        });
      }
      if (url === `${authority}/token`) {
        const body = new URLSearchParams(String(init?.body));
        expect(body.get('grant_type')).toBe('refresh_token');
        expect(body.get('refresh_token')).toBe(`refresh-${refreshCount}`);
        if (rejectRefresh) return json({ error: 'invalid_grant' }, 400);
        refreshCount += 1;
        return json({
          access_token: `access-${refreshCount}`,
          refresh_token: `refresh-${refreshCount}`,
          token_type: 'Bearer',
          expires_in: 300,
          scope: 'openid profile email',
        });
      }
      if (url.endsWith('/session-probe')) return json({ ok: true });
      throw new Error(`Unexpected test URL: ${url}`);
    },
  );
  vi.stubGlobal('fetch', fetcher);
  const initial = new User({
    access_token: 'access-0',
    refresh_token: 'refresh-0',
    token_type: 'Bearer',
    scope: 'openid profile email',
    expires_at: Math.floor(Date.now() / 1000) + 300,
    profile: {
      sub: 'test-user',
      iss: authority,
      aud: clientId,
      exp: 0,
      iat: 0,
    },
  });
  sessionStorage.setItem(
    `oidc.user:${authority}:${clientId}`,
    initial.toStorageString(),
  );
  function Probe() {
    const auth = useAuth();
    const api = useApi();
    session.manager = auth.manager;
    if (!auth.ready) return <p>Chargement</p>;
    if (!auth.user) return <p>Se connecter</p>;
    return (
      <>
        <p>Session active</p>
        <input aria-label="Brouillon" defaultValue="" />
        <button onClick={() => void api('/session-probe')}>Appeler API</button>
      </>
    );
  }
  const view = render(
    <StrictMode>
      <QueryClientProvider client={cache}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
  try {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText('Session active')).toBeInTheDocument();
    cache.setQueryData(['draft-context'], { study: 'fictitious-study' });
    fireEvent.change(screen.getByLabelText('Brouillon'), {
      target: { value: 'Saisie en cours' },
    });
    // Exercise the real OIDC timer and refresh-token exchange, over three lifetimes.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12 * 60 * 1000);
    });
    expect(refreshCount).toBe(3);
    expect(screen.queryByText('Se connecter')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Brouillon')).toHaveValue('Saisie en cours');
    expect(cache.getQueryData(['draft-context'])).toEqual({
      study: 'fictitious-study',
    });
    await act(async () => {
      fireEvent.click(screen.getByText('Appeler API'));
    });
    const apiCall = fetcher.mock.calls.find(([url]) =>
      String(url).endsWith('/session-probe'),
    );
    expect(new Headers(apiCall?.[1]?.headers).get('Authorization')).toBe(
      'Bearer access-3',
    );

    // Another identity must never inherit the previous identity's cache.
    await act(async () => {
      await session.manager!.events.load(
        new User({
          ...initial,
          profile: { ...initial.profile, sub: 'other-user' },
          expires_at: Math.floor(Date.now() / 1000) + 300,
        }),
      );
    });
    expect(cache.getQueryData(['draft-context'])).toBeUndefined();
    cache.setQueryData(['private'], 'other-user-data');
    await act(async () => {
      await session.manager!.removeUser();
    });
    expect(screen.getByText('Se connecter')).toBeInTheDocument();
    expect(cache.getQueryData(['private'])).toBeUndefined();

    // A rejected refresh still ends the session when the access token expires.
    const restored = new User({
      ...initial,
      access_token: 'access-3',
      refresh_token: 'refresh-3',
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
    await act(async () => {
      await session.manager!.storeUser(restored);
      await session.manager!.events.load(restored);
    });
    cache.setQueryData(['private'], 'test-user-data');
    rejectRefresh = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(240 * 1000);
    });
    expect(screen.getByText('Session active')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(65 * 1000);
    });
    expect(screen.getByText('Se connecter')).toBeInTheDocument();
    expect(cache.getQueryData(['private'])).toBeUndefined();
  } finally {
    view.unmount();
    session.manager?.stopSilentRenew();
    await session.manager?.events.unload();
    cache.clear();
    sessionStorage.clear();
    vi.useRealTimers();
  }
});
