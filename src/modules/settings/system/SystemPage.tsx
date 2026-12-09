import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, Navigate, useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useCan } from "@/shared/permissions/usePermission"
import { useAppSettings } from "../queries"
import { settingsKeys } from "../keys"
import { SYSTEM_TABS } from "./tabs"

/** The system (site) settings page, in the erpv2-modern structure: a header, a sticky section menu beside the chosen box. */
export default function SystemPage() {
  const { t } = useTranslation()
  const { section: id } = useParams()
  const [q, setQ] = useState("")
  const can = useCan()
  const qc = useQueryClient()
  // A form saves whole groups, so it starts from what the server holds now, not from a cached copy.
  useEffect(() => { qc.invalidateQueries({ queryKey: settingsKeys.all }) }, [qc])
  const settings = useAppSettings()
  const tabs = SYSTEM_TABS.filter((x) => x.id !== "zatca" || settings.taxSetting?.taxSetting === "SecondStage")
  const tab = tabs.find((x) => x.id === id)
  if (!tab) return <Navigate to={`/settings/system/${tabs[0].id}`} replace />

  const shown = tabs.filter((s) => s.id === tab.id || t(`settings.s.${s.id}`).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-faint">{t("nav.home")} / {t("nav.settings")}</div>
          <h1 className="mt-0.5 text-[22px] font-bold text-balance">{t("nav.siteSettings")}</h1>
        </div>
        <Button asChild variant="outline"><Link to="/">{t("sales.cancelBack")}<ArrowLeft size={16} /></Link></Button>
      </div>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <Card size="sm" className="gap-2">
            <CardContent className="flex flex-col gap-2">
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("common.search")} aria-label={t("common.search")} className="h-10 ps-9" />
              </div>
              <nav aria-label={t("nav.settings")} className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin] lg:max-h-[calc(100vh-14rem)] lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0">
                {shown.map((s) => {
                  const Icon = s.icon
                  return (
                    <NavLink key={s.id} to={`/settings/system/${s.id}`}
                      className={({ isActive }) => cn("flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm whitespace-nowrap transition-colors lg:w-full",
                        isActive ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                      <Icon size={16} className="shrink-0" />
                      <span>{t(`settings.s.${s.id}`)}</span>
                    </NavLink>
                  )
                })}
              </nav>
            </CardContent>
          </Card>
        </aside>
        <div className="min-w-0"><tab.Body key={tab.id} readOnly={!can(tab.perm)} /></div>
      </div>
    </div>
  )
}
