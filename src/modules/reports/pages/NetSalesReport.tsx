import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { BarChart3, DollarSign, RotateCcw, Search } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import type { Column } from "@/components/DataTable"
import { EmptyState } from "@/components/EmptyState"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { netSales, netSalesAll } from "../service"
import type { NetSalesRow } from "../types"
import { excelReport, money, pdfReport, printReport, type ReportOutput } from "../output"
import { ReportCard, ReportFilterCard, ReportHeader, ReportSummary } from "../components/ModernReport"
import type { SummaryCard } from "../components/SummaryCards"
import { ReportTable } from "../components/ReportTable"
import { reportKeys } from "../keys"
import { useReportExport } from "../useReportExport"

type DocType = "all" | "Sales" | "SalesReturn"
const day = (d: Date) => d.toLocaleDateString("en-CA")
const initial = () => { const now = new Date(); return { from: day(new Date(now.getFullYear(), now.getMonth(), 1)), to: day(now), type: "all" as DocType } }

/** Sales net of returns, listing both kinds of document, laid out as in the current system. The server pages and sorts. */
export default function NetSalesReport() {
  const { t, i18n } = useTranslation()
  const size = Number(useAppSettings().generalTab?.rowsPerPage) || 10
  const [filters, setFilters] = useState(initial)
  const [params, setParams] = useState<ReturnType<typeof initial> | null>(null)
  const [sort, setSort] = useState<{ key?: string; desc: boolean }>({ key: "date", desc: true })
  const [page, setPage] = useState(0)
  const [error, setError] = useState("")
  const { busy, withAll } = useReportExport()
  const query = () => ({ BranchId: currentBranchId(), From: params!.from, To: params!.to, Type: params!.type === "all" ? undefined : params!.type, SortBy: sort.key, SortDescending: sort.desc })
  const { data, isFetching, isError } = useQuery({ queryKey: reportKeys.report("net-sales", params, sort, page, size), queryFn: () => netSales({ ...query(), Page: page + 1, PageSize: size }), enabled: !!params, placeholderData: (p) => p })
  const rows = params ? data?.items ?? [] : []
  const sar = t("reports.sar")
  const typeLabel = (v?: string) => (v === "Sales" ? t("reports.sales_invoice") : v === "SalesReturn" ? t("reports.sales_return") : t("reports.all_documents"))

  const cards: SummaryCard[] = [
    { title: t("reports.total_sales"), value: money(data?.totalSales), suffix: sar, icon: DollarSign, color: "teal" },
    { title: t("reports.total_returns"), value: money(data?.totalReturns), suffix: sar, icon: RotateCcw, color: "red" },
    { title: t("reports.net_sales"), value: money(data?.netSales), suffix: sar, icon: BarChart3, color: (data?.netSales ?? 0) < 0 ? "red" : "green", main: true },
  ]

  const title = t("reports.net_sales_report")
  const columnsOut: ReportOutput<NetSalesRow>["columns"] = [
    { header: t("reports.serial"), value: (_, i) => i + 1 },
    { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
    { header: t("reports.invoice_number"), value: (r) => r.number },
    { header: t("reports.document_type"), value: (r) => typeLabel(r.type) },
    { header: t("reports.grand_total"), value: (r) => money(r.grandTotal) },
  ]
  const exportWith = (fn: (o: ReportOutput<NetSalesRow>) => unknown) => () => {
    if (!params || !rows.length) return
    return withAll(() => netSalesAll(query()), (all) =>
      fn({ title, cards, filters: `${t("reports.from")}: ${formatDay(params.from, i18n.language)} | ${t("reports.to")}: ${formatDay(params.to, i18n.language)} | ${typeLabel(params.type)}`, columns: columnsOut, rows: all }))
  }

  const search = () => {
    if (!filters.from || !filters.to || filters.from > filters.to) return setError(t("reports.invalid_range"))
    setError(""); setPage(0); setParams(filters)
  }
  const columns: Column<NetSalesRow>[] = [
    { id: "date", sortable: true, header: t("reports.date"), cell: (r) => <span className="text-sm">{formatDateTime(r.date, i18n.language)}</span> },
    { id: "number", sortable: true, header: t("reports.invoice_number"), cell: (r) => <span dir="ltr" className="text-sm font-bold">{r.number}</span> },
    { id: "type", header: t("reports.document_type"), cell: (r) => <span className={`text-sm font-medium ${r.type === "SalesReturn" ? "text-red-500" : "text-primary"}`}>{typeLabel(r.type)}</span> },
    { id: "grandTotal", sortable: true, header: t("reports.grand_total"), cell: (r) => <span dir="ltr" className={`text-sm font-bold ${r.type === "SalesReturn" ? "text-red-500" : ""}`}>{r.type === "SalesReturn" ? "-" : ""}{money(r.grandTotal)}</span> },
  ]

  const reset = () => { setFilters(initial()); setParams(null); setPage(0); setError("") }
  // The shared filter card without a fiscal year; the document type sits behind the dates, as before.
  const card = {
    filters: { fiscalYear: "", fiscalQuarter: "", from: filters.from, to: filters.to },
    set: (patch: { from?: string; to?: string }) => setFilters((p) => ({ ...p, ...patch })),
    setYear: () => {}, setQuarter: () => {}, search, clear: reset,
  }
  const typeFilter = (
    <div className="flex flex-col gap-2">
      <Label className="text-xs font-medium text-muted-foreground">{t("reports.document_type")}</Label>
      <Select value={filters.type} onValueChange={(v) => setFilters((p) => ({ ...p, type: v as DocType }))}>
        <SelectTrigger className="h-10! w-full"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">{typeLabel()}</SelectItem><SelectItem value="Sales">{typeLabel("Sales")}</SelectItem><SelectItem value="SalesReturn">{typeLabel("SalesReturn")}</SelectItem></SelectContent>
      </Select>
    </div>
  )

  return (
    <>
      <ReportHeader id="net-sales" title={title} onPrint={exportWith(printReport)} onExcel={exportWith(excelReport)} pdfBusy={busy} onPdf={exportWith(pdfReport)} disabled={!rows.length} />
      <ReportFilterCard f={card} after={typeFilter} loading={isFetching} />
      {(error || isError) && <p role="alert" className="text-sm text-destructive">{error || t("common.loadFailed")}</p>}
      {!params ? (
        <ReportCard><EmptyState icon={<Search />} title={t("reports.click_search_to_view")} /></ReportCard>
      ) : (
        <>
          {data ? <ReportSummary cards={cards} /> : isFetching && <div className="h-24 animate-pulse rounded-xl bg-muted" />}
          <ReportCard>
            {data && <p className="mb-3 text-sm text-muted-foreground">{t("reports.total_invoices")}: {data.totalCount}</p>}
            <ReportTable rows={rows} columns={columns} loading={isFetching} searched rowKey={(r) => `${r.type}-${r.id}`} pageSize={size}
              server={{ total: data?.totalCount ?? 0, page, pageSize: size, onPage: setPage, sort: { key: sort.key, desc: sort.desc, onSort: (key, desc) => { setSort({ key, desc }); setPage(0) } } }} />
          </ReportCard>
        </>
      )}
    </>
  )
}
