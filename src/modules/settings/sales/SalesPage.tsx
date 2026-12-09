import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, Navigate, useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useCan } from "@/shared/permissions/usePermission"
import { settingsKeys } from "../keys"
import { SALES_TABS } from "./tabs"

/** The sales settings page, laid out as in the current system: tabs across the top of one card. */
export default function SalesPage() {
  const { t } = useTranslation()
  const { section: id } = useParams()
  const can = useCan()
  const qc = useQueryClient()
  // A form saves whole groups, so it starts from what the server holds now, not from a cached copy.
  useEffect(() => { qc.invalidateQueries({ queryKey: settingsKeys.all }) }, [qc])
  const tab = SALES_TABS.find((x) => x.id === id)
  if (!tab) return <Navigate to={`/settings/sales/${SALES_TABS[0].id}`} replace />

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">{t("nav.home")}</Link>
        <span>/</span>
        <Link to="/settings/system" className="hover:text-primary">{t("nav.settings")}</Link>
        <span>/</span>
        <span className="text-foreground">{t("settings.salesTitle")}</span>
      </div>
      <Card>
        <CardHeader className="max-md:flex max-md:flex-col">
          <CardTitle>{t("settings.salesTitle")}</CardTitle>
          <CardDescription>{t("settings.requiredNote")}</CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="min-w-0 rounded-2xl border border-border bg-muted/35 p-1.5 sm:p-2">
              <nav aria-label={t("nav.settings")} className="grid w-full grid-cols-2 items-stretch justify-start gap-2 sm:flex sm:flex-wrap">
                {SALES_TABS.map((s) => {
                  const Icon = s.icon
                  return (
                    <NavLink key={s.id} to={`/settings/sales/${s.id}`}
                      className={({ isActive }) => cn("group/tab flex h-auto min-h-12 min-w-0 max-w-full flex-none items-center justify-start gap-1.5 rounded-lg border border-transparent px-2.5 py-2.5 text-start text-xs whitespace-normal transition-colors sm:min-h-11 sm:gap-2 sm:rounded-xl sm:px-4 sm:text-sm max-sm:border-border max-sm:bg-background/50",
                        isActive ? "bg-background/80 font-medium text-success max-sm:border-green-500/40 max-sm:bg-green-50 dark:text-green-400" : "text-[var(--text-muted)] hover:bg-background/60 hover:text-foreground")}>
                      <Icon aria-hidden="true" className="size-4 shrink-0 opacity-65 group-[.active]/tab:opacity-100" />
                      <span className="min-w-0 break-words leading-5">{t(`settings.s.${s.id}`)}</span>
                    </NavLink>
                  )
                })}
              </nav>
            </div>
            <div className="min-w-0"><tab.Body key={tab.id} readOnly={!can(tab.perm)} /></div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
