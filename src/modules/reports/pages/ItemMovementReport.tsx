import { useState } from "react"
import { PackageMinus, PackagePlus, Scale } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime, formatDay } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { currentBranchId } from "@/shared/auth/currentBranchId"
import { ProductSearchPicker } from "@/modules/products/components/ProductSearchPicker"
import type { Product } from "@/modules/products/types"
import { productMovement } from "../service"
import type { MovementRow } from "../types"
import { money } from "../output"
import { PagedReport, slice, type Sort } from "../components/PagedReport"
import type { Fiscal } from "../useFiscalFilters"

/** The stock movements of one item between two dates, laid out as in the current system. */
export default function ItemMovementReport() {
  const { t, i18n } = useTranslation()
  const [product, setProduct] = useState<Product | null>(null)
  const [applied, setApplied] = useState<Product | null>(null)
  const productFilter = (
    <div className="flex flex-col gap-2">
      <Label className="text-xs font-medium text-muted-foreground">{t("reports.product")}</Label>
      <ProductSearchPicker accept={(p) => p.productType !== "Branched"} onPick={setProduct}>
        <Button type="button" variant="outline" className="h-10 w-full justify-start font-normal"><span className="truncate">{product?.productNameAr ?? t("reports.select_product")}</span></Button>
      </ProductSearchPicker>
    </div>
  )
  const load = (a: Fiscal, s: Sort) => productMovement({ branchid: currentBranchId(), productId: applied!.id, from: a.from, to: a.to, SortBy: s.key, SortDescending: s.desc })
  return (
    <PagedReport<MovementRow, { rows: MovementRow[]; all: Awaited<ReturnType<typeof productMovement>> }>
      id="item-movement" title={t("reports.item_movement_report")} extra={productFilter} dep={applied?.id} enabled={!!applied} defaultSort={{ key: "transDate", desc: false }}
      onSearch={() => setApplied(product)} onClear={() => { setProduct(null); setApplied(null) }}
      filterText={(a) => `${applied?.productNameAr ?? ""} | ${t("reports.from")}: ${formatDay(a.from, i18n.language)} | ${t("reports.to")}: ${formatDay(a.to, i18n.language)}`}
      read={async (a, page, size, s) => {
        const all = await load(a, s)
        return { rows: slice(all.data, page, size), all }
      }}
      readAll={async (a, s) => (await load(a, s)).data}
      rowsOf={(r) => r.rows} totalOf={(r) => r.all.totalCount} rowKey={(r, i) => `${r.invoiceNo}-${i}`}
      cards={(r) => [
        { title: t("reports.total_qty_in"), value: money(r?.all.totals.totalQtyIn), icon: PackagePlus, color: "blue" },
        { title: t("reports.total_qty_out"), value: money(r?.all.totals.totalQtyOut), icon: PackageMinus, color: "red" },
        { title: t("reports.net_quantity"), value: money(r?.all.totals.netQty), icon: Scale, color: "purple", main: true },
      ]}
      columns={[
        { id: "transDate", sortable: true, header: t("reports.trans_date"), cell: (r) => <span className="text-sm whitespace-nowrap">{formatDateTime(r.transDate, i18n.language)}</span> },
        { id: "type", header: t("reports.movement_type"), cell: (r) => r.transType },
        { id: "ref", header: t("reports.reference"), cell: (r) => <span className="font-bold">{r.invoiceNo}</span> },
        { id: "before", header: t("reports.quantity_before_movement"), cell: (r) => money(r.quantityBeforeOperation) },
        { id: "op", header: t("reports.operation_quantity"), cell: (r) => <span dir="ltr" className={r.signedQuantity >= 0 ? "text-green-600" : "text-red-500"}>{r.quantity}</span> },
        { id: "after", header: t("reports.quantity_after"), cell: (r) => <span className="font-bold">{money(r.runningBalance)}</span> },
      ]}
      outColumns={[
        { header: t("reports.trans_date"), value: (r) => formatDateTime(r.transDate, i18n.language) },
        { header: t("reports.movement_type"), value: (r) => r.transType ?? "" },
        { header: t("reports.reference"), value: (r) => r.invoiceNo ?? "" },
        { header: t("reports.quantity_before_movement"), value: (r) => money(r.quantityBeforeOperation) },
        { header: t("reports.operation_quantity"), value: (r) => r.quantity },
        { header: t("reports.quantity_after"), value: (r) => money(r.runningBalance) },
      ]} />
  )
}
