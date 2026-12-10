import { FileDown, Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatClock } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { shiftsApi } from "@/modules/shifts/service"
import { useShiftReportOutput } from "@/modules/shifts/print/useShiftReportOutput"
import type { Shift } from "@/modules/shifts/types"
import { money } from "../output"
import { PagedReport, slice } from "../components/PagedReport"


/** Every shift with its times, user, status and net total, and a button that downloads one shift's PDF report. The server pages the list. */
export default function ShiftsReport() {
  const { t, i18n } = useTranslation()
  const output = useShiftReportOutput()
  const busyId = output.isPending ? (output.variables?.id ?? null) : null
  const download = (id: number) => output.mutate({ id, as: "pdf" })
  const status = (r: Shift) => (r.status === "Open" ? t("reports.shift_status_open") : t("reports.shift_status_closed"))
  return (
    <PagedReport<Shift, { rows: Shift[]; total: number }>
      id="shifts" title={t("reports.shifts_report")} dates={false}
      filterText={() => t("reports.all_shifts")}
      read={async (_, page, size) => { const all = (await shiftsApi.list()).data; return { rows: slice(all, page, size), total: all.length } }}
      readAll={async () => (await shiftsApi.list()).data}
      rowsOf={(r) => r.rows} totalOf={(r) => r.total} rowKey={(r) => r.id}
      cards={() => []}
      columns={[
        { id: "id", header: t("reports.shift_id"), cell: (r) => <span className="font-bold">{r.id}</span> },
        { id: "open", header: t("reports.open_time"), cell: (r) => formatClock(r.startTime, i18n.language) || "---" },
        { id: "close", header: t("reports.close_time"), cell: (r) => <span className={!r.endTime ? "font-medium text-blue-500" : ""}>{formatClock(r.endTime, i18n.language) || "---"}</span> },
        { id: "user", header: t("reports.user"), cell: (r) => r.employeeName },
        { id: "status", header: t("reports.status"), cell: (r) => <span className={r.status === "Open" ? "font-medium text-blue-500" : ""}>{status(r)}</span> },
        { id: "total", header: t("reports.total"), cell: (r) => <span className="font-bold text-primary">{money(r.netTotal)}</span> },
        { id: "actions", header: t("reports.actions"), cell: (r) => (
          <Button type="button" variant="ghost" size="icon" className="size-8 rounded-full text-primary" disabled={busyId !== null} title={t("reports.download_shift_report_pdf")} aria-label={`${t("reports.download_shift_report_pdf")} #${r.id}`} onClick={() => download(r.id)}>
            {busyId === r.id ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
          </Button>
        ) },
      ]}
      outColumns={[
        { header: t("reports.shift_id"), value: (r) => r.id },
        { header: t("reports.open_time"), value: (r) => formatClock(r.startTime, i18n.language) || "---" },
        { header: t("reports.close_time"), value: (r) => formatClock(r.endTime, i18n.language) || "---" },
        { header: t("reports.user"), value: (r) => r.employeeName },
        { header: t("reports.status"), value: (r) => status(r) },
        { header: t("reports.total"), value: (r) => money(r.netTotal) },
      ]} />
  )
}
