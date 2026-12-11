import { lazy, Suspense } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "react-router-dom"
import { Direction } from "radix-ui"
import { useTranslation } from "react-i18next"
import { useAppSettings, useLanguages } from "@/modules/settings"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ThemeProvider } from "@/shared/theme/ThemeProvider"
import { router } from "./router"
import { DesktopRoute } from "./DesktopRoute"
import { CloseBackupDialog } from "@/modules/settings/components/CloseBackupDialog"
import { TrayTexts } from "@/modules/settings/components/TrayTexts"
import { TaskbarBadge } from "@/modules/order-requests/components/TaskbarBadge"
import { UpdateNotice } from "@/modules/settings/components/UpdateNotice"

// Payment-failure simulator for testing: always in dev; on a built app only after opening a link with ?sim=1 (remembered for the tab).
const simEnabled = () => {
  if (import.meta.env.DEV) return true
  try {
    if (new URLSearchParams(location.search).get("sim") === "1") sessionStorage.setItem("pos-sim", "1")
    return sessionStorage.getItem("pos-sim") === "1"
  } catch { return false }
}
const PosSimPanel = simEnabled() ? lazy(() => import("@/shared/dev/PosSimPanel").then((m) => ({ default: m.PosSimPanel }))) : null

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } })

/** Leaves a language the settings switched off, also on screens with no language menu (such as /pos4). */
function LanguageGuard() {
  useLanguages(useAppSettings())
  return null
}

export function App() {
  const { i18n } = useTranslation()
  const dir = i18n.dir()
  return (
    <ThemeProvider>
      <Direction.Provider dir={dir}>
        <QueryClientProvider client={queryClient}>
          <LanguageGuard />
          <TooltipProvider delayDuration={300}>
            <RouterProvider router={router} />
            {/* Desktop app: backup of the local database when the window is closed, the notice of a downloaded update, and the tray menu texts. */}
            {window.desktop && <><CloseBackupDialog /><UpdateNotice /><TrayTexts /><TaskbarBadge /><DesktopRoute /></>}
            {PosSimPanel && <Suspense fallback={null}><PosSimPanel /></Suspense>}
            <Toaster position={dir === "rtl" ? "bottom-left" : "bottom-right"} />
          </TooltipProvider>
        </QueryClientProvider>
      </Direction.Provider>
    </ThemeProvider>
  )
}
