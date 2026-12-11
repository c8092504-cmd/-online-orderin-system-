const trimTrailingSlashes = (value: string) => value.trim().replace(/\/+$/, '');

const configuredApiUrl = import.meta.env.VITE_API_URL
  ? trimTrailingSlashes(import.meta.env.VITE_API_URL)
  : '';

// Production defaults to same-origin /api. Separate API deployments should set
// VITE_API_URL and VITE_SOCKET_URL in the frontend build environment.
export const API_BASE = configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
export const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL
  ? trimTrailingSlashes(import.meta.env.VITE_SOCKET_URL)
  : (import.meta.env.DEV ? 'http://localhost:5000' : API_ORIGIN || window.location.origin);
