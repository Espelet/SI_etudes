/**
 * Resolve the public API base URL; frontend environment values must never contain
 * secrets.
 */
export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(
    /\/$/,
    '',
  ),
};
