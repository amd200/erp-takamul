import { CreditCard, DollarSign, Percent, Receipt, TrendingUp, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { salesInvoices } from "../service"
import type { SalesInvoiceRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** Sales by invoice number, laid out as in the current system. The server sends every row (`data`) with its totals; they are paged here. */
export default function SalesByInvoiceReport() {
  const { t, i18n } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  const day = (v: string) => formatDay(v, i18n.language)
  const when = (v: string) => formatDateTime(v, i18n.language)
  const load = (a: Fiscal, s: Sort) => salesInvoices({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<SalesInvoiceRow, { rows: SalesInvoiceRow[]; all: Awaited<ReturnType<typeof salesInvoices>> }>
      id="sales-by-invoice" title={t("reports.sales_by_invoice")} withFiscal
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.data, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).data}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.totalCount} rowKey={(r) => r.orderNumber}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.all.totals.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        ...(!exempt ? [
          { title: t("reports.total_sales_excl_tax"), value: money(r?.all.totals.totalSubTotal), suffix: sar, icon: TrendingUp, color: "orange" as const },
        ] : []),
        { title: t("reports.total_discount"), value: money(r?.all.totals.totalDiscount), suffix: sar, icon: Percent, color: "purple" },
        { title: t("reports.grand_total_with_tax"), value: money(r?.all.totals.finalTotal), suffix: sar, icon: DollarSign, color: "teal", main: true },
        { title: t("reports.total_paid"), value: money(r?.all.totals.totalPaid), suffix: sar, icon: Wallet, color: "green" },
        { title: t("reports.total_remaining"), value: money(r?.all.totals.totalRemaining), suffix: sar, icon: CreditCard, color: "red" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{when(r.date)}</span> },
        { id: "orderNumber", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.orderNumber}</span> },
        ...(!exempt ? [
          { id: "subTotal", header: t("reports.total_sales_excl_tax"), cell: (r: SalesInvoiceRow) => <span className="text-sm font-medium">{money(r.subTotal)}</span> },
        ] : []),
        { id: "grandTotal", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.grandTotal)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => when(r.date) },
        { header: t("reports.invoice_number"), value: (r) => r.orderNumber },
        ...(!exempt ? [{ header: t("reports.total_sales_excl_tax"), value: (r: SalesInvoiceRow) => money(r.subTotal) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.grandTotal) },
      ]} />
  )
}
