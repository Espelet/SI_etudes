import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, request, requestBlob } from './client';

afterEach(() => vi.restoreAllMocks());

it.each<HeadersInit>([
  { 'X-Custom': 'kept', Authorization: 'explicit' },
  [
    ['X-Custom', 'kept'],
    ['Authorization', 'explicit'],
  ],
  new Headers({ 'X-Custom': 'kept', Authorization: 'explicit' }),
])(
  'preserves supported header forms and request cancellation',
  async (headers) => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{"ok":true}'));
    vi.stubGlobal('fetch', fetcher);
    const signal = new AbortController().signal;
    const result = await request('/example', 'test-token', {
      method: 'POST',
      body: '{}',
      signal,
      headers,
    });
    const init = fetcher.mock.calls[0][1] as RequestInit;
    expect(init.signal).toBe(signal);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
    expect(new Headers(init.headers).get('X-Custom')).toBe('kept');
    expect(new Headers(init.headers).get('Authorization')).toBe('explicit');
    expect(new Headers(init.headers).get('Content-Type')).toBe(
      'application/json',
    );
    expect(result).toEqual({ ok: true });
  },
);

it('keeps binary downloads authenticated without adding a body content type', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('csv'));
  vi.stubGlobal('fetch', fetcher);
  expect(await (await requestBlob('/export', 'test-token')).text()).toBe('csv');
  const headers = new Headers(fetcher.mock.calls[0][1].headers);
  expect(headers.get('Authorization')).toBe('Bearer test-token');
  expect(headers.has('Content-Type')).toBe(false);
});

it.each([
  ['{"detail":"Refus métier"}', 'Refus métier'],
  [
    'not json',
    'La demande n’a pas pu être traitée. Vérifiez les champs saisis.',
  ],
])('preserves HTTP status and error translation', async (body, message) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(body, { status: 403 })),
  );
  await expect(request('/example')).rejects.toMatchObject({
    status: 403,
    message,
  });
  expect(new ApiError(403, message)).toBeInstanceOf(Error);
});
