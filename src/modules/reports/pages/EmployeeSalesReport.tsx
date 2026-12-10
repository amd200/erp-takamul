import { useState } from "react"
import { DollarSign, Receipt } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { useEmployees } from "@/modules/employees/queries"
import { fullName } from "@/modules/employees/types"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { employeeSales, employeeSalesAll } from "../service"
import type { EmployeeSaleRow } from "../types"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"
import { ALL, SelectFilter } from "../components/SelectFilter"

/** Each employee's sales invoices between two dates, laid out as in the current system. The server pages and sorts. */
export default function EmployeeSalesReport() {
  const { t, i18n } = useTranslation()
  const { data: employees = [] } = useEmployees()
  const [employee, setEmployee] = useState(ALL)
  const [applied, setApplied] = useState(ALL)
  const sar = t("reports.sar")
  const day = (v: string) => formatDay(v, i18n.language)
  const when = (v: string) => formatDateTime(v, i18n.language)
  const name = applied === ALL ? t("reports.all") : fullName(employees.find((e) => String(e.id) === applied) ?? {})
  const filter = (
    <SelectFilter label={t("reports.employee")} value={employee} onChange={setEmployee} placeholder={t("reports.select_employee")} all
      options={employees.map((e) => ({ value: String(e.id), label: fullName(e) }))} />
  )
  return (
    <PagedReport<EmployeeSaleRow, Awaited<ReturnType<typeof employeeSales>>>
      id="employee-sales" title={t("reports.employee_sales_report")} extra={filter} dep={applied} defaultSort={{ key: "orderDate", desc: true }}
      onSearch={() => setApplied(employee)} onClear={() => { setEmployee(ALL); setApplied(ALL) }}
      filterText={(a) => `${t("reports.employee")}: ${name} | ${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={(a, page, size, s) => employeeSales({ branchid: currentBranchId(), From: a.from, To: a.to, EmployeeId: applied === ALL ? undefined : applied, Page: page, PageSize: size, SortBy: s.key, SortDescending: s.desc })}
      readAll={(a, s) => employeeSalesAll({ branchid: currentBranchId(), From: a.from, To: a.to, EmployeeId: applied === ALL ? undefined : applied, SortBy: s.key, SortDescending: s.desc })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r, i) => `${r.orderNumber}-${i}`}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.totalInvoices ?? 0).toLocaleString("en-US"), color: "blue", icon: Receipt },
        { title: t("reports.total_sales"), value: money(r?.totalSales), suffix: sar, color: "teal", icon: DollarSign, main: true },
      ]}
      columns={[
        { id: "employeeName", header: t("reports.employee_name"), cell: (r) => <span className="whitespace-nowrap">{r.employeeName}</span> },
        { id: "orderNumber", header: t("reports.order_number"), cell: (r) => <span dir="ltr" className="font-bold">{r.orderNumber}</span> },
        { id: "orderDate", header: t("reports.date"), cell: (r) => <span className="whitespace-nowrap">{when(r.orderDate)}</span> },
        { id: "customerName", header: t("reports.customer_name"), cell: (r) => r.customerName },
        { id: "grandTotal", header: t("reports.total_amount"), cell: (r) => <span className="font-bold whitespace-nowrap text-primary">{money(r.grandTotal)}</span> },
        { id: "paymentStatus", header: t("reports.payment_status"), cell: (r) => r.paymentStatus },
      ]}
      outColumns={[
        { header: t("reports.employee_name"), value: (r) => r.employeeName },
        { header: t("reports.order_number"), value: (r) => r.orderNumber },
        { header: t("reports.date"), value: (r) => when(r.orderDate) },
        { header: t("reports.customer_name"), value: (r) => r.customerName },
        { header: t("reports.total_amount"), value: (r) => money(r.grandTotal) },
        { header: t("reports.payment_status"), value: (r) => r.paymentStatus },
      ]} />
  )
}
