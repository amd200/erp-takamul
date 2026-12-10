import { useState } from "react"
import { DollarSign, Receipt } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { formatDateTime, formatDay } from "@/lib/format"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { ProductSearchPicker } from "@/modules/products/components/ProductSearchPicker"
import type { Product } from "@/modules/products/types"
import { productPurchases } from "../service"
import type { ProductPurchaseRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** The purchases of one item between two dates, laid out as in the current system. The server sends every row (`details`) and a `summary`; they are paged here. */
export default function ItemPurchasesReport() {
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
  const load = (a: Fiscal, s: Sort) => productPurchases({ branchid: currentBranchId(), productID: applied!.id, from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<ProductPurchaseRow, { rows: ProductPurchaseRow[]; all: Awaited<ReturnType<typeof productPurchases>> }>
      id="item-purchases" title={t("reports.item_purchases_report")} extra={productFilter} dep={applied?.id} enabled={!!applied}
      onSearch={() => setApplied(product)} onClear={() => { setProduct(null); setApplied(null) }}
      filterText={(a) => `${applied?.productNameAr ?? ""} | ${t("reports.from")}: ${day(a.from)} | ${t("reports.to")}: ${day(a.to)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.details, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).details}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.details.length} rowKey={(r, i) => `${r.orderNumber}-${i}`}
      cards={(r) => [
        { title: t("reports.total_purchases_operations"), value: (r?.all.summary.totalOperations ?? 0).toLocaleString("en-US"), icon: Receipt, color: "blue" },
        { title: t("reports.total_purchases_amount"), value: money(r?.all.summary.totalPurchases), suffix: sar, icon: DollarSign, color: "orange", main: true },
      ]}
      columns={[
        { id: "date", header: t("reports.date"), cell: (r) => <span className="text-sm">{when(r.date)}</span> },
        { id: "orderNumber", header: t("reports.invoice_number"), cell: (r) => <span className="text-sm font-bold">{r.orderNumber}</span> },
        { id: "quantityPurchased", header: t("reports.purchased_quantity"), cell: (r) => <span className="text-sm font-medium">{r.quantityPurchased}</span> },
        { id: "totalPurchases", header: t("reports.total_amount"), cell: (r) => <span className="text-sm font-bold text-primary">{money(r.totalPurchases)}</span> },
      ]}
      outColumns={[
        { header: t("reports.date"), value: (r) => when(r.date) },
        { header: t("reports.invoice_number"), value: (r) => r.orderNumber },
        { header: t("reports.purchased_quantity"), value: (r) => r.quantityPurchased },
        { header: t("reports.total_amount"), value: (r) => money(r.totalPurchases) },
      ]} />
  )
}
