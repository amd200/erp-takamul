import { useMemo, useState } from "react"
import { enteredPrice, invoiceTaxCalcOf } from "@/modules/products/pricing"
import { PackagePlus, ScanBarcode } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useQueryClient } from "@tanstack/react-query"
import { rememberProduct, useProductSearch } from "@/modules/products/lookup"
import { useFindByBarcode } from "@/modules/products/queries"
import { useUnits } from "@/modules/units/queries"
import { QuickProductDialog } from "@/modules/products/components/QuickProductDialog"
import { Can } from "@/shared/permissions/usePermission"
import { P } from "@/shared/permissions/permissions"
import type { Product } from "@/modules/products/types"
import { categoryDiscountOf } from "../categoryDiscount"
import type { InvoiceLine } from "../types"

/**
 * One box to add invoice lines, as in the current system: type a name and the matching items drop down under the box
 * (searched on the server); scan or type a barcode and press Enter to add it (sale units and branch variants included).
 */
export function ProductPicker({ onAdd, purchase, noCategoryDiscount, quickAdd }: { onAdd: (line: InvoiceLine) => void; /** A "new item" button beside the box, as on the purchases screen; the saved item is added to the lines. */ quickAdd?: boolean; /** Lines that do not show a discount (quotations) do not take the category one either. */ noCategoryDiscount?: boolean; /** Buying: lines carry the cost, before tax, and raw materials can be picked. */ purchase?: boolean }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { mutateAsync: findByBarcode } = useFindByBarcode()
  const { data: units = [] } = useUnits()
  const [q, setQ] = useState("")
  const [active, setActive] = useState(0)
  const [notFound, setNotFound] = useState(false)
  const [addingItem, setAddingItem] = useState(false)

  const unitName = (id: number) => units.find((u) => u.id === id)?.name ?? ""
  const base = (p: Product, unitId = p.baseUnitId ?? 0): Omit<InvoiceLine, "productName" | "unitName" | "unitPrice"> =>
    ({ productId: p.id, taxId: p.taxId ?? undefined, unitId, quantity: 1, taxPercentage: p.taxPercentage ?? 0, taxCalculation: purchase ? 3 : invoiceTaxCalcOf(p), discountKind: "value", discount: 0, ...(purchase || noCategoryDiscount ? {} : categoryDiscountOf(p)) })
  const priceOf = (p: Product, factor = 1) => (purchase ? (p.costPrice ?? 0) * factor : enteredPrice(p))

  // A branched item only groups existing items, and those are sold on their own, so it is not listed.
  const sellable = (p: Product) => p.isActive !== false && p.productType !== "Branched" && (purchase ? p.productType !== "Prepared" : p.productType !== "RawMatrial")
  const lineOf = (p: Product): InvoiceLine => ({ ...base(p), productName: p.productNameAr, unitName: unitName(p.baseUnitId ?? 0), unitPrice: priceOf(p) })

  // Whatever is typed or scanned drops the list down (the server searches names and barcodes); Enter on an exact barcode adds it.
  const query = q.trim()
  const byName = query !== ""
  const isCode = /^\d+$/.test(query)
  const { data, isFetching } = useProductSearch(query, { enabled: byName })
  const matches = useMemo(() => (byName ? (data ?? []).filter(sellable) : []), [byName, data, purchase])

  const reset = () => { setQ(""); setActive(0); setNotFound(false) }
  const pick = (p: Product) => { rememberProduct(qc, p); onAdd(lineOf(p)); reset() }

  const enter = async () => {
    if (!query) return
    if (!isCode && matches[active]) return pick(matches[active])
    // The server looks the code up; the exact barcode (or sale-unit barcode) is picked from what it returns.
    const hit = await findByBarcode({ code: query, accept: sellable })
    if (!hit) return matches[active] ? pick(matches[active]) : setNotFound(true)
    const { product: p, unit: u } = hit
    onAdd(u
      ? { ...base(p, u.unitId), productName: p.productNameAr, unitName: unitName(u.unitId), unitPrice: purchase ? priceOf(p, u.conversionFactor) : u.sellingPrice ?? 0 }
      : lineOf(p))
    reset()
  }

  const addSaved = async (code: string) => {
    const hit = await findByBarcode({ code, accept: sellable })
    if (!hit || hit.unit) return
    rememberProduct(qc, hit.product)
    onAdd(lineOf(hit.product))
  }

  return (
    <div>
      <label htmlFor="item-code" className="mb-2 block text-sm font-semibold">{t("sales.pickItem")}</label>
      <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
      <Popover open={byName}>
        <PopoverAnchor asChild>
          <div className="relative w-full">
            <ScanBarcode className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="item-code" role="combobox" aria-expanded={byName} aria-autocomplete="list" value={q} aria-invalid={notFound} autoComplete="off"
              placeholder={t("sales.pickItem")}
              onChange={(e) => { setQ(e.target.value); setActive(0); setNotFound(false) }}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); void enter() }
                else if (e.key === "Escape") reset()
                else if (e.key === "ArrowDown" && byName) { e.preventDefault(); setActive((i) => Math.min(i + 1, matches.length - 1)) }
                else if (e.key === "ArrowUp" && byName) { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
              }}
              className="h-10 w-full ps-9 text-start" />
          </div>
        </PopoverAnchor>
        {/* As wide as the box, white with a soft shadow; each entry is the name with its barcode under it. */}
        <PopoverContent align="start" sideOffset={4} onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={(e) => e.preventDefault()}
          className="w-(--radix-popover-trigger-width) rounded-lg p-1 shadow-md">
          <ul role="listbox" className="max-h-72 overflow-y-auto">
            {matches.length === 0
              ? <li className="px-3 py-4 text-center text-sm text-muted-foreground">{isFetching ? t("common.loading") : t("sales.noItemFound")}</li>
              : matches.map((p, i) => (
                <li key={p.id} role="option" aria-selected={i === active}
                  onMouseDown={(e) => { e.preventDefault(); pick(p) }} onMouseEnter={() => setActive(i)}
                  className={cn("flex w-full cursor-default flex-col rounded-md px-1.5 py-1 text-start text-sm select-none", i === active && "bg-muted")}>
                  <span>{p.productNameAr}</span>
                  {p.barcode && <span className="mt-0.5 font-mono text-[10px] text-muted-foreground"><bdi dir="ltr">{p.barcode}</bdi></span>}
                </li>
              ))}
          </ul>
        </PopoverContent>
      </Popover>
      </div>
      {quickAdd && (
        <Can perm={P.products.add}>
          <Button type="button" variant="outline" size="icon-lg" className="shrink-0" aria-label={t("pos3.addItem")} title={t("pos3.addItem")} onClick={() => setAddingItem(true)}><PackagePlus /></Button>
          {/* React sends a submit up through the dialog's portal, so it is stopped here or it would also save the invoice around it. */}
          <div className="contents" onSubmit={(e) => e.stopPropagation()}>
            <QuickProductDialog open={addingItem} onOpenChange={setAddingItem} onSaved={(code) => void addSaved(code)} />
          </div>
        </Can>
      )}
      </div>
      {notFound && <span className="mt-1 block text-xs text-destructive">{t("sales.barcodeNotFound")}</span>}
    </div>
  )
}
