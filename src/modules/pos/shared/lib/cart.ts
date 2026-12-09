import { editorLineOf, invoiceTotals } from "@/modules/sales/totals"
import type { ItemDto } from "@/modules/sales/types"
import type { CartDiscount, CartLine } from "../../types"

/** Totals of the cart, worked out the same way the invoice screens do (tax included in the price or on top of it). */
export const cartTotals = (lines: CartLine[], discount: CartDiscount, taxInclusive = false) => invoiceTotals(lines, discount.kind, discount.value, taxInclusive)

export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.quantity, 0)

/** Two lines are the same line when they sell the same item and unit at the same price, with the same additions and note. */
export const sameLine = (a: Pick<CartLine, "productId" | "unitId" | "productName" | "extras" | "notes" | "unitPrice">, b: typeof a) =>
  a.productId === b.productId && a.unitId === b.unitId && a.unitPrice === b.unitPrice && a.productName === b.productName && a.notes === b.notes
  && a.extras.map((e) => e.id).sort().join() === b.extras.map((e) => e.id).sort().join()

let seq = 0
export const newLineKey = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`

/** A saved POS item as a cart line. The server returns the unit price in the item's configured tax mode. */
export const dineInLineOf = (d: ItemDto, taxInclusive = false): CartLine => {
  const line = editorLineOf(d, taxInclusive)
  return {
    ...line,
    key: newLineKey(), notes: d.notes ?? "", extras: [], imageUrl: null,
  }
}
