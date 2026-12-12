import { activeBranchId, canManageAllBranches, useAuthStore } from "@/shared/auth/authStore";
import { http } from "@/shared/http/request";
import { fetchAllPages, toFormData, type PagedResult } from "@/shared/http/paged";
import type { ImportResultDto } from "./dto";
import { TAX_CALCULATION, type Product, type ProductInput, type ProductQuery, type ProductType } from "./types";

/** Image: a new file is uploaded; on edit, keeping the old one sends its URL as ImageUrl. */
const imageFields = (image: ProductInput["image"], editing: boolean) => (image instanceof File ? { Image: image } : editing && typeof image === "string" && image ? { ImageUrl: image } : {});

/** An exempt item (it has an exemption reason) is sent as NotApplicable. */
const taxFields = (p: ProductInput) => ({
  TaxId: p.taxId || undefined,
  TaxCalculation: p.taxExemptionReasonId ? TAX_CALCULATION.NotApplicable : p.taxCalculation,
  TaxExemptionReasonId: p.taxExemptionReasonId ?? undefined,
});

const sellingFields = (p: ProductInput) => ({
  barcode: p.barcode,
  baseUnitId: p.baseUnitId,
  sellingPrice: p.sellingPrice,
  showInSalesScreen: p.showInSalesScreen,
});

type Ctx = { editing: boolean; branchId?: number | null };
const head = (p: ProductInput, { editing, branchId }: Ctx) => ({
  ...(editing ? {} : { BranchId: branchId }),
  productNameAr: p.productNameAr,
  productNameEn: p.productNameEn,
  productNameUr: p.productNameUr,
  description: p.description,
  categoryId: p.categoryId,
  printerName: p.printerName,
  displayOrder: p.displayOrder,
  calories: p.calories,
});

export function toDirectForm(p: ProductInput, ctx: Ctx) {
  return toFormData({
    ...head(p, ctx),
    ...sellingFields(p),
    costPrice: p.costPrice,
    minStockLevel: p.minStockLevel,
    ...taxFields(p),
    ...imageFields(p.image, ctx.editing),
    // Units travel as one JSON field; the server also accepts Units[0].UnitId style, but JSON is simpler.
    Units: JSON.stringify(p.units.map((u) => ({ ...(u.id ? { id: u.id } : {}), unitId: u.unitId, isBaseUnit: false, conversionFactor: u.conversionFactor, barcode: u.barcode, sellingPrice: u.sellingPrice }))),
  });
}

export function toPreparedForm(p: ProductInput, ctx: Ctx) {
  return toFormData({
    ...head(p, ctx),
    ...sellingFields(p),
    ...taxFields(p),
    ...imageFields(p.image, ctx.editing),
    Components: JSON.stringify(p.components.map((c) => ({ componentProductId: c.componentProductId, unitId: c.unitId, quantity: c.quantity }))),
  });
}

export function toBranchedForm(p: ProductInput, ctx: Ctx) {
  return toFormData({ ...head(p, ctx), ChildrenIds: p.children.map((c) => c.id), ...imageFields(p.image, ctx.editing) });
}

export const toRawJson = (p: ProductInput, branchId?: number | null) => ({
  ...(branchId ? { branchId } : {}),
  productNameAr: p.productNameAr,
  costPrice: p.costPrice,
  purchaseUnitId: p.purchaseUnitId,
  conversionFactor: p.conversionFactor,
  displayOrder: p.displayOrder,
  calories: p.calories,
  productNameEn: p.productNameEn || null,
  productNameUr: p.productNameUr || null,
  baseUnitId: p.baseUnitId || null,
});

const PATH: Record<ProductType, string> = { Direct: "direct", Prepared: "prepared", Branched: "branched", RawMatrial: "raw-material" };

export const productsApi = {
  /** One page for the list screen; search, type and category are filtered on the server. */
  page: async (q: ProductQuery) => {
    return http<PagedResult<Product>>("/Products", {
      params: { Page: q.page, PageSize: q.pageSize, SearchTerm: q.searchTerm || undefined, Barcode: q.barcode || undefined, ProductType: q.productType, CategoryId: q.categoryId, SortBy: q.sortBy, SortDescending: q.sortBy ? q.sortDescending : undefined },
    });
  },

  /** The items a scanned barcode belongs to: the server matches it exactly, on the item or on one of its sale units (a few rows at most). */
  byBarcode: async (code: string) => (await productsApi.page({ page: 1, pageSize: 5, barcode: code })).items,

  /** Every item. Only the demo reports still need the whole catalog; screens search (`page`) or read by id (`get`). */
  list: () => fetchAllPages<Product>("/Products"),

  /** Every raw material, each with its base and purchase units (ids and names). */
  rawMaterials: () => fetchAllPages<Product>("/Products/raw-material"),

  /** Full details from the kind's own endpoint. Without a known kind, the generic record tells it first. */
  get: async (id: number, knownType?: ProductType): Promise<Product> => {
    const type = knownType ?? (await http<Product>(`/Products/${id}`)).productType ?? "Direct";
    const item = await http<Product>(`/Products/${PATH[type]}/${id}`);
    // The kind endpoints of direct and prepared items do not repeat the kind.
    return type === "Prepared" || type === "Direct" ? { ...item, productType: type } : item;
  },

  save: (input: ProductInput, id: number | undefined) => {
    const editing = id != null;
    const url = `/Products/${PATH[input.productType]}${editing ? `/${id}` : ""}`;
    const method = editing ? "PUT" : "POST";
    // A new item lands in the branch picked in its form (multi-branch users; the header's branch until they pick), others get their own.
    // The server lets the X-Branch-Id header beat the BranchId in the body, so the same branch goes out as the header too.
    const branchId = editing ? null : (activeBranchId() ?? useAuthStore.getState().session?.branchId);
    const headers = branchId && canManageAllBranches(useAuthStore.getState().session) ? { "X-Branch-Id": String(branchId) } : undefined;
    switch (input.productType) {
      case "RawMatrial":
        return http(url, { method, headers, data: toRawJson(input, branchId) });
      case "Branched":
        return http(url, { method, headers, data: toBranchedForm(input, { editing, branchId }) });
      case "Prepared":
        return http(url, { method, headers, data: toPreparedForm(input, { editing, branchId }) });
      default:
        return http(url, { method, headers, data: toDirectForm(input, { editing, branchId }) });
    }
  },

  /** Cost of a recipe from the server, which converts each material's unit to its cost. */
  preparedCost: async (components: { componentProductId: number; unitId: number; quantity: number }[]) =>
    (
      await http<{ totalCost: number }>("/Products/calculate-prepared-cost", {
        method: "POST",
        data: components.map((c) => ({ componentProductId: c.componentProductId, unitId: c.unitId, quantity: c.quantity })),
      })
    ).totalCost,

  remove: (id: number) => http<{ message: string }>(`/Products/${id}`, { method: "DELETE" }),

  importExcel: async (file: File) => await http<{ message: string; data: ImportResultDto }>("/ProductImport/import-excel", { method: "POST", data: toFormData({ file }) }),

  template: () => http<Blob>("/ProductImport/template", { responseType: "blob" }),
};
