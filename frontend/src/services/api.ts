/**
 * Where the API lives. In production the frontend is served by Laravel from the
 * same domain, so the default relative "/api" just works; in development Vite
 * proxies "/api" to the Laravel server (see vite.config.ts). Set VITE_API_URL
 * (including the "/api" part) only to point at an API on another domain.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api'
