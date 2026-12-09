/**
 * The full server address. On the desktop app it is the backend address from its own config.json (called directly).
 * In the browser it is taken from the link (`?api=https://host/api`) when present, otherwise from the env (see .env.*),
 * otherwise "/api" (app and API behind one domain). Read once when the app loads.
 */
export const API_BASE_URL: string = window.desktop
  ? `${window.desktop.serverUrl.replace(/\/+$/, "")}/api`
  : new URLSearchParams(window.location.search).get("api")?.trim() || import.meta.env.VITE_API_BASE_URL || "/api"
