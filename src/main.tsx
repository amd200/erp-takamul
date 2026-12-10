import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import "@/shared/i18n"
import * as Sentry from "@sentry/react"
import { App } from "@/app/App"
import { router } from "@/app/router"
import { ErrorFallback } from "@/shared/monitoring/ErrorFallback"
import { reloadOnce } from "@/shared/monitoring/chunkReload"
import { initMonitoring } from "@/shared/monitoring/sentry"
import { registerPwa } from "@/shared/pwa/register"

initMonitoring()
registerPwa()

// After a new deploy old hashed chunks vanish: reload silently to get the new build.
// No preventDefault: the import must still fail, or it resolves to nothing and crashes the caller.
// While a page is opening, RouteError reloads instead, so the reload lands on the page the user asked for.
window.addEventListener("vite:preloadError", () => {
  if (router.state.navigation.state === "idle") reloadOnce()
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={({ error }) => <ErrorFallback error={error} />}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
