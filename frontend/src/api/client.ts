/** HTTP response/error boundary for authenticated JSON and binary requests. */
import { env } from '../config/env';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function fetchResponse(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<Response> {
  // Headers accepts records, tuples and Headers instances without dropping values.
  // Explicit caller headers retain precedence over the JSON/auth defaults.
  const headers = new Headers({
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
  });
  new Headers(init.headers).forEach((value, name) => headers.set(name, value));
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message =
      typeof body === 'object' &&
      body !== null &&
      'detail' in body &&
      typeof body.detail === 'string'
        ? body.detail
        : 'La demande n’a pas pu être traitée. Vérifiez les champs saisis.';
    throw new ApiError(response.status, message);
  }
  return response;
}

export async function request<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  return (await fetchResponse(path, token, init)).json() as Promise<T>;
}
export async function requestBlob(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<Blob> {
  return (await fetchResponse(path, token, init)).blob();
}
