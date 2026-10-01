import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useApi, useDownloadApi } from './api';
vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test-token' }, testRole: 'CLIENT' }),
}));
it('forwards role and caller headers identically for JSON and downloads', async () => {
  const fetcher = vi
    .fn()
    .mockImplementation(() => Promise.resolve(new Response('{}')));
  vi.stubGlobal('fetch', fetcher);
  const { result } = renderHook(() => ({
    api: useApi(),
    download: useDownloadApi(),
  }));
  const headers = new Headers({ 'X-Custom': 'kept', 'X-Test-Role': 'ADMIN' });
  await result.current.api('/example', { headers });
  await result.current.download('/example', { headers });
  for (const [, init] of fetcher.mock.calls) {
    expect(init.headers.get('X-Test-Role')).toBe('CLIENT');
    expect(init.headers.get('X-Custom')).toBe('kept');
    expect(init.headers.get('Authorization')).toBe('Bearer test-token');
  }
  expect(headers.get('X-Test-Role')).toBe('ADMIN');
});
