import { Navigate, type RouteObject } from "react-router-dom"
import { RequirePermission } from "@/shared/permissions/RequirePermission"
import { P } from "@/shared/permissions/permissions"
import { lazyPage } from "@/shared/routing/lazyPage"
import { REPORTS } from "./catalog"
import ReportsHome from "./pages/ReportsHome"
import { REPORT_CATEGORIES, type ReportCategory } from "./types"

/** One category of the report catalogue (the route has no `:category` param, so the page gets it as a prop). */
const categoryPage = (category: ReportCategory) => {
  const Page = () => <ReportsHome category={category} />
  return () => Promise.resolve({ Component: Page })
}

/** The catalogue, then per category (behind its own permission) its card page and its reports, all from `catalog.ts`. */
export const reportRoutes: RouteObject[] = [
  { element: <RequirePermission perm={Object.values(P.reports)} />, children: [
    { path: "reports", lazy: lazyPage(() => import("./pages/ReportsHome")) },
    // An unknown report or category goes back to the catalogue.
    { path: "reports/*", element: <Navigate to="/reports" replace /> },
  ] },
  ...REPORT_CATEGORIES.map((category): RouteObject => ({
    element: <RequirePermission perm={P.reports[category]} />,
    children: [
      { path: `reports/category/${category}`, lazy: categoryPage(category) },
      ...REPORTS.filter((r) => r.category === category).map((r) => ({ path: `reports/${r.id}`, lazy: lazyPage(r.page) })),
    ],
  })),
]
