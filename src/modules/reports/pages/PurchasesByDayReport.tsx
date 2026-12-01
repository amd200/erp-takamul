import { Calendar, DollarSign, Percent, Receipt, TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { useAppSettings } from "@/modules/settings"
import { dailyPurchases } from "../service"
import type { DailyPurchaseRow } from "../types"
import { dayText, money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** Purchases totals by day, laid out as in the current system. The server sends no tax figure, so none is shown. */
export default function PurchasesByDayReport() {
  const { t } = useTranslation()
  const exempt = useAppSettings().taxSetting?.taxSetting === "Exempt"
  const sar = t("reports.sar")
  return (
    <PagedReport<DailyPurchaseRow, Awaited<ReturnType<typeof dailyPurchases>>>
      id="purchases-by-day" title={t("reports.purchases_by_day")} icon={Calendar} withFiscal
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={(a, page, size) => dailyPurchases({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.date}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.totals.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        ...(!exempt ? [
          { title: t("reports.total_purchases_excl_tax"), value: money(r?.totals.totalPurchases), suffix: sar, icon: TrendingUp, color: "orange" as const },
        ] : []),
        { title: t("reports.total_discount"), value: money(r?.totals.totalDiscount), suffix: sar, icon: Percent, color: "purple" },
        { title: t("reports.grand_total_with_tax"), value: money(r?.totals.netPurchases), suffix: sar, icon: DollarSign, color: "teal" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm font-bold">{dayText(r.date)}</span> },
        ...(!exempt ? [
          { id: "purchases", header: t("reports.total_purchases_excl_tax"), cell: (r: DailyPurchaseRow) => <span className="text-sm font-medium">{money(r.totalPurchases)}</span> },
        ] : []),
        { id: "net", header: t("reports.grand_total_with_tax"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.netPurchases)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => dayText(r.date) },
        ...(!exempt ? [{ header: t("reports.total_purchases_excl_tax"), value: (r: DailyPurchaseRow) => money(r.totalPurchases) }] : []),
        { header: t("reports.grand_total_with_tax"), value: (r) => money(r.netPurchases) },
      ]} />
  )
}
