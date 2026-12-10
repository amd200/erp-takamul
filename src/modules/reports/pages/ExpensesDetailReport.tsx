import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Hash, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { expenseItemsApi } from "@/modules/expenses/service"
import { useTreasuries } from "@/modules/treasuries/queries"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { expensesReport, expensesReportAll } from "../service"
import type { ExpenseRow } from "../types"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"
import { ALL, SelectFilter } from "../components/SelectFilter"
import { expenseItemKeys } from "@/modules/expenses/keys"

/** Expenses between two dates, by item and treasury, laid out as in the current system. */
export default function ExpensesDetailReport() {
  const { t, i18n } = useTranslation()
  const { data: items = [] } = useQuery({ queryKey: expenseItemKeys.refs, queryFn: () => expenseItemsApi.list() })
  const { data: treasuries = [] } = useTreasuries()
  const [item, setItem] = useState(ALL)
  const [treasury, setTreasury] = useState(ALL)
  const [applied, setApplied] = useState({ item: ALL, treasury: ALL })
  const nameOf = (list: { id: number; name?: string | null }[], id: string) => (id === ALL ? t("reports.all") : list.find((x) => String(x.id) === id)?.name ?? "")

  const extra = (
    <>
      <SelectFilter label={t("reports.item")} value={item} onChange={setItem} options={items.map((i) => ({ value: String(i.id), label: i.name ?? "" }))} placeholder={t("reports.select_item")} all />
      <SelectFilter label={t("reports.treasury")} value={treasury} onChange={setTreasury} options={treasuries.map((x) => ({ value: String(x.id), label: x.name }))} placeholder={t("reports.select_treasury")} all />
    </>
  )
  const query = (a: { from: string; to: string }) => ({
    branchid: currentBranchId(), FromDate: a.from, ToDate: a.to,
    ItemId: applied.item === ALL ? undefined : applied.item, TreasuryId: applied.treasury === ALL ? undefined : applied.treasury,
  })
  return (
    <PagedReport<ExpenseRow, Awaited<ReturnType<typeof expensesReport>>>
      id="expenses-detail" title={t("reports.expenses_report")} extra={extra} dep={applied}
      onSearch={() => setApplied({ item, treasury })} onClear={() => { setItem(ALL); setTreasury(ALL); setApplied({ item: ALL, treasury: ALL }) }}
      filterText={(a) => `${t("reports.item")}: ${nameOf(items, applied.item)} | ${t("reports.treasury")}: ${nameOf(treasuries, applied.treasury)} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a, page, size) => expensesReport({ ...query(a), Page: page, PageSize: size })}
      readAll={(a) => expensesReportAll(query(a))}
      rowsOf={(r) => r.data} totalOf={(r) => r.totalCount} rowKey={(r, i) => `${r.date}-${i}`}
      cards={(r) => [
        { title: t("reports.total_expenses"), value: money(r?.totalAmount), icon: Wallet, color: "orange" },
        { title: t("reports.operation_count"), value: String(r?.totalCount ?? 0), icon: Hash, color: "blue" },
      ]}
      columns={[
        { id: "date", header: t("reports.operation_date"), cell: (r) => <span className="text-sm">{formatDateTime(r.date, i18n.language)}</span> },
        { id: "treasury", header: t("reports.treasury"), cell: (r) => r.treasuryName },
        { id: "amount", header: t("reports.amount"), cell: (r) => <span className="text-sm font-bold text-red-500">{money(r.amount)}</span> },
        { id: "item", header: t("reports.item"), cell: (r) => <span className="font-medium text-primary">{r.itemName || "-"}</span> },
        { id: "notes", header: t("expenses.colNotes"), cell: (r) => r.notes },
      ]}
      outColumns={[
        { header: t("reports.operation_date"), value: (r) => formatDateTime(r.date, i18n.language) },
        { header: t("reports.treasury"), value: (r) => r.treasuryName },
        { header: t("reports.amount"), value: (r) => money(r.amount) },
        { header: t("reports.item"), value: (r) => r.itemName || "-" },
        { header: t("expenses.colNotes"), value: (r) => r.notes },
      ]} />
  )
}
