import { DollarSign, Percent, Receipt, TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { dailySales } from "../service"
import type { DailySalesRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** Sales totals by day, laid out as in the current system. The server sends every day (`data`) with its totals; they are paged here. */
export default function SalesByDayReport() {
  const { t, i18n } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  const load = (a: Fiscal, s: Sort) => dailySales({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<DailySalesRow, { rows: DailySalesRow[]; all: Awaited<ReturnType<typeof dailySales>> }>
      id="sales-by-day" title={t("reports.sales_by_day")} withFiscal defaultSort={{ key: "date", desc: true }}
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.data, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).data}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.totalCount} rowKey={(r) => r.date}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.all.totals.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        ...(!exempt ? [
          { title: t("reports.total_sales_excl_tax"), value: money(r?.all.totals.totalSales), suffix: sar, icon: TrendingUp, color: "orange" as const },
          { title: t("reports.total_tax"), value: money(r?.all.totals.totalTax), suffix: sar, icon: Receipt, color: "blue" as const },
        ] : []),
        { title: t("reports.total_discount"), value: money(r?.all.totals.totalDiscount), suffix: sar, icon: Percent, color: "purple" },
        { title: t("reports.grand_total_with_tax"), value: money(r?.all.totals.netSales), suffix: sar, icon: DollarSign, color: "teal", main: true },
      ]}
      columns={[
        { id: "date", sortable: true, header: t("reports.date"), cell: (r) => <span className="text-sm font-bold">{formatDateTime(r.date, i18n.language)}</span> },
        ...(!exempt ? [
          { id: "totalSales", sortable: true, header: t("reports.total_sales_excl_tax"), cell: (r: DailySalesRow) => <span className="text-sm font-medium">{money(r.totalSales)}</span> },
          { id: "totalTax", sortable: true, header: t("reports.total_tax"), cell: (r: DailySalesRow) => <span className="text-sm">{money(r.totalTax)}</span> },
        ] : []),
        { id: "netSales", sortable: true, header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.netSales)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
        ...(!exempt ? [{ header: t("reports.total_sales_excl_tax"), value: (r: DailySalesRow) => money(r.totalSales) }, { header: t("reports.total_tax"), value: (r: DailySalesRow) => money(r.totalTax) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.netSales) },
      ]} />
  )
}
