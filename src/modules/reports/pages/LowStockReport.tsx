import { AlertTriangle, Boxes, Package, PackageMinus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { stockAlerts } from "../service"
import type { StockAlertRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"

/** Items at or under their reorder point, laid out as in the current system. */
export default function LowStockReport() {
  const { t } = useTranslation()
  const load = (s: Sort) => stockAlerts({ branchid: currentBranchId(), SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<StockAlertRow, { rows: StockAlertRow[]; all: Awaited<ReturnType<typeof stockAlerts>> }>
      id="low-stock" title={t("reports.low_stock_alerts")} dates={false}
      filterText={() => t("reports.low_stock_alerts")}
      read={async (_, page, size, s) => {
        const all = await load(s)
        return { rows: slice(all.data, page, size), all }
      }}
      readAll={async (_, s) => (await load(s)).data}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.totalCount} rowKey={(r) => r.productId}
      cards={(r) => [
        { title: t("reports.total_items"), value: (r?.all.totals.productsCount ?? 0).toLocaleString("en-US"), icon: Package, color: "blue" },
        { title: t("reports.total_current_quantity"), value: money(r?.all.totals.currentQty), icon: Boxes, color: "purple" },
        { title: t("reports.total_reorder_point"), value: money(r?.all.totals.minStockLevel), icon: AlertTriangle, color: "orange" },
        { title: t("reports.total_shortage_quantity"), value: money(r?.all.totals.shortageQty), icon: PackageMinus, color: "red" },
      ]}
      columns={[
        { id: "barcode", header: t("reports.barcode"), cell: (r) => <span className="text-sm font-medium">{r.barcode}</span> },
        { id: "productName", sortable: true, header: t("reports.item_name"), cell: (r) => <span className="text-sm font-bold">{r.productName}</span> },
        { id: "currentQty", sortable: true, header: t("reports.current_quantity"), cell: (r) => <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-sm font-bold text-red-700 dark:border-destructive/30 dark:bg-destructive-soft dark:text-destructive">{money(r.currentQty)}</span> },
        { id: "minStockLevel", sortable: true, header: t("reports.reorder_point"), cell: (r) => <span className="text-sm font-semibold whitespace-nowrap">{money(r.minStockLevel)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.barcode },
        { header: t("reports.item_name"), value: (r) => r.productName },
        { header: t("reports.current_quantity"), value: (r) => money(r.currentQty) },
        { header: t("reports.reorder_point"), value: (r) => money(r.minStockLevel) },
      ]} />
  )
}
