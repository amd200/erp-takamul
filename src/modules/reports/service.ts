import { http } from "@/shared/http/request"
import type {
  Branched, Page, DailyPurchasesReport, DailySalesReport, EmployeeSalesReport, ExpensesReport, InventoryStockReport, ItemSalesReport, MovementReport, NetSalesReport, PartyInvoicesReport, ProductPurchasesReport, ProductsPurchasesReport, ProductsSalesReport, ProfitReport, PurchaseInvoiceRow, SalesInvoicesReport, SalesReturnsReport, Sort, Statement, StockAlertsReport, TopSellingReport, CustomerMovementParams, CustomerMovementResponse, CustomerMovementItem,
} from "./types"

/** The server's report endpoints, as they answer. */
const BASE = "/reports/products"

export const salesInvoices = (p: Branched & Sort & { from: string; to: string }) => http<SalesInvoicesReport>(`${BASE}/SalesInvoices`, { params: p })
export const dailySales = (p: Branched & Sort & { from: string; to: string }) => http<DailySalesReport>(`${BASE}/DailySales`, { params: p })
/** `productCode` is matched against the product's id by the server. */
export const itemSales = (p: Branched & Sort & { productCode: number | string; from: string; to: string }) => http<ItemSalesReport>(`${BASE}/ProductSalesForBrunch`, { params: p })
export const productsSales = (p: Branched & Sort & { from: string; to: string }) => http<ProductsSalesReport>(`${BASE}/ProductsSales`, { params: p })
export const salesReturns = (p: Branched & Sort & Page & { From: string; To: string }) => http<SalesReturnsReport>(`${BASE}/SalesReturn`, { params: p })
export const employeeSales = (p: Branched & Sort & Page & { From: string; To: string; EmployeeId?: number | string }) => http<EmployeeSalesReport>(`${BASE}/employee-sales`, { params: p })
export const netSales = (p: Sort & { BranchId?: number | null; From: string; To: string; Page?: number; PageSize?: number; Type?: "Sales" | "SalesReturn" }) => http<NetSalesReport>(`${BASE}/NetSales`, { params: p })
export const dailyPurchases = (p: Branched & Sort & { from: string; to: string }) => http<DailyPurchasesReport>(`${BASE}/DailyPurchases`, { params: p })
export const purchaseInvoices = (p: Branched & Sort & { from: string; to: string }) => http<PurchaseInvoiceRow[]>(`${BASE}/PurchaseInvoices`, { params: p })
export const productsPurchases = (p: Branched & Sort & { from: string; to: string }) => http<ProductsPurchasesReport>(`${BASE}/ProductsPurchases`, { params: p })
/** `productID` is the product's id. */
export const productPurchases = (p: Branched & Sort & { productID: number | string; from: string; to: string }) => http<ProductPurchasesReport>(`${BASE}/ProductPurchases`, { params: p })
export const customerStatement = (p: Page & Sort & { customerId: number | string; from: string; to: string; type?: string }) => http<Statement>(`${BASE}/CustomerStatement`, { params: p })
export const supplierStatement = (p: Page & Sort & { supplierId: number | string; from: string; to: string; type?: string }) => http<Statement>(`${BASE}/SupplierStatement`, { params: p })
export const expensesReport = (p: Branched & Page & Sort & { FromDate: string; ToDate: string; ItemId?: number | string; TreasuryId?: number | string }) => http<ExpensesReport>(`${BASE}/ExpensesReport`, { params: p })
export const profitReport = (p: Branched & { from: string; to: string }) => http<ProfitReport>(`${BASE}/Profit`, { params: p })
/** Answers a bare empty array when the page has no rows. */
export const topSelling = (p: Branched & Page & Sort & { from: string; to: string }) => http<TopSellingReport | never[]>(`${BASE}/TopSelling`, { params: p })
export const productMovement = (p: Branched & Sort & { productId: number | string; from: string; to: string }) => http<MovementReport>(`${BASE}/movement`, { params: p })
export const inventoryStock = (p: Branched & Page & Sort & { from?: string; to?: string }) => http<InventoryStockReport>(`${BASE}/InventoryStock`, { params: p })
export const stockAlerts = (p: Branched & Sort) => http<StockAlertsReport>(`${BASE}/StockAlerts`, { params: p })
export const customerSalesDetails = (p: Branched & Page & { customerId: number | string; from: string; to: string }) => http<PartyInvoicesReport>(`${BASE}/CustomerSalesDetails`, { params: p })
export const supplierPurchaseDetails = (p: Branched & Page & { supplierId: number | string; from: string; to: string }) => http<PartyInvoicesReport>(`${BASE}/SupplierPurchaseDetails`, { params: p })

/** GET /reports/CustomerMovement: what a customer bought, product by product, with their running totals. */
export const customerMovement = (p: CustomerMovementParams) => http<CustomerMovementResponse>("/reports/CustomerMovement", {
  params: { CustomerId: p.customerId, From: p.from, To: p.to, Page: p.page, PageSize: p.pageSize, SortBy: p.sortBy ?? "date", SortDescending: p.sortDescending ?? true },
})

/** Every page of the customer movement, for printing and Excel. */
export async function customerMovementAll(p: Omit<CustomerMovementParams, "page" | "pageSize">) {
  const items: CustomerMovementItem[] = []
  for (let page = 1; page < 500; page++) {
    const res = await customerMovement({ ...p, page, pageSize: 100 })
    items.push(...(res.items ?? []))
    if (!res.items?.length || items.length >= res.totalCount) break
  }
  return items
}
