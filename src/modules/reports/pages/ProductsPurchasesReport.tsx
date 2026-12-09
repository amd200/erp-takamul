import { Barcode, DollarSign } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { productsPurchases } from "../service"
import type { ProductsPurchasesRow } from "../types"
import { money } from "../output"
import { PagedReport, slice } from "../components/PagedReport"

/** The purchases of every item between two dates (total quantity and cost per item). The server sends one sorted list; it is paged here. */
export default function ProductsPurchasesReport() {
  const { t, i18n } = useTranslation()
  return (
    <PagedReport<ProductsPurchasesRow, { rows: ProductsPurchasesRow[]; total: number; grand: number }>
      id="products-purchases" title={t("reports.products_purchases_report")} icon={Barcode} defaultSort={{ key: "totalPurchases", desc: true }}
      filterText={(a) => `${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={async (a, page, size, s) => {
        const r = await productsPurchases({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
        return { rows: slice(r.details, page, size), total: r.details.length, grand: r.summary.grandTotalPurchases }
      }}
      rowsOf={(r) => r.rows} totalOf={(r) => r.total} rowKey={(r) => `${r.barcode}-${r.productName}`}
      cards={(r) => [{ title: t("reports.total_purchases_amount"), value: money(r?.grand), suffix: t("reports.sar"), icon: DollarSign, color: "orange" }]}
      columns={[
        { id: "barcode", sortable: true, header: t("reports.barcode"), cell: (r) => <span className="font-mono text-xs">{r.barcode}</span> },
        { id: "productName", sortable: true, header: t("reports.product_name"), cell: (r) => <span className="font-bold">{r.productName}</span> },
        { id: "purchasesCount", sortable: true, header: t("reports.purchased_quantity"), cell: (r) => r.purchasesCount },
        { id: "totalPurchases", sortable: true, header: t("reports.total_purchases_amount"), cell: (r) => <span className="font-bold text-primary">{money(r.totalPurchases)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.barcode ?? "" },
        { header: t("reports.product_name"), value: (r) => r.productName ?? "" },
        { header: t("reports.purchased_quantity"), value: (r) => r.purchasesCount },
        { header: t("reports.total_purchases_amount"), value: (r) => money(r.totalPurchases) },
      ]} />
  )
}
