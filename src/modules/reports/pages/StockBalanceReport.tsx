import { DollarSign, Wallet } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { inventoryStock, inventoryStockAll } from "../service"
import type { StockRow } from "../types"
import { money } from "../output"
import { PagedReport } from "../components/PagedReport"

/** Stock on hand with its cost and selling value, laid out as in the current system. */
export default function StockBalanceReport() {
  const { t, i18n } = useTranslation()
  const sar = t("reports.sar")
  return (
    <PagedReport<StockRow, Awaited<ReturnType<typeof inventoryStock>>>
      id="stock-balance" title={t("reports.inventory_report")}
      filterText={(a) => `${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={(a, page, size, s) => inventoryStock({ branchid: currentBranchId(), from: a.from, to: a.to, Page: page, PageSize: size, SortBy: s.key, SortDescending: s.desc })}
      readAll={(a, s) => inventoryStockAll({ branchid: currentBranchId(), from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })}
      rowsOf={(r) => r.items} totalOf={(r) => r.totalCount} rowKey={(r) => r.productId}
      cards={(r) => [
        { title: t("reports.total_cost"), value: money(r?.totalCost), suffix: sar, icon: Wallet, color: "orange" },
        { title: t("reports.total_selling_price"), value: money(r?.totalSale), suffix: sar, icon: DollarSign, color: "blue" },
      ]}
      columns={[
        { id: "barcode", header: t("reports.barcode"), cell: (r) => <span className="font-mono text-xs">{r.barcode}</span> },
        { id: "productName", header: t("reports.item_name"), cell: (r) => <span className="text-sm font-bold">{r.productName}</span> },
        { id: "unitName", header: t("reports.unit"), cell: (r) => <span className="text-sm">{r.unitName}</span> },
        { id: "cost", header: t("reports.cost"), cell: (r) => <span className="text-sm whitespace-nowrap">{money(r.costPrice)}</span> },
        { id: "price", header: t("reports.price"), cell: (r) => <span className="text-sm whitespace-nowrap">{money(r.salePrice)}</span> },
        { id: "qty", header: t("reports.quantity"), cell: (r) => <span className="text-sm font-medium whitespace-nowrap">{money(r.currentQty)}</span> },
        { id: "totalCostValue", header: t("reports.total_cost"), cell: (r) => <span className="text-sm font-bold whitespace-nowrap text-primary">{money(r.totalCostValue)}</span> },
        { id: "totalSaleValue", header: t("reports.total_selling_price"), cell: (r) => <span className="text-sm font-bold whitespace-nowrap text-primary">{money(r.totalSaleValue)}</span> },
      ]}
      outColumns={[
        { header: t("reports.barcode"), value: (r) => r.barcode },
        { header: t("reports.item_name"), value: (r) => r.productName },
        { header: t("reports.unit"), value: (r) => r.unitName },
        { header: t("reports.cost"), value: (r) => money(r.costPrice) },
        { header: t("reports.price"), value: (r) => money(r.salePrice) },
        { header: t("reports.quantity"), value: (r) => money(r.currentQty) },
        { header: t("reports.total_cost"), value: (r) => money(r.totalCostValue) },
        { header: t("reports.total_selling_price"), value: (r) => money(r.totalSaleValue) },
      ]} />
  )
}
