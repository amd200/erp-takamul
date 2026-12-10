import { useState } from "react"
import { Package, Receipt } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { useCustomers } from "@/modules/customers/queries"
import { useSuppliers } from "@/modules/suppliers/queries"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { customerSalesDetails, customerSalesDetailsAll, supplierPurchaseDetails, supplierPurchaseDetailsAll } from "../service"
import type { PartyInvoice } from "../types"
import { PagedReport } from "./PagedReport"
import { SelectFilter } from "./SelectFilter"

type Line = { key: string; date: string; invoiceNumber: string; productName: string; quantity: number }

/** The items one customer bought (or one supplier sold) between two dates, one line per item; the server pages by invoice. */
export function PartyItemsReport({ party }: { party: "customer" | "supplier" }) {
  const { t, i18n } = useTranslation()
  const customer = party === "customer"
  const { data: customers = [] } = useCustomers()
  const { data: suppliers = [] } = useSuppliers()
  const options = customer ? customers.map((c) => ({ value: String(c.id), label: c.customerName })) : suppliers.map((s) => ({ value: String(s.id), label: s.supplierName }))
  const [id, setId] = useState("")
  const [applied, setApplied] = useState("")
  const name = options.find((o) => o.value === applied)?.label ?? ""
  const lines = (invoices: PartyInvoice[]): Line[] =>
    invoices.flatMap((inv) => (inv.items.length ? inv.items : [{ productId: 0, productName: "", quantity: 0, lineTotal: 0 }]).map((l, i) => ({ key: `${inv.invoiceNumber}-${i}`, date: inv.date, invoiceNumber: inv.invoiceNumber, productName: l.productName, quantity: l.quantity })))

  const extra = <SelectFilter label={t(customer ? "reports.customer_name" : "reports.supplier_name")} value={id} onChange={setId} options={options} placeholder={t(customer ? "reports.select_customer" : "reports.select_supplier")} />
  return (
    <PagedReport<Line, Awaited<ReturnType<typeof customerSalesDetails>>>
      id={customer ? "customer-item-sales" : "supplier-item-purchases"} title={t(customer ? "reports.customer_item_sales_report" : "reports.supplier_item_purchases_report")}
      extra={extra} dep={applied} enabled={!!applied}
      onSearch={() => setApplied(id)} onClear={() => { setId(""); setApplied("") }}
      filterText={(a) => `${t(customer ? "reports.customer_name" : "reports.supplier_name")}: ${name} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a, page, size) => customer
        ? customerSalesDetails({ branchid: currentBranchId(), customerId: applied, from: a.from, to: a.to, Page: page, PageSize: size })
        : supplierPurchaseDetails({ branchid: currentBranchId(), supplierId: applied, from: a.from, to: a.to, Page: page, PageSize: size })}
      rowsOf={(r) => lines(r.items)} totalOf={(r) => r.totalCount} rowKey={(r) => r.key}
      readAll={async (a) => {
        const p = { branchid: currentBranchId(), from: a.from, to: a.to }
        return lines(await (customer ? customerSalesDetailsAll({ ...p, customerId: applied }) : supplierPurchaseDetailsAll({ ...p, supplierId: applied })))
      }}
      cards={(r) => [
        { title: t("reports.total_invoices"), value: (r?.totalInvoices ?? 0).toLocaleString("en-US"), icon: Receipt, color: "orange" },
        { title: t("reports.total_quantity"), value: (r?.totalQuantity ?? 0).toLocaleString("en-US"), icon: Package, color: "teal" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm whitespace-nowrap">{formatDateTime(r.date, i18n.language)}</span> },
        { id: "number", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-medium">{r.invoiceNumber}</span> },
        { id: "item", header: t("reports.item_name"), cell: (r) => <span className="text-sm font-medium">{r.productName || "-"}</span> },
        { id: "qty", header: t("reports.quantity"), cell: (r) => <span className="text-sm tabular-nums">{r.quantity}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => formatDateTime(r.date, i18n.language) },
        { header: t("reports.invoice_number"), value: (r) => r.invoiceNumber },
        { header: t("reports.item_name"), value: (r) => r.productName || "-" },
        { header: t("reports.quantity"), value: (r) => r.quantity },
      ]} />
  )
}
