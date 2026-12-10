import { Receipt } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { purchaseInvoices } from "../service"
import type { PurchaseInvoiceRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/**
 * Purchases by invoice number, laid out as in the current system. The server answers a bare list with no totals,
 * so only the number of invoices is shown above the table; the list is paged here.
 */
export default function PurchasesByInvoiceReport() {
  const { t, i18n } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const day = (v: string) => formatDay(v, i18n.language)
  const when = (v: string) => formatDateTime(v, i18n.language)
  const load = (a: Fiscal, s: Sort) => purchaseInvoices({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<PurchaseInvoiceRow, { rows: PurchaseInvoiceRow[]; all: PurchaseInvoiceRow[] }>
      id="purchases-by-invoice" title={t("reports.purchases_by_invoice")} withFiscal
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all, page, size), all }
      }}
      readAll={async (a, s) => load(a, s)}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.length} rowKey={(r) => r.orderNumber}
      cards={(r) => [{ title: t("reports.total_invoices"), value: (r?.all.length ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" }]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{when(r.date)}</span> },
        { id: "orderNumber", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.orderNumber}</span> },
        ...(!exempt ? [
          { id: "subTotal", header: t("reports.total_purchases_excl_tax"), cell: (r: PurchaseInvoiceRow) => <span className="text-sm font-medium">{money(r.subTotal)}</span> },
        ] : []),
        { id: "grandTotal", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.grandTotal)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => when(r.date) },
        { header: t("reports.invoice_number"), value: (r) => r.orderNumber },
        ...(!exempt ? [{ header: t("reports.total_purchases_excl_tax"), value: (r: PurchaseInvoiceRow) => money(r.subTotal) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.grandTotal) },
      ]} />
  )
}
