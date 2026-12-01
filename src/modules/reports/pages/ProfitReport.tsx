import { TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { profitReport } from "../service"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"

type Line = { id: string; label: string; value: number; strong?: boolean }

/** Profit between two dates as a short statement (sales, cost, gross profit, expenses, net profit), laid out as in the current system. */
export default function ProfitReport() {
  const { t, i18n } = useTranslation()
  const lines = (r: Awaited<ReturnType<typeof profitReport>>): Line[] => [
    { id: "sales", label: t("reports.total_sales"), value: r.totalSales },
    { id: "cost", label: t("reports.cost_of_total_sales"), value: r.totalCostOfSales },
    { id: "gross", label: t("reports.gross_profit"), value: r.grossProfit, strong: true },
    { id: "expenses", label: t("reports.total_expenses"), value: r.totalExpenses },
    { id: "net", label: t("reports.net_profit"), value: r.netProfit, strong: true },
  ]
  return (
    <PagedReport<Line, Awaited<ReturnType<typeof profitReport>>>
      id="profit" title={t("reports.profit_report")} icon={TrendingUp} withFiscal exportAll={false}
      filterText={(a) => `${t("reports.fiscal_year")}: ${a.fiscalYear} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a) => profitReport({ branchid: currentBranchId(), from: a.from, to: a.to })}
      rowsOf={lines} totalOf={(r) => lines(r).length} rowKey={(r) => r.id} cards={() => []}
      columns={[
        { id: "label", header: t("reports.item"), cell: (r) => <span className={r.strong ? "text-sm font-bold" : "text-sm"}>{r.label}</span> },
        { id: "value", header: t("reports.amount"), cell: (r) => <span className={r.strong ? "text-sm font-bold text-primary" : "text-sm"}>{money(r.value)}</span> },
      ]}
      outColumns={[
        { header: t("reports.item"), value: (r) => r.label },
        { header: t("reports.amount"), value: (r) => money(r.value) },
      ]} />
  )
}
