import type { LucideIcon } from "lucide-react"

/** Shapes of the server's report endpoints (GET /reports/products/* and /reports/CustomerMovement), as they answer (ERP.DAL/ERP.BLL report DTOs, camelCase). */
export type Sort = { SortBy?: string; SortDescending?: boolean }
export type Branched = { branchid?: number | string | null }
export type Page = { Page?: number; PageSize?: number }
/** PaginatedResult<T> (sales returns, employee sales, net sales). */
export type Paginated<T> = { items: T[]; totalCount: number; page: number; pageSize: number; totalPages: number }
/** PagedResult<T> (top selling, statements, stock balance, party invoice details). */
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number }
/** Lists the controller wraps as `{ data, totalCount, totals }` (daily sales/purchases, sales invoices, movement, stock alerts); every row, no paging. */
export type DataWithTotals<T, Totals> = { data: T[]; totalCount: number; totals: Totals }

// ── Sales ──
export type SalesInvoiceRow = { date: string; orderNumber: string; customerName: string; subTotal: number; discountAmount: number; grandTotal: number; paidAmount: number; remainingAmount: number; paymentStatus: string }
export type SalesInvoicesReport = DataWithTotals<SalesInvoiceRow, { totalInvoices: number; totalSubTotal: number; totalDiscount: number; finalTotal: number; totalPaid: number; totalRemaining: number }>
export type DailySalesRow = { date: string; totalInvoices: number; totalSales: number; totalDiscount: number; totalTax: number; netSales: number; branchid: number | null }
export type DailySalesReport = DataWithTotals<DailySalesRow, { totalInvoices: number; totalSales: number; totalDiscount: number; totalTax: number; netSales: number }>
/** ProductSalesForBrunch: every row (`details`) and a `summary`. */
export type ItemSalesRow = { date: string; orderNumber: string; quantitySold: number; totalSales: number; totalPurchases: number }
export type ItemSalesReport = { details: ItemSalesRow[]; summary: { totalOperations: number; totalQuantitySold: number; totalSales: number; totalPurchases: number } }
export type ProductsSalesRow = { barcode: string | null; productName: string | null; salesCount: number; totalSales: number }
export type ProductsSalesReport = { details: ProductsSalesRow[]; summary: { grandTotalSales: number } }
export type SalesReturnRow = { returnId: number; returnNumber: string; salesOrderNumber: string; returnDate: string; customerName: string; returnStatus: string; refundStatus: string; subTotal: number; discountAmount: number; taxAmount: number; grandTotal: number; refundedAmount: number; createdBy: string }
export type SalesReturnsReport = Paginated<SalesReturnRow> & { totalGrand: number; totalInvoices: number }
export type EmployeeSaleRow = { employeeId: number; employeeName: string; orderNumber: string; orderDate: string; customerName: string; subTotal: number; discountAmount: number; taxAmount: number; grandTotal: number; orderStatus: string; paymentStatus: string }
export type EmployeeSalesReport = Paginated<EmployeeSaleRow> & { totalSales: number; totalAmount: number; totalInvoices: number }
export type NetSalesRow = { id: number; type: "Sales" | "SalesReturn"; number: string; date: string; grandTotal: number }
export type NetSalesReport = Paginated<NetSalesRow> & { salesInvoicesCount: number; returnInvoicesCount: number; totalSales: number; totalReturns: number; netSales: number }

// ── Purchases ──
export type DailyPurchaseRow = { date: string; totalInvoices: number; totalPurchases: number; totalDiscount: number; netPurchases: number }
export type DailyPurchasesReport = DataWithTotals<DailyPurchaseRow, { totalInvoices: number; totalPurchases: number; totalDiscount: number; netPurchases: number }>
/** PurchaseInvoices answers a bare list, with no totals. */
export type PurchaseInvoiceRow = { date: string; orderNumber: string; supplierName: string; subTotal: number; discountAmount: number; grandTotal: number; paidAmount: number; remainingAmount: number; paymentStatus: string }
export type ProductsPurchasesRow = { barcode: string | null; productName: string | null; purchasesCount: number; totalPurchases: number }
export type ProductsPurchasesReport = { details: ProductsPurchasesRow[]; summary: { grandTotalPurchases: number; grandTotalSales: number; grandTotal: number } }
export type ProductPurchaseRow = { date: string; orderNumber: string; quantityPurchased: number; totalPurchases: number }
export type ProductPurchasesReport = { details: ProductPurchaseRow[]; summary: { totalOperations: number; totalQuantityPurchased: number; totalPurchases: number } }

// ── Statements, expenses, profit ──
export type StatementRow = { date: string; type: string; reference: string; debit: number; credit: number; balance: number }
export type Statement = Paged<StatementRow> & { totalDebit: number; totalCredit: number; netBalance: number; openingBalance: number; closingBalance: number; balance: number; finalBalance: number }
export type ExpenseRow = { date: string; treasuryName: string; itemName: string; amount: number; notes: string }
export type ExpensesReport = { data: ExpenseRow[]; totalCount: number; totalAmount: number; pageNumber: number; pageSize: number; totalPages: number }
export type ProfitReport = { totalSales: number; totalCostOfSales: number; grossProfit: number; totalExpenses: number; netProfit: number }

// ── Items ──
/** TopSelling answers a bare empty array when the page has no rows. */
export type TopSellingRow = { productId: number; productName: string; barcode: string | null; sellingPrice: number; totalQuantitySold: number; totalSales: number }
export type TopSellingReport = Paged<TopSellingRow>
export type MovementRow = { productId: number; productNameAr: string | null; barcode: string | null; transDate: string; transType: string | null; quantityBefore: number; quantityBeforeOperation: number; balanceBefore: number; qtyBefore: number; qtyIn: number; qtyOut: number; signedQuantity: number; quantity: string; invoiceNo: string | null; runningBalance: number }
export type MovementReport = DataWithTotals<MovementRow, { totalQtyIn: number; totalQtyOut: number; netQty: number; closingBalance: number }>
export type StockRow = { productId: number; barcode: string; productName: string; unitName: string; currentQty: number; costPrice: number; salePrice: number; totalCostValue: number; totalSaleValue: number; unitBalancesSummary: string | null }
export type InventoryStockReport = Paged<StockRow> & { totalQty: number; totalCost: number; totalSale: number }
export type StockAlertRow = { productId: number; productName: string; barcode: string; currentQty: number; minStockLevel: number }
export type StockAlertsReport = DataWithTotals<StockAlertRow, { productsCount: number; currentQty: number; minStockLevel: number; shortageQty: number }>

// ── A customer's sales / a supplier's purchases, invoice by invoice ──
export type PartyInvoice = { invoiceNumber: string; date: string; partyId: number; partyName: string; items: { productId: number; productName: string; quantity: number; lineTotal: number }[]; finalTotal: number }
export type PartyInvoicesReport = Paged<PartyInvoice> & { totalQuantity: number; finalTotal: number; totalInvoices: number }

export type CustomerMovementItem = { date: string; invoiceNumber: string; customerCompanionId: number | null; customerCompanionName: string | null; productName: string; quantity: number; salesTotal: number }
export type CustomerMovementResponse = { totalDebit: number; totalCredit: number; indebtedness: number; items: CustomerMovementItem[]; totalCount: number; pageNumber: number; pageSize: number }
export type CustomerMovementParams = { customerId: number; from: string; to: string; page: number; pageSize: number; sortBy?: string; sortDescending?: boolean }

// ── The report catalogue ──
export const REPORT_CATEGORIES = ["items", "sales", "purchases", "customers", "suppliers", "expenses", "profits"] as const
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]
export type CatalogEntry = { id: string; category: ReportCategory; icon: LucideIcon; titleKey: string }
