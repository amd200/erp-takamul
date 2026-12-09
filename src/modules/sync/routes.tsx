import type { RouteObject } from "react-router-dom"
import { lazyPage } from "@/shared/routing/lazyPage"

// The server lets any signed-in caller of the installation use the sync screen, so there is no permission to check.
export const syncRoutes: RouteObject[] = [{ path: "sync", lazy: lazyPage(() => import("./pages/SyncPage")) }]
