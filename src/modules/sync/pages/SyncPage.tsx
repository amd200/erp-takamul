import { useState, type ReactNode } from "react"
import { CloudOff, RefreshCw, RotateCw } from "lucide-react"
import { useTranslation } from "react-i18next"
import { DataTable, type Column } from "@/components/DataTable"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge, type StatusTone } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { formatDateTime, formatNumber } from "@/lib/format"
import { ApiError } from "@/shared/http/ApiError"
import { SyncErrorDialog } from "../components/SyncErrorDialog"
import { useRunSync, useSyncRuns, useSyncStatus } from "../queries"
import type { SyncRun } from "../types"

const TONES: Record<string, StatusTone> = { Succeeded: "success", SucceededWithSkippedRows: "warning", Running: "warning", Failed: "danger", Conflict: "danger", Interrupted: "danger", Cancelled: "neutral" }
const STATUSES = Object.keys(TONES)

// The server stores UTC times and may send them without a zone mark.
const utc = (v: string | null) => (v ? (/[zZ]|[+-]\d\d:\d\d$/.test(v) ? v : `${v}Z`) : null)

const CARD = "rounded-xl bg-card p-6 ring-1 ring-foreground/10"

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className={CARD}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  )
}

export default function SyncPage() {
  const { t, i18n } = useTranslation()
  const status = useSyncStatus()
  const runs = useSyncRuns()
  const run = useRunSync()
  const [viewing, setViewing] = useState<SyncRun | null>(null)
  const s = status.data
  const when = (v: string | null) => formatDateTime(utc(v), i18n.language)
  const running = !!s?.isRunning

  const columns: Column<SyncRun>[] = [
    { id: "started", header: t("sync.started"), cell: (r) => <span className="font-semibold">{when(r.startedUtc)}</span> },
    { id: "completed", header: t("sync.completed"), cell: (r) => <span className="text-muted-foreground">{r.completedUtc ? when(r.completedUtc) : "—"}</span> },
    { id: "status", header: t("common.status"), cell: (r) => <StatusBadge tone={TONES[r.status] ?? "neutral"}>{STATUSES.includes(r.status) ? t(`sync.statuses.${r.status}`) : r.status}</StatusBadge> },
    { id: "stage", header: t("sync.stage"), cell: (r) => <span className="text-muted-foreground">{r.position?.stage || "—"}</span> },
    { id: "error", header: t("sync.error"), cell: (r) => (r.errorMessage
      ? <button type="button" title={t("sync.viewError")} onClick={() => setViewing(r)} className="line-clamp-2 max-w-xs min-w-40 cursor-pointer text-start break-words text-destructive hover:underline">{r.errorMessage}</button>
      : <span className="text-faint">—</span>) },
  ]

  // 503 "no local device has reported yet" is a state of the system, not a failure of the page: the server's message explains it.
  const unavailable = status.error instanceof ApiError ? status.error.message : undefined
  const failed = status.isError

  return (
    <>
      <PageHeader title={t("sync.title")} description={t("sync.description")}
        actions={<Button size="lg" onClick={() => run.mutate()} disabled={run.isPending || running || failed}><RefreshCw className={run.isPending || running ? "animate-spin" : undefined} />{t("sync.run")}</Button>} />

      {failed ? (
        <div className={CARD}>
          <EmptyState icon={<CloudOff />} title={unavailable ?? t("common.loadFailed")} hint={t("sync.unavailableHint")}
            action={<Button variant="outline" onClick={() => status.refetch()}><RotateCw />{t("common.retry")}</Button>} />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("common.status")} value={status.isLoading ? "…" : <StatusBadge tone={running ? "warning" : "success"} className="text-sm">{t(running ? "sync.running" : "sync.idle")}</StatusBadge>} />
            <Stat label={t("sync.pending")} value={s ? formatNumber(s.pendingMessages) : "…"} hint={s?.oldestPendingUtc ? t("sync.oldestPending", { date: when(s.oldestPendingUtc) }) : undefined} />
            <Stat label={t("sync.lastSuccess")} value={<span className="text-base">{s ? (s.lastSuccessUtc ? when(s.lastSuccessUtc) : t("sync.never")) : "…"}</span>} />
            <Stat label={t("sync.positions")} value={s ? `${formatNumber(s.acknowledgedSequence)} / ${formatNumber(s.lastSequence)}` : "…"} hint={s ? t("sync.positionsHint", { received: formatNumber(s.receivedSequence) }) : undefined} />
          </div>

          <section className={CARD}>
            <h2 className="mb-4 text-[15px] font-semibold">{t("sync.history")}</h2>
            <DataTable rows={runs.data ?? []} loading={runs.isLoading} columns={columns} rowKey={(r) => r.runId} pageSize={10}
              empty={runs.isError
                ? <EmptyState icon={<RotateCw />} title={t("common.loadFailed")} hint={t("common.loadFailedHint")} action={<Button variant="outline" onClick={() => runs.refetch()}>{t("common.retry")}</Button>} />
                : <EmptyState icon={<RefreshCw />} title={t("sync.empty")} hint={t("sync.emptyHint")} />} />
          </section>
        </>
      )}
      <SyncErrorDialog run={viewing} onOpenChange={(o) => !o && setViewing(null)} />
    </>
  )
}
