/** Read and validate service availability with cancellation support. */
import { env } from '../config/env';

export async function getHealth(
  signal?: AbortSignal,
): Promise<{ status: 'ok' }> {
  const response = await fetch(`${env.apiBaseUrl}/health`, { signal });
  if (!response.ok) throw new Error('Service indisponible');
  const body: unknown = await response.json();
  if (
    typeof body !== 'object' ||
    body === null ||
    !('status' in body) ||
    body.status !== 'ok'
  ) {
    throw new Error('Réponse de santé invalide');
  }
  return { status: 'ok' };
}
