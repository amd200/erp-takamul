import * as Sentry from "@sentry/react"
import { useAuthStore } from "@/shared/auth/authStore"
import { isChunkError } from "@/shared/monitoring/chunkReload"


const dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN

export function initMonitoring() {
  if (!dsn) return
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_APP_ENV || import.meta.env.MODE,
    release: import.meta.env.VITE_APP_RELEASE || undefined,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,
    integrations: (defaults) => [
      ...defaults.filter((i) => i.name !== "Breadcrumbs" && i.name !== "Console"),
      Sentry.breadcrumbsIntegration({ dom: false, fetch: false, xhr: false, history: true }),
      Sentry.replayIntegration({ maskAllText: false, blockAllMedia: false, maskAllInputs: true }),
    ],
    beforeSend(event, hint) {
      // Expected after a deploy (see chunkReload.ts), not a bug.
      if (isChunkError(hint.originalException)) return null
      if (event.request) {
        delete event.request.data
        delete event.request.cookies
        delete event.request.headers
        delete event.request.query_string
        if (event.request.url) event.request.url = event.request.url.split(/[?#]/)[0]
      }
      event.user = event.user?.id ? { id: event.user.id } : undefined
      return event
    },
  })
  const setUser = (session: ReturnType<typeof useAuthStore.getState>["session"]) => {
    Sentry.setUser(session?.userId ? { id: session.userId } : null)
    Sentry.setTag("branch", session?.branchId ?? null)
  }
  setUser(useAuthStore.getState().session)
  useAuthStore.subscribe((s) => setUser(s.session))
}

export function reportError(error: unknown) {
  if (dsn) Sentry.captureException(error)
}


export function reportApiFailure(method: string, url: string, status: number) {
  if (!dsn) return
  const route = url.split("?")[0].replace(/\/\d+(?=\/|$)/g, "/:id").replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ":id")
  Sentry.captureException(new Error(`API ${method} ${route} ${status || "network"}`), {
    level: status >= 500 || status === 0 ? "error" : "warning",
    tags: { api_status: status || "network" },
    fingerprint: ["api", method, route, String(status)],
  })
}
