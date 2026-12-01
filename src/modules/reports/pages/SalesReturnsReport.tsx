import { Receipt, RotateCcw } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { salesReturns } from "../service"
import type { SalesReturnRow } from "../types"
import { dayText, money } from "../output"
import { PagedReport, slice } from "../components/PagedReport"

/** The sales returns between two dates, laid out as in the current system. The server sends them in one list; they are paged here. */
export default function SalesReturnsReport() {
  const { t } = useTranslation()
  return (
    <PagedReport<SalesReturnRow, { rows: SalesReturnRow[]; all: Awaited<ReturnType<typeof salesReturns>> }>
      id="sales-returns" title={t("reports.sales_returns_report")} icon={RotateCcw}
      filterText={(a) => `${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={async (a, page, size) => {
        const all = await salesReturns({ BranchId: currentBranchId(), From: a.from, To: a.to })
        return { rows: slice(all.items, page, size), all }
      }}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.totalCount} rowKey={(r) => r.returnInvoiceNumber}
      cards={(r) => [
        { title: t("reports.total_returns"), value: money(r?.all.totalReturnAmount), suffix: t("reports.sar"), color: "red", icon: RotateCcw },
        { title: t("reports.total_invoices"), value: (r?.all.totalCount ?? 0).toLocaleString("en-US"), color: "blue", icon: Receipt },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{dayText(r.returnDate)}</span> },
        { id: "number", header: t("reports.return_number"), cell: (r) => <span dir="ltr" className="text-sm font-bold">{r.returnInvoiceNumber}</span> },
        { id: "invoice", header: t("reports.sales_invoice_number"), cell: (r) => <span dir="ltr" className="text-sm font-bold">{r.originalInvoiceNumber}</span> },
        { id: "customer", header: t("reports.customer_name"), cell: (r) => r.customerName },
        { id: "total", header: t("reports.total_amount"), cell: (r) => <span dir="ltr" className="text-sm font-bold text-primary">{money(r.returnTotal)}</span> },
        { id: "reason", header: t("reports.reason"), cell: (r) => r.reason },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => dayText(r.returnDate) },
        { header: t("reports.return_number"), value: (r) => r.returnInvoiceNumber },
        { header: t("reports.sales_invoice_number"), value: (r) => r.originalInvoiceNumber },
        { header: t("reports.customer_name"), value: (r) => r.customerName },
        { header: t("reports.total_amount"), value: (r) => money(r.returnTotal) },
        { header: t("reports.reason"), value: (r) => r.reason },
      ]} />
  )
}
