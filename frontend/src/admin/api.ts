/** Authenticated JSON and binary request hooks plus paginated reference loading. */
import { useCallback } from 'react';
import { request, requestBlob } from '../api/client';
import { useAuth } from '../auth/context';
import type { Page, Reference } from './types';

export function useApi() {
  const { user, testRole } = useAuth();
  const token = user?.access_token;
  return useCallback(
    <T>(path: string, init: RequestInit = {}) =>
      request<T>(path, token, withTestRole(init, testRole)),
    [testRole, token],
  );
}
export async function allReferences(
  api: <T>(path: string) => Promise<T>,
  resource: string,
): Promise<Reference[]> {
  const items: Reference[] = [];
  let total = 0;
  do {
    const page = await api<Page<Reference>>(
      `/${resource}?offset=${items.length}&limit=200`,
    );
    items.push(...page.items);
    total = page.total;
    if (!page.items.length) break;
  } while (items.length < total);
  return items;
}

export function useDownloadApi() {
  const { user, testRole } = useAuth();
  const token = user?.access_token;
  return useCallback(
    (path: string, init: RequestInit = {}) =>
      requestBlob(path, token, withTestRole(init, testRole)),
    [testRole, token],
  );
}

/** Share role forwarding between JSON and binary requests; authorization stays server-side. */
function withTestRole(init: RequestInit, role: string): RequestInit {
  const headers = new Headers(init.headers);
  if (role) headers.set('X-Test-Role', role);
  return { ...init, headers };
}
