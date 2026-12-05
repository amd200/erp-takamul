/**
 * The full server address. Taken from the link (`?api=https://host/api`) when present,
 * otherwise from the env (see .env.*), otherwise "/api" (app and API behind one domain).
 * Read once when the app loads.
 */
export const API_BASE_URL: string =
  new URLSearchParams(window.location.search).get("api")?.trim() || import.meta.env.VITE_API_BASE_URL || "/api"
