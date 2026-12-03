import type { DiscountKind, InvoiceLine, ItemDto, Payment, PaymentStatus, Totals } from "./types";

const round = (n: number) => Math.round(n * 100) / 100;

/** One line, after its own discount: net (before tax), tax, total. */
export function lineAmounts(l: Pick<InvoiceLine, "quantity" | "unitPrice" | "taxPercentage" | "taxCalculation" | "discountKind" | "discount" | "categoryDiscount">) {
  const unitNet = l.taxCalculation === 2 ? l.unitPrice / (1 + l.taxPercentage / 100) : l.unitPrice;
  const gross = unitNet * (l.quantity || 0);
  const c = l.categoryDiscount;
  const want = c ? (c.kind === "percent" ? (gross * c.value) / 100 : c.value * (l.quantity || 0)) : l.discountKind === "percent" ? (gross * (l.discount || 0)) / 100 : l.discount || 0;
  const discount = Math.min(gross, want);
  const net = gross - discount;
  const tax = l.taxCalculation === 1 ? 0 : (net * l.taxPercentage) / 100;
  return { gross: round(gross), discount: round(discount), net: round(net), tax: round(tax), total: round(net + tax) };
}

/**
 * Invoice totals. The invoice-level discount comes off the taxable base and reduces tax
 * proportionally, as the e-invoice rules require. With `taxInclusive` (sales.enableReverseInvoiceDiscount) it comes off
 * the total after tax instead, and the tax shrinks by the same ratio.
 */
export function invoiceTotals(lines: InvoiceLine[], invoiceDiscountKind: DiscountKind = "value", invoiceDiscountInput = 0, taxInclusive = false): Totals {
  const parts = lines.map(lineAmounts);
  const netBeforeInvoiceDiscount = parts.reduce((s, p) => s + p.net, 0);
  const lineDiscounts = parts.reduce((s, p) => s + p.discount, 0);
  const tax = parts.reduce((s, p) => s + p.tax, 0);
  const discountBase = taxInclusive ? netBeforeInvoiceDiscount + tax : netBeforeInvoiceDiscount;
  const invoiceDiscountAmount = Math.min(discountBase, invoiceDiscountKind === "percent" ? (discountBase * (invoiceDiscountInput || 0)) / 100 : invoiceDiscountInput || 0);
  const remainingRatio = discountBase > 0 ? (discountBase - invoiceDiscountAmount) / discountBase : 0;
  return { subTotal: round(netBeforeInvoiceDiscount + lineDiscounts), discount: round(lineDiscounts + invoiceDiscountAmount), tax: round(tax * remainingRatio), grandTotal: round(taxInclusive ? discountBase - invoiceDiscountAmount : netBeforeInvoiceDiscount - invoiceDiscountAmount + tax * remainingRatio) };
}

/** A tax-inclusive invoice discount cannot be more than the total it comes off. */
export function discountOverTotal(lines: InvoiceLine[], kind: DiscountKind, value: number) {
  const { grandTotal } = invoiceTotals(lines);
  return (kind === "percent" ? (grandTotal * (value || 0)) / 100 : value || 0) > grandTotal + 0.005;
}

export const paidOf = (payments: Pick<Payment, "amount">[]) => round(payments.reduce((s, p) => s + p.amount, 0));

export function paymentStatus(grandTotal: number, paid: number, returnedTotal = 0): PaymentStatus {
  if (returnedTotal > 0 && returnedTotal >= grandTotal) return "Refunded";
  if (paid <= 0) return "Unpaid";
  return paid + 0.005 >= grandTotal - returnedTotal ? "Paid" : "Partial";
}

/**
 * A saved invoice item as an editable line (held sales and debit notes start from the invoice's items). The server
 * returns the unit price in the item's configured tax mode and a flat discount per unit.
 */
export const editorLineOf = (d: ItemDto): InvoiceLine => ({
  productId: d.productId,
  taxId: d.taxId ?? undefined,
  unitId: d.unitId ?? 0,
  productName: d.productName ?? "",
  unitName: d.unitName ?? "",
  quantity: d.quantity,
  unitPrice: d.unitPrice ?? 0,
  taxPercentage: d.taxPercentage ?? 0,
  taxCalculation: d.taxCalculation === 1 || d.taxCalculation === 2 || d.taxCalculation === 3 ? d.taxCalculation : 1,
  ...(d.discountPercentage ? { discountKind: "percent", discount: d.discountPercentage } : { discountKind: "value", discount: (d.discountValue ?? 0) * d.quantity }),
});
