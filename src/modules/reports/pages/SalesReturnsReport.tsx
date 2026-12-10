import { Receipt, RotateCcw } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { salesReturns, salesReturnsAll } from "../service"
import type { SalesReturnRow } from "../types"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** The sales returns between two dates, laid out as in the current system. The server pages and sorts. */
export default function SalesReturnsReport() {
  const { t, i18n } = useTranslation()
  const day = (v: string) => formatDay(v, i18n.language)
  const when = (v: string) => formatDateTime(v, i18n.language)
  return (
    <PagedReport<SalesReturnRow, Awaited<ReturnType<typeof salesReturns>>>
      id="sales-returns" title={t("reports.sales_returns_report")}
      filterText={(a) => `${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={(a, page, size, s) => salesReturns({ branchid: currentBranchId(), From: a.from, To: a.to, Page: page, PageSize: size, SortBy: s.key, SortDescending: s.desc })}
      readAll={(a, s) => salesReturnsAll({ branchid: currentBranchId(), From: a.from, To: a.to, SortBy: s.key, SortDescending: s.desc })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.returnId}
      cards={(r) => [
        { title: t("reports.total_returns"), value: money(r?.totalGrand), suffix: t("reports.sar"), color: "red", icon: RotateCcw },
        { title: t("reports.total_invoices"), value: (r?.totalInvoices ?? 0).toLocaleString("en-US"), color: "blue", icon: Receipt },
      ]}
      columns={[
        { id: "returnDate", header: t("reports.date"), cell: (r) => <span className="text-sm">{when(r.returnDate)}</span> },
        { id: "returnNumber", header: t("reports.return_number"), cell: (r) => <span dir="ltr" className="text-sm font-bold">{r.returnNumber}</span> },
        { id: "salesOrderNumber", header: t("reports.sales_invoice_number"), cell: (r) => <span dir="ltr" className="text-sm font-bold">{r.salesOrderNumber}</span> },
        { id: "customerName", header: t("reports.customer_name"), cell: (r) => r.customerName },
        { id: "grandTotal", header: t("reports.total_amount"), cell: (r) => <span dir="ltr" className="text-sm font-bold text-primary">{money(r.grandTotal)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => when(r.returnDate) },
        { header: t("reports.return_number"), value: (r) => r.returnNumber },
        { header: t("reports.sales_invoice_number"), value: (r) => r.salesOrderNumber },
        { header: t("reports.customer_name"), value: (r) => r.customerName },
        { header: t("reports.total_amount"), value: (r) => money(r.grandTotal) },
      ]} />
  )
}
