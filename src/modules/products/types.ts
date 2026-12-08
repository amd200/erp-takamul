import type { BranchedProductDto, PreparedProductDto, ProductDto, RawMaterialDto } from "./dto"

/** The four item kinds the backend supports, with their endpoint suffix. */
export const PRODUCT_TYPES = ["Direct", "Branched", "Prepared", "RawMatrial"] as const
export type ProductType = (typeof PRODUCT_TYPES)[number]

/** The server's tax calculation: 1 = not applicable, 2 = the price includes tax, 3 = tax is added on top. */
export const TAX_CALCULATION = { NotApplicable: 1, Inclusive: 2, Exclusive: 3 } as const
export type TaxCalculation = (typeof TAX_CALCULATION)[keyof typeof TAX_CALCULATION]

/** `id` is the existing unit row when editing; the server needs it to update instead of adding. */
export type SaleUnit = { id?: number; unitId: number; conversionFactor: number; barcode: string; sellingPrice: number }
/** A recipe line as the server sends it; `componentNameAr` comes with the recipe and the form only shows it. */
export type Component = { componentProductId: number; unitId: number; quantity: number; componentNameAr?: string }
/** A branched item groups existing items; these are the chosen ones. */
export type BranchChild = { id: number; productNameAr: string; barcode: string; sellingPrice: number }

/** What the product form holds. */
type ProductFields = {
  id: number
  code: number
  productType: ProductType
  productNameAr: string
  productNameEn: string
  productNameUr: string
  description: string
  barcode: string
  categoryId: number | null
  categoryName: string
  baseUnitId: number
  costPrice: number
  sellingPrice: number
  taxId: number
  taxCalculation: TaxCalculation
  taxExemptionReasonId: number | null
  minStockLevel: number
  /** null for kinds that do not hold stock themselves (prepared, branched). */
  balance: number | null
  isActive: boolean
  showInSalesScreen: boolean
  printerName: string | null
  displayOrder: number
  calories: number | null
  imageUrl: string | null
  units: SaleUnit[]
  components: Component[]
  children: BranchChild[]
  purchaseUnitId: number | null
  conversionFactor: number | null
}

/** What the form sends; `image` is a new file, or the current image's URL to keep it. */
export type ProductInput = Omit<ProductFields, "id" | "code" | "balance" | "categoryName" | "imageUrl"> & { image: File | string | null }

export type ProductQuery = { page: number; pageSize: number; searchTerm?: string; barcode?: string; productType?: ProductType; categoryId?: number; sortBy?: string; sortDescending?: boolean }

/** Options the form passes along: the branch's tax mode decides which tax fields are sent. */

/**
 * An item as the server sends it. Each kind has its own endpoint with a few fields of its own, so this is the union of them:
 * prepared items add `components`, raw materials `purchaseUnitId` and `conversionFactor`, branched items `children`.
 */
export type Product = ProductDto & Partial<Pick<PreparedProductDto, "components">> & Partial<Omit<RawMaterialDto, keyof ProductDto>> & Partial<Pick<BranchedProductDto, "children">>
