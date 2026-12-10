import { DollarSign, Percent, Receipt, TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { dailyPurchases } from "../service"
import type { DailyPurchaseRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** Purchases totals by day, laid out as in the current system. The server sends no tax figure, so none is shown. */
export default function PurchasesByDayReport() {
  const { t, i18n } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  const load = (a: Fiscal, s: Sort) => dailyPurchases({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<DailyPurchaseRow, { rows: DailyPurchaseRow[]; all: Awaited<ReturnType<typeof dailyPurchases>> }>
      id="purchases-by-day" title={t("reports.purchases_by_day")} withFiscal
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
          { title: t("reports.total_purchases_excl_tax"), value: money(r?.all.totals.totalPurchases), suffix: sar, icon: TrendingUp, color: "orange" as const },
        ] : []),
        { title: t("reports.total_discount"), value: money(r?.all.totals.totalDiscount), suffix: sar, icon: Percent, color: "purple" },
        { title: t("reports.grand_total_with_tax"), value: money(r?.all.totals.netPurchases), suffix: sar, icon: DollarSign, color: "teal", main: true },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm font-bold">{formatDateTime(r.date, i18n.language)}</span> },
        ...(!exempt ? [
          { id: "purchases", header: t("reports.total_purchases_excl_tax"), cell: (r: DailyPurchaseRow) => <span className="text-sm font-medium">{money(r.totalPurchases)}</span> },
        ] : []),
        { id: "net", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.netPurchases)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
        ...(!exempt ? [{ header: t("reports.total_purchases_excl_tax"), value: (r: DailyPurchaseRow) => money(r.totalPurchases) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.netPurchases) },
      ]} />
  )
}
