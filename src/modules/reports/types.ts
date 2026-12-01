import type { LucideIcon } from "lucide-react"

/** Shapes of the server's report endpoints (GET /reports/products/* and /reports/CustomerMovement), as they answer. */
export type Sort = { SortBy?: string; SortDescending?: boolean }
export type Branched = { branchid?: number | string | null }
export type Page = { Page?: number; PageSize?: number }
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number; totalPages: number }

export type SalesInvoiceRow = { invoiceNumber: string; invoiceDate: string; customerName: string; branchName: string; subTotal: number; discountAmount: number; taxAmount: number; grandTotal: number; paidAmount: number; remainingAmount: number; paymentType: string }
export type SalesInvoicesReport = Paged<SalesInvoiceRow> & { totals: { totalInvoices: number; totalSubTotal: number; totalDiscount: number; finalTotal: number; totalPaid: number; totalRemaining: number } }
export type DailySalesRow = { date: string; totalInvoices: number; totalSales: number; totalDiscount: number; totalTax: number; netSales: number; branchid: number | null }
export type DailySalesReport = Paged<DailySalesRow> & { totals: { totalInvoices: number; totalSales: number; totalDiscount: number; totalTax: number; netSales: number } }
export type ItemSalesRow = { invoiceNumber: string; invoiceDate: string; quantity: number; unitPrice: number; subTotal: number; discount: number; taxAmount: number; netTotal: number }
export type ItemSalesReport = Paged<ItemSalesRow> & { summary: { totalQuantity: number; totalSales: number; totalDiscount: number; totalTax: number; netTotal: number } }
export type ProductsSalesRow = { productId: number; productCode: number; productName: string; categoryName: string; quantitySold: number; totalSales: number; totalCost: number; profit: number }
export type ProductsSalesReport = Paged<ProductsSalesRow> & { totals: { totalQuantity: number; totalSales: number; totalCost: number; totalProfit: number } }
export type SalesReturnRow = { returnInvoiceNumber: string; originalInvoiceNumber: string; returnDate: string; customerName: string; returnTotal: number; reason: string }
export type SalesReturnsReport = { items: SalesReturnRow[]; totalCount: number; totalReturnAmount: number }
export type EmployeeSaleRow = { employeeId: number; employeeName: string; branchName: string; invoicesCount: number; totalSales: number; totalReturns: number; netSales: number }
export type EmployeeSalesReport = { items: EmployeeSaleRow[]; summary: { totalInvoices: number; totalSales: number; totalReturns: number; netSales: number }; totalCount?: number }
export type NetSalesRow = { id: number; type: "Sales" | "SalesReturn"; number: string; date: string; netAmount: number }
export type NetSalesReport = { items: NetSalesRow[]; totalCount: number; page: number; pageSize: number; totalPages: number; salesInvoicesCount?: number; returnInvoicesCount?: number; totalSales: number; totalReturns: number; totalNet: number }
export type DailyPurchaseRow = { date: string; totalInvoices: number; totalPurchases: number; totalDiscount: number; netPurchases: number }
export type DailyPurchasesReport = Paged<DailyPurchaseRow> & { totals: { totalInvoices: number; totalPurchases: number; totalDiscount: number; netPurchases: number } }
export type PurchaseInvoiceRow = { invoiceNumber: string; invoiceDate: string; supplierName: string; subTotal: number; discountAmount: number; grandTotal: number; paidAmount: number; remainingAmount: number }
export type PurchaseInvoicesReport = Paged<PurchaseInvoiceRow> & { totals: { totalInvoices: number; totalSubTotal: number; totalDiscount: number; grandTotal: number; paidAmount: number; remainingAmount: number } }
export type ProductsPurchasesRow = { barcode: string; productName: string; purchasesCount: number; totalPurchases: number }
export type ProductsPurchasesReport = { details: ProductsPurchasesRow[]; summary: { grandTotalPurchases: number } }
export type ProductPurchaseRow = { productId: number; productCode: number; productName: string; supplierName: string; quantity: number; unitPrice: number; totalCost: number }
export type ProductPurchasesReport = Paged<ProductPurchaseRow> & { summary: { totalQuantity: number; totalPurchasesCost: number } }
export type StatementRow = { date: string; transactionType: string; docNumber: string; debit: number; credit: number; balance: number; notes: string }
export type Statement = Paged<StatementRow> & { openingBalance: number; totalDebit: number; totalCredit: number; closingBalance: number }
export type ExpenseRow = { id: number; expenseDate: string; expenseTypeName: string; amount: number; treasuryName: string; notes: string }
export type ExpensesReport = { data: ExpenseRow[]; totalCount: number; totalAmount: number; pageNumber: number; pageSize: number }
export type ProfitReport = { totalSales: number; totalCost: number; grossProfit: number; totalExpenses: number; netProfit: number; profitMargin: number }
export type TopSellingRow = { productId: number; productName: string; barcode: string | null; sellingPrice: number; totalQuantitySold: number; totalSales: number }
export type TopSellingReport = { items: TopSellingRow[]; totalCount: number }
export type MovementRow = { productId: number; productNameAr: string; barcode: string; invoiceNo: string; transDate: string; transType: string; quantityBefore: number; qtyIn: number; qtyOut: number; runningBalance: number }
export type MovementReport = Paged<MovementRow> & { totals: { totalQtyIn: number; totalQtyOut: number; netQty: number; closingBalance: number } }
export type StockRow = { productId: number; productCode: number; productName: string; categoryName: string; currentBalance: number; costPrice: number; salePrice: number; totalCost: number; totalSale: number }
export type InventoryStockReport = Paged<StockRow> & { totalQty: number; totalCost: number; totalSale: number }
export type StockAlertRow = { productId: number; productCode: number; productName: string; currentQty: number; minStockLevel: number; shortageQty: number }
export type StockAlertsReport = Paged<StockAlertRow> & { totals: { productsCount: number; currentQty: number; minStockLevel: number; shortageQty: number } }
export type PartyInvoice = { invoiceId: number; invoiceNumber: string; date: string; totalAmount: number; paidAmount: number; remainingAmount: number; items: { productName: string; quantity: number; price?: number; unitCost?: number; total?: number; totalCost?: number }[] }
export type PartyInvoicesReport = Paged<PartyInvoice>

export type CustomerMovementItem = { date: string; invoiceNumber: string; customerCompanionId: number | null; customerCompanionName: string | null; productName: string; quantity: number; salesTotal: number }
export type CustomerMovementResponse = { totalDebit: number; totalCredit: number; indebtedness: number; items: CustomerMovementItem[]; totalCount: number; pageNumber: number; pageSize: number }
export type CustomerMovementParams = { customerId: number; from: string; to: string; page: number; pageSize: number; sortBy?: string; sortDescending?: boolean }

// ── The report catalogue ──
export const REPORT_CATEGORIES = ["items", "sales", "purchases", "customers", "suppliers", "expenses", "profits"] as const
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]
export type CatalogEntry = { id: string; category: ReportCategory; icon: LucideIcon; titleKey: string }
