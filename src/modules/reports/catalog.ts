import type { ComponentType } from "react"
import {
  ArrowLeftRight, BarChart3, Boxes, CalendarDays, ClipboardList, Clock, FileText, History, PackageSearch, Receipt, RotateCcw,
  ScanBarcode, ShoppingBag, TrendingUp, TriangleAlert, Truck, UserRound, Users, Wallet,
} from "lucide-react"
import type { CatalogEntry } from "./types"

type Page = () => Promise<{ default: ComponentType }>

/**
 * Every report, in the order the current system lists them. The report opens at `/reports/<id>`; its card shows the
 * title (`reports.<titleKey>`), the description (`reports.d.<id>`) and the icon. Each category checks its own permission.
 */
export const REPORTS: (CatalogEntry & { page: Page })[] = [
  { id: "net-sales", category: "sales", icon: TrendingUp, titleKey: "net_sales_report", page: () => import("./pages/NetSalesReport") },
  { id: "sales-by-invoice", category: "sales", icon: FileText, titleKey: "sales_by_invoice", page: () => import("./pages/SalesByInvoiceReport") },
  { id: "sales-by-day", category: "sales", icon: CalendarDays, titleKey: "sales_by_day", page: () => import("./pages/SalesByDayReport") },
  { id: "item-sales", category: "sales", icon: ScanBarcode, titleKey: "item_sales_report", page: () => import("./pages/ItemSalesReport") },
  { id: "products-sales", category: "sales", icon: Boxes, titleKey: "products_sales_report", page: () => import("./pages/ProductsSalesReport") },
  { id: "shifts", category: "sales", icon: Clock, titleKey: "shifts_report", page: () => import("./pages/ShiftsReport") },
  { id: "sales-returns", category: "sales", icon: RotateCcw, titleKey: "sales_returns_report", page: () => import("./pages/SalesReturnsReport") },
  { id: "employee-sales", category: "sales", icon: Users, titleKey: "employee_sales_report", page: () => import("./pages/EmployeeSalesReport") },

  { id: "best-sellers", category: "items", icon: BarChart3, titleKey: "top_selling_product_report", page: () => import("./pages/BestSellersReport") },
  { id: "item-movement", category: "items", icon: ArrowLeftRight, titleKey: "item_movement_report", page: () => import("./pages/ItemMovementReport") },
  { id: "low-stock", category: "items", icon: TriangleAlert, titleKey: "stock_alerts_report", page: () => import("./pages/LowStockReport") },
  { id: "stock-balance", category: "items", icon: PackageSearch, titleKey: "stock_balance_report", page: () => import("./pages/StockBalanceReport") },

  { id: "purchases-by-invoice", category: "purchases", icon: Receipt, titleKey: "purchases_by_invoice", page: () => import("./pages/PurchasesByInvoiceReport") },
  { id: "purchases-by-day", category: "purchases", icon: CalendarDays, titleKey: "purchases_by_day", page: () => import("./pages/PurchasesByDayReport") },
  { id: "products-purchases", category: "purchases", icon: Boxes, titleKey: "products_purchases_report", page: () => import("./pages/ProductsPurchasesReport") },
  { id: "item-purchases", category: "purchases", icon: ShoppingBag, titleKey: "item_purchases_report", page: () => import("./pages/ItemPurchasesReport") },

  { id: "customer-statement", category: "customers", icon: UserRound, titleKey: "customer_account_statement", page: () => import("./pages/CustomerStatementReport") },
  { id: "customer-item-sales", category: "customers", icon: Users, titleKey: "customer_item_sales_report", page: () => import("./pages/CustomerItemSalesReport") },

  { id: "supplier-statement", category: "suppliers", icon: Truck, titleKey: "supplier_statement", page: () => import("./pages/SupplierStatementReport") },
  { id: "supplier-item-purchases", category: "suppliers", icon: History, titleKey: "supplier_item_purchases_report", page: () => import("./pages/SupplierItemPurchasesReport") },

  { id: "expenses-detail", category: "expenses", icon: Wallet, titleKey: "expenses_report", page: () => import("./pages/ExpensesDetailReport") },

  { id: "profit", category: "profits", icon: ClipboardList, titleKey: "profit_report", page: () => import("./pages/ProfitReport") },
]
