import { useState } from "react"
import { DollarSign, ShoppingCart } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { ProductSearchPicker } from "@/modules/products/components/ProductSearchPicker"
import type { Product } from "@/modules/products/types"
import { itemSales } from "../service"
import type { ItemSalesRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** The sales of one item between two dates, laid out as in the current system. The server sends every row (`details`) and a `summary`; they are paged here. */
export default function ItemSalesReport() {
  const { t, i18n } = useTranslation()
  const [product, setProduct] = useState<Product | null>(null)
  const [applied, setApplied] = useState<Product | null>(null)
  const sar = t("reports.sar")
  const day = (v: string) => formatDay(v, i18n.language)
  const when = (v: string) => formatDateTime(v, i18n.language)
  const productFilter = (
    <div className="flex flex-col gap-2">
      <Label className="text-xs font-medium text-muted-foreground">{t("reports.product_name")}</Label>
      <ProductSearchPicker accept={(p) => p.productType !== "Branched"} onPick={setProduct}>
        <Button type="button" variant="outline" className="h-10 w-full justify-start font-normal"><span className="truncate">{product?.productNameAr ?? t("reports.select_product")}</span></Button>
      </ProductSearchPicker>
    </div>
  )
  // The server matches `productCode` against the product's id.
  const load = (a: Fiscal, s: Sort) => itemSales({ branchid: currentBranchId(), productCode: applied!.id, from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<ItemSalesRow, { rows: ItemSalesRow[]; all: Awaited<ReturnType<typeof itemSales>> }>
      id="item-sales" title={t("reports.item_sales_report")} extra={productFilter} dep={applied?.id} enabled={!!applied}
      onSearch={() => setApplied(product)} onClear={() => { setProduct(null); setApplied(null) }}
      filterText={(a) => `${applied?.productNameAr ?? ""} | ${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.details, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).details}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.details.length} rowKey={(r, i) => `${r.orderNumber}-${i}`}
      cards={(r) => [
        { title: t("reports.total_item_sales"), value: money(r?.all.summary.totalSales), suffix: sar, icon: DollarSign, color: "orange", main: true },
        { title: t("reports.total_quantity_sold"), value: (r?.all.summary.totalQuantitySold ?? 0).toLocaleString("en-US"), icon: ShoppingCart, color: "blue" },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{when(r.date)}</span> },
        { id: "orderNumber", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.orderNumber}</span> },
        { id: "quantitySold", header: t("reports.sold_quantity"), cell: (r) => <span className="text-sm font-medium">{r.quantitySold}</span> },
        { id: "totalSales", header: t("reports.total_sales_value"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.totalSales)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => when(r.date) },
        { header: t("reports.invoice_number"), value: (r) => r.orderNumber },
        { header: t("reports.sold_quantity"), value: (r) => r.quantitySold },
        { header: t("reports.total_sales_value"), value: (r) => money(r.totalSales) },
      ]} />
  )
}
