import { Barcode, DollarSign } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { productsSales } from "../service"
import type { ProductsSalesRow } from "../types"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** The sales of every item between two dates, laid out as in the current system. */
export default function ProductsSalesReport() {
  const { t } = useTranslation()
  return (
    <PagedReport<ProductsSalesRow, Awaited<ReturnType<typeof productsSales>>>
      id="products-sales" title={t("reports.products_sales_report")} icon={Barcode} defaultSort={{ key: "totalSales", desc: true }}
      filterText={(a) => `${t("reports.from")}: ${a.from} | ${t("reports.to")}: ${a.to}`}
      read={(a, page, size, s) => productsSales({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size, SortBy: s.key, SortDescending: s.desc })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.productId}
      cards={(r) => [{ title: t("reports.total_sales"), value: money(r?.totals.totalSales), suffix: t("reports.sar"), icon: DollarSign, color: "orange" }]}
      columns={[
        { id: "code", header: t("reports.barcode"), cell: (r) => <span className="font-mono text-xs">{r.productCode}</span> },
        { id: "productName", sortable: true, header: t("reports.product_name"), cell: (r) => <span className="font-bold">{r.productName}</span> },
        { id: "category", header: t("reports.category"), cell: (r) => r.categoryName },
        { id: "quantitySold", sortable: true, header: t("reports.sold_quantity"), cell: (r) => r.quantitySold },
        { id: "totalSales", sortable: true, header: t("reports.total_sales"), cell: (r) => <span className="font-bold text-primary">{money(r.totalSales)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.productCode },
        { header: t("reports.product_name"), value: (r) => r.productName },
        { header: t("reports.category"), value: (r) => r.categoryName },
        { header: t("reports.sold_quantity"), value: (r) => r.quantitySold },
        { header: t("reports.total_sales"), value: (r) => money(r.totalSales) },
      ]} />
  )
}
