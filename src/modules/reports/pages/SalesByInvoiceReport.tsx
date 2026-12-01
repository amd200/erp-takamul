import { CreditCard, DollarSign, FileText, Percent, Receipt, TrendingUp, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { salesInvoices } from "../service"
import type { SalesInvoiceRow } from "../types"
import { dayText, money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** Sales by invoice number, laid out as in the current system. */
export default function SalesByInvoiceReport() {
  const { t } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  return (
    <PagedReport<SalesInvoiceRow, Awaited<ReturnType<typeof salesInvoices>>>
      id="sales-by-invoice" title={t("reports.sales_by_invoice")} icon={FileText} withFiscal
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={(a, page, size) => salesInvoices({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.invoiceNumber}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.totals.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        ...(!exempt ? [
          { title: t("reports.total_sales_excl_tax"), value: money(r?.totals.totalSubTotal), suffix: sar, icon: TrendingUp, color: "orange" as const },
        ] : []),
        { title: t("reports.total_discount"), value: money(r?.totals.totalDiscount), suffix: sar, icon: Percent, color: "purple" },
        { title: t("reports.grand_total_with_tax"), value: money(r?.totals.finalTotal), suffix: sar, icon: DollarSign, color: "teal" },
        { title: t("reports.total_paid"), value: money(r?.totals.totalPaid), suffix: sar, icon: Wallet, color: "green" },
        { title: t("reports.total_remaining"), value: money(r?.totals.totalRemaining), suffix: sar, icon: CreditCard, color: "red" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{dayText(r.invoiceDate)}</span> },
        { id: "number", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.invoiceNumber}</span> },
        ...(!exempt ? [
          { id: "sub", header: t("reports.total_sales_excl_tax"), cell: (r: SalesInvoiceRow) => <span className="text-sm font-medium">{money(r.subTotal)}</span> },
          { id: "tax", header: t("reports.tax"), cell: (r: SalesInvoiceRow) => <span className="text-sm">{money(r.taxAmount)}</span> },
        ] : []),
        { id: "total", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.grandTotal)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => dayText(r.invoiceDate) },
        { header: t("reports.invoice_number"), value: (r) => r.invoiceNumber },
        ...(!exempt ? [{ header: t("reports.total_sales_excl_tax"), value: (r: SalesInvoiceRow) => money(r.subTotal) }, { header: t("reports.tax"), value: (r: SalesInvoiceRow) => money(r.taxAmount) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.grandTotal) },
      ]} />
  )
}
