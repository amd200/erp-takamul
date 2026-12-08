import { TAX_CALCULATION, type Product, type TaxCalculation } from "./types"

export const numOr = (v: number | null | undefined, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d)
/** Tax mode for invoice/cart lines: an exempt item is not applicable, otherwise the item's own mode (tax on top when it has none). */
export const invoiceTaxCalcOf = (d: Pick<Product, "taxCalculation" | "taxExemptionReasonId">): TaxCalculation =>
  d.taxExemptionReasonId || d.taxCalculation === TAX_CALCULATION.NotApplicable ? TAX_CALCULATION.NotApplicable : d.taxCalculation === TAX_CALCULATION.Inclusive ? TAX_CALCULATION.Inclusive : TAX_CALCULATION.Exclusive

/** Price breakdown shown while editing: an inclusive price already contains the tax. */
export function priceBreakdown(price: number, rate: number, calc: TaxCalculation, cost: number) {
  const before = calc === TAX_CALCULATION.Inclusive ? price / (1 + rate / 100) : price
  const tax = before * (rate / 100)
  const after = before + tax
  // Margin = final price (including tax) minus cost, as a percentage of the final price.
  const margin = after > 0 ? ((after - cost) / after) * 100 : 0
  return { before, tax, after, margin }
}

/** Cost of a prepared item: sum of each raw material's cost per base unit times the quantity used. */
export function componentsCost(components: { productId: number; quantity: number }[], costOf: (id: number) => number) {
  return components.reduce((sum, c) => sum + costOf(c.productId) * (c.quantity || 0), 0)
}

/** The price as it is entered and sold: with tax when the item is priced with tax, otherwise before it. */
export const enteredPrice = (d: Pick<Product, "taxCalculation" | "priceAfterTax" | "priceBeforeTax" | "sellingPrice">) =>
  numOr(d.taxCalculation === TAX_CALCULATION.Exclusive ? d.priceBeforeTax ?? d.sellingPrice : d.priceAfterTax ?? d.sellingPrice)
/** The price a card or search result shows: with tax. */
export const listedPrice = (d: Pick<Product, "priceAfterTax" | "sellingPrice">) => numOr(d.priceAfterTax ?? d.sellingPrice)
/** Items shown on the sales screen: switched on, and never raw materials unless the server says so. */
export const showsInSales = (d: Pick<Product, "isActive" | "showInSalesScreen" | "productType">) => d.isActive !== false && (d.showInSalesScreen ?? d.productType !== "RawMatrial")
