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
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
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
