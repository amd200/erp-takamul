import { DollarSign, FileText, Receipt, TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { purchaseInvoices } from "../service"
import type { PurchaseInvoiceRow } from "../types"
import { dayText, money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** Purchases by invoice number, laid out as in the current system. */
export default function PurchasesByInvoiceReport() {
  const { t } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  return (
    <PagedReport<PurchaseInvoiceRow, Awaited<ReturnType<typeof purchaseInvoices>>>
      id="purchases-by-invoice" title={t("reports.purchases_by_invoice")} icon={FileText} withFiscal
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={(a, page, size) => purchaseInvoices({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.invoiceNumber}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.totals.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        ...(!exempt ? [
          { title: t("reports.total_purchases_excl_tax"), value: money(r?.totals.totalSubTotal), suffix: sar, icon: TrendingUp, color: "orange" as const },
        ] : []),
        { title: t("reports.grand_total_with_tax"), value: money(r?.totals.grandTotal), suffix: sar, icon: DollarSign, color: "teal" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{dayText(r.invoiceDate)}</span> },
        { id: "number", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.invoiceNumber}</span> },
        ...(!exempt ? [
          { id: "sub", header: t("reports.total_purchases_excl_tax"), cell: (r: PurchaseInvoiceRow) => <span className="text-sm font-medium">{money(r.subTotal)}</span> },
        ] : []),
        { id: "total", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.grandTotal)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => dayText(r.invoiceDate) },
        { header: t("reports.invoice_number"), value: (r) => r.invoiceNumber },
        ...(!exempt ? [{ header: t("reports.total_purchases_excl_tax"), value: (r: PurchaseInvoiceRow) => money(r.subTotal) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.grandTotal) },
      ]} />
  )
}
