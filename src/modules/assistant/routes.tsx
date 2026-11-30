import type { RouteObject } from "react-router-dom"
import { RequirePermission } from "@/shared/permissions/RequirePermission"
import { P } from "@/shared/permissions/permissions"
import { lazyPage } from "@/shared/routing/lazyPage"

/** Help-assistant admin pages (design stage, mock data). No back-end permission exists for them yet; they use the company-settings one. */
export const assistantRoutes: RouteObject[] = [
  { element: <RequirePermission perm={P.settings.company} />, children: [
    { path: "help/articles", lazy: lazyPage(() => import("./pages/HelpArticlesPage")) },
    { path: "help/reports", lazy: lazyPage(() => import("./pages/HelpReportsPage")) },
  ] },
]
