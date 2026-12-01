import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { BarChart3, DollarSign, FileText, RotateCcw, Search } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import type { Column } from "@/components/DataTable"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { netSales } from "../service"
import type { NetSalesRow } from "../types"
import { excelReport, money, pdfReport, printReport, type ReportOutput } from "../output"
import { ReportShell } from "../components/ReportShell"
import { SummaryCards, type SummaryCard } from "../components/SummaryCards"
import { ReportTable } from "../components/ReportTable"
import { reportKeys } from "../keys"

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
  const [busy, setBusy] = useState(false)
  const query = (Page: number, PageSize: number) => netSales({ BranchId: currentBranchId(), From: params!.from, To: params!.to, Type: params!.type === "all" ? undefined : params!.type, Page, PageSize, SortBy: sort.key, SortDescending: sort.desc })
  const { data, isFetching, isError } = useQuery({ queryKey: reportKeys.report("net-sales", params, sort, page, size), queryFn: () => query(page + 1, size), enabled: !!params, placeholderData: (p) => p })
  const rows = params ? data?.items ?? [] : []
  const sar = t("reports.sar")
  const typeLabel = (v?: string) => (v === "Sales" ? t("reports.sales_invoice") : v === "SalesReturn" ? t("reports.sales_return") : t("reports.all_documents"))

  const cards: SummaryCard[] = [
    { title: t("reports.total_sales"), value: money(data?.totalSales), suffix: sar, icon: DollarSign, color: "teal" },
    { title: t("reports.total_returns"), value: money(data?.totalReturns), suffix: sar, icon: RotateCcw, color: "red" },
    { title: t("reports.net_sales"), value: money(data?.netSales), suffix: sar, icon: BarChart3, color: (data?.netSales ?? 0) < 0 ? "red" : "green" },
  ]

  const title = t("reports.net_sales_report")
  const columnsOut: ReportOutput<NetSalesRow>["columns"] = [
    { header: t("reports.serial"), value: (_, i) => i + 1 },
    { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
    { header: t("reports.invoice_number"), value: (r) => r.number },
    { header: t("reports.document_type"), value: (r) => typeLabel(r.type) },
    { header: t("reports.grand_total"), value: (r) => money(r.grandTotal) },
  ]
  const exportWith = (fn: (o: ReportOutput<NetSalesRow>) => unknown) => async () => {
    if (!params || !rows.length) return
    setBusy(true)
    try {
      const all: NetSalesRow[] = []
      for (let p = 1; p <= 50; p++) { const r = await query(p, 200); all.push(...r.items); if (!r.items.length || all.length >= r.totalCount) break }
      await fn({ title, cards, filters: `${t("reports.from")}: ${formatDay(params.from, i18n.language)} | ${t("reports.to")}: ${formatDay(params.to, i18n.language)} | ${typeLabel(params.type)}`, columns: columnsOut, rows: all })
    } catch { setError(t("reports.export_failed")) } finally { setBusy(false) }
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

  return (
    <ReportShell title={title} icon={FileText} onPrint={exportWith(printReport)} onExcel={exportWith(excelReport)} pdfBusy={busy} onPdf={exportWith(pdfReport)}>
      <SummaryCards cards={cards} />
      <form onSubmit={(e) => { e.preventDefault(); search() }} className="grid grid-cols-1 items-end gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:p-5 dark:border-border dark:bg-slate-900/40">
        <div className="grid min-w-0 gap-2"><Label className="text-xs font-semibold text-slate-500">{t("reports.from_date")}</Label><DatePicker className="h-11" value={filters.from} onChange={(v) => setFilters((p) => ({ ...p, from: v }))} /></div>
        <div className="grid min-w-0 gap-2"><Label className="text-xs font-semibold text-slate-500">{t("reports.to_date")}</Label><DatePicker className="h-11" value={filters.to} onChange={(v) => setFilters((p) => ({ ...p, to: v }))} /></div>
        <div className="grid min-w-0 gap-2">
          <Label className="text-xs font-semibold text-slate-500">{t("reports.document_type")}</Label>
          <Select value={filters.type} onValueChange={(v) => setFilters((p) => ({ ...p, type: v as DocType }))}>
            <SelectTrigger className="h-11! w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{typeLabel()}</SelectItem><SelectItem value="Sales">{typeLabel("Sales")}</SelectItem><SelectItem value="SalesReturn">{typeLabel("SalesReturn")}</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={isFetching} className="h-11 flex-1 gap-2 rounded-lg px-6 font-semibold lg:min-w-32 lg:flex-none"><Search size={16} />{isFetching ? t("reports.loading") : t("reports.search")}</Button>
          <Button type="button" variant="outline" aria-label={t("reports.reset")} className="h-11 w-11 p-0" onClick={() => { setFilters(initial()); setParams(null); setPage(0); setError("") }}><RotateCcw size={16} /></Button>
        </div>
      </form>
      {(error || isError) && <p role="alert" className="text-sm text-red-600">{error || t("common.loadFailed")}</p>}
      {params && data && <p className="text-sm text-muted-foreground">{t("reports.total_invoices")}: {data.totalCount}</p>}
      <ReportTable rows={rows} columns={columns} loading={isFetching} searched={!!params} rowKey={(r) => `${r.type}-${r.id}`} pageSize={size}
        server={{ total: params ? data?.totalCount ?? 0 : 0, page, pageSize: size, onPage: setPage, sort: { key: sort.key, desc: sort.desc, onSort: (key, desc) => { setSort({ key, desc }); setPage(0) } } }} />
    </ReportShell>
  )
}
