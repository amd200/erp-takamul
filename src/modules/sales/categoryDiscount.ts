import type { Product } from "@/modules/products/types"
import type { InvoiceLine } from "./types"

/**
 * The server replaces a sold item's own discount with the active discount of its category (a percentage, or a flat amount
 * per unit), so the screen has to show the same. The item arrives with that discount.
 */
export function categoryDiscountOf(p: Product): Pick<InvoiceLine, "categoryDiscount"> {
  return p.hasCategoryDiscount ? { categoryDiscount: { kind: p.categoryDiscountType === "Percentage" ? "percent" : "value", value: p.categoryDiscountValue ?? 0 } } : {}
}
