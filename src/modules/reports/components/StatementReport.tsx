import { useState } from "react"
import { Banknote, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { useCustomers } from "@/modules/customers/queries"
import { useSuppliers } from "@/modules/suppliers/queries"
import { customerStatement, customerStatementAll, supplierStatement, supplierStatementAll } from "../service"
import type { StatementRow } from "../types"
import { money } from "../output"
import { PagedReport } from "./PagedReport"
import { ALL, SelectFilter } from "./SelectFilter"

/** An account statement (customer or supplier): the party, the operation type and the dates, then the movements with a running balance. */
export function StatementReport({ party }: { party: "customer" | "supplier" }) {
  const { t, i18n } = useTranslation()
  const customer = party === "customer"
  const { data: customers = [] } = useCustomers()
  const { data: suppliers = [] } = useSuppliers()
  const options = customer ? customers.map((c) => ({ value: String(c.id), label: c.customerName })) : suppliers.map((s) => ({ value: String(s.id), label: s.supplierName }))
  const types = customer
    ? [{ value: "Sales", label: t("reports.type_sales") }, { value: "Collections", label: t("reports.type_collections") }, { value: "Returns", label: t("reports.type_returns") }]
    : [{ value: "Purchases", label: t("reports.type_purchases") }, { value: "Payments", label: t("reports.type_payments") }]
  const [id, setId] = useState("")
  const [type, setType] = useState(ALL)
  const [applied, setApplied] = useState({ id: "", type: ALL })
  const sar = t("reports.sar")
  const name = options.find((o) => o.value === applied.id)?.label ?? ""

  const extra = (
    <>
      <SelectFilter label={t(customer ? "reports.customer_name" : "reports.supplier_name")} value={id} onChange={setId} options={options} placeholder={t(customer ? "reports.select_customer" : "reports.select_supplier")} />
      <SelectFilter label={t("reports.operation_type")} value={type} onChange={setType} options={types} placeholder={t("reports.select_type")} all />
    </>
  )
  const typeParam = applied.type === ALL ? undefined : applied.type
  return (
    <PagedReport<StatementRow, Awaited<ReturnType<typeof customerStatement>>>
      id={customer ? "customer-statement" : "supplier-statement"} title={t(customer ? "reports.customer_account_statement" : "reports.supplier_account_statement")}
      extra={extra} dep={applied} enabled={!!applied.id}
      onSearch={() => setApplied({ id, type })} onClear={() => { setId(""); setType(ALL); setApplied({ id: "", type: ALL }) }}
      filterText={(a) => `${t(customer ? "reports.customer_name" : "reports.supplier_name")}: ${name} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a, page, size) => {
        const p = { from: a.from, to: a.to, Page: page, PageSize: size, type: typeParam }
        return customer ? customerStatement({ ...p, customerId: applied.id }) : supplierStatement({ ...p, supplierId: applied.id })
      }}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r, i) => `${r.reference}-${i}`}
      readAll={(a) => {
        const p = { from: a.from, to: a.to, type: typeParam }
        return customer ? customerStatementAll({ ...p, customerId: applied.id }) : supplierStatementAll({ ...p, supplierId: applied.id })
      }}
      cards={(r) => [
        { title: t("reports.total_debtor"), value: money(r?.totalDebit), suffix: sar, icon: Wallet, color: "orange" },
        { title: t(customer ? "reports.total_collections" : "reports.total_payments"), value: money(r?.totalCredit), suffix: sar, icon: Banknote, color: "teal" },
        { title: t("reports.total_debit"), value: money(r?.closingBalance), suffix: sar, icon: Wallet, color: "blue", main: true },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm whitespace-nowrap">{formatDateTime(r.date, i18n.language)}</span> },
        { id: "type", header: t("reports.type"), cell: (r) => <span className="text-sm font-medium">{r.type}</span> },
        { id: "ref", header: t("reports.reference"), cell: (r) => <span className="text-sm font-medium">{r.reference}</span> },
        { id: "debit", header: t("reports.debtor"), cell: (r) => <span className="text-sm text-red-500">{r.debit > 0 ? money(r.debit) : "-"}</span> },
        { id: "credit", header: t("reports.creditor"), cell: (r) => <span className="text-sm text-green-600">{r.credit > 0 ? money(r.credit) : "-"}</span> },
        { id: "balance", header: t("reports.balance"), cell: (r) => <span className={`text-sm font-semibold ${r.balance >= 0 ? "text-blue-600" : "text-red-500"}`}>{money(r.balance)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
        { header: t("reports.type"), value: (r) => r.type },
        { header: t("reports.reference"), value: (r) => r.reference },
        { header: t("reports.debtor"), value: (r) => (r.debit > 0 ? money(r.debit) : "-") },
        { header: t("reports.creditor"), value: (r) => (r.credit > 0 ? money(r.credit) : "-") },
        { header: t("reports.balance"), value: (r) => money(r.balance) },
      ]} />
  )
}
