import { DollarSign } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { productsSales } from "../service"
import type { ProductsSalesRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** The sales of every item between two dates, laid out as in the current system. The server sends one sorted list (`details`); it is paged here. */
export default function ProductsSalesReport() {
  const { t, i18n } = useTranslation()
  const day = (v: string) => formatDay(v, i18n.language)
  const load = (a: Fiscal, s: Sort) => productsSales({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<ProductsSalesRow, { rows: ProductsSalesRow[]; all: Awaited<ReturnType<typeof productsSales>> }>
      id="products-sales" title={t("reports.products_sales_report")} defaultSort={{ key: "totalSales", desc: true }}
      filterText={(a) => `${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.details, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).details}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.details.length} rowKey={(r, i) => `${r.barcode}-${i}`}
      cards={(r) => [{ title: t("reports.total_sales"), value: money(r?.all.summary.grandTotalSales), suffix: t("reports.sar"), icon: DollarSign, color: "orange", main: true }]}
      columns={[
        { id: "barcode", sortable: true, header: t("reports.barcode"), cell: (r) => <span className="font-mono text-xs">{r.barcode}</span> },
        { id: "productName", sortable: true, header: t("reports.product_name"), cell: (r) => <span className="font-bold">{r.productName}</span> },
        { id: "salesCount", sortable: true, header: t("reports.sales_count"), cell: (r) => r.salesCount },
        { id: "totalSales", sortable: true, header: t("reports.total_sales"), cell: (r) => <span className="font-bold text-primary">{money(r.totalSales)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.barcode ?? "" },
        { header: t("reports.product_name"), value: (r) => r.productName ?? "" },
        { header: t("reports.sales_count"), value: (r) => r.salesCount },
        { header: t("reports.total_sales"), value: (r) => money(r.totalSales) },
      ]} />
  )
}
