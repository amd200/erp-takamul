import { createRoot } from "react-dom/client"
import { QueryClient, QueryClientProvider, type Query } from "@tanstack/react-query"
import { createMemoryRouter, RouterProvider } from "react-router-dom"
import { Direction } from "radix-ui"
import i18n from "i18next"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ThemeProvider } from "@/shared/theme/ThemeProvider"
import { AppLayout } from "@/app/layout/AppLayout"
import ProductsListPage from "@/modules/products/pages/ProductsListPage"
import ProductFormPage from "@/modules/products/pages/ProductFormPage"
import { taxKeys } from "@/modules/taxes/keys"
import type { Category } from "@/modules/categories/types"
import type { Product } from "@/modules/products/types"
import type { Unit } from "@/modules/units/types"
import type { Tax } from "@/modules/taxes/types"
import type { PagedResult } from "@/shared/http/paged"
import type { MountScene } from "./types"

/** Sample lists the demo shows (content, like the mock articles). Category and unit names start with different letters for the pick. */
const CATEGORIES = [
  { id: 1, categoryNameAr: "مشروبات" }, { id: 2, categoryNameAr: "حلويات" }, { id: 3, categoryNameAr: "ألبان" },
].map((c) => ({ branchId: 1, categoryNameEn: null, categoryNameUr: null, description: null, parentCategoryId: null, displayOrder: 0, isActive: 1, imageUrl: null, subCategories: [], ...c })) as Category[]
const UNITS: Unit[] = [{ id: 1, name: "كيلو" }, { id: 2, name: "حبة" }, { id: 3, name: "كرتونة" }]
const TAXES: Tax[] = [{ id: 1, name: "ضريبة القيمة المضافة", amount: 15 }]
const PRODUCTS = [
  ["قهوة عربية", "Arabic Coffee", "مشروبات", 42, "6281035900016", 18, 25],
  ["شاي أخضر", "Green Tea", "مشروبات", 60, "6281035900023", 6, 9.5],
  ["كيك الشوكولاتة", "Chocolate Cake", "حلويات", 12, "6281035900030", 22, 35],
  ["حليب طازج", "Fresh Milk", "ألبان", 80, "6281035900047", 4.25, 6],
  ["كنافة", "Kunafa", "حلويات", 15, "6281035900054", 14, 20],
].map(([productNameAr, productNameEn, categoryName, quantity, barcode, costPrice, sellingPrice], i) =>
  ({ id: i + 1, productNameAr, productNameEn, categoryName, quantity, barcode, costPrice, sellingPrice, productType: "Direct", imageUrl: null, isActive: true }) as unknown as Product)
const PAGE: PagedResult<Product> = { items: PRODUCTS, totalCount: PRODUCTS.length, pageNumber: 1, pageSize: 10 }

/** Queries answered from the samples above, whatever their parameters (the key starts with the prefix). */
const SEEDS: [readonly unknown[], unknown][] = [
  [["products", "page"], PAGE], [["categories", "list"], CATEGORIES], [["units", "list"], UNITS], [taxKeys.list, TAXES],
]
const seedFor = (q: Query) => SEEDS.find(([prefix]) => prefix.every((part, i) => q.queryKey[i] === part))?.[1]

/**
 * Runs the real «إدارة الاصناف» and «إضافة صنف» screens inside the app layout, in their own React root, for the walkthrough.
 * Nothing reaches the server: the query client starts from a copy of the app's own cached data (settings, branches...),
 * the lists the screens show come from the samples above, queries that are not already cached do not run (`enabled: false`
 * by default), and the walkthrough never presses «save». Navigation stays inside a memory router.
 */
export const mount: MountScene = (container, source, path) => {
  const qc = new QueryClient({ defaultOptions: { queries: { enabled: false, staleTime: Infinity, retry: false, refetchOnWindowFocus: false } } })
  for (const q of source.getQueryCache().getAll()) if (q.state.data !== undefined) qc.setQueryData(q.queryKey, q.state.data)
  for (const [key, data] of SEEDS) if (key[0] !== "products") qc.setQueryData(key, data)
  const unsubscribe = qc.getQueryCache().subscribe((e) => {
    if (e.type !== "added") return
    const data = seedFor(e.query)
    if (data !== undefined) queueMicrotask(() => qc.setQueryData(e.query.queryKey, data))
  })

  const router = createMemoryRouter(
    [{ element: <AppLayout />, children: [
      { path: "products", element: <ProductsListPage /> },
      { path: "products/create", element: <ProductFormPage /> },
      { path: "*", element: null },
    ] }],
    { initialEntries: [path] },
  )
  const root = createRoot(container)
  root.render(
    <ThemeProvider>
      <Direction.Provider dir={i18n.dir()}>
        <QueryClientProvider client={qc}>
          <TooltipProvider delayDuration={300}>
            <RouterProvider router={router} />
          </TooltipProvider>
        </QueryClientProvider>
      </Direction.Provider>
    </ThemeProvider>,
  )
  return () => {
    unsubscribe()
    // Unmounting during React's own render is not allowed; leave it to the next task.
    setTimeout(() => { root.unmount(); qc.clear() })
  }
}
