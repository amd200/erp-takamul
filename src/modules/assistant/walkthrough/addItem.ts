import type { Walkthrough } from "./types"

/** The barcode field's own «توليد» button (the button that ends the field). */
const generateButton = (root: HTMLElement) => root.querySelector("#barcode")?.closest("[data-slot=field]")?.querySelector("button")

/**
 * «كيف أضيف صنفاً جديداً؟» on the real screens, about 17.6 s to match its narration. The typed values are sample data
 * (content, like the mock articles); the step texts name the screens' own labels through their i18n keys.
 */
export const addItemWalkthrough: Walkthrough = {
  id: "addItem",
  title: "assistant.walkthroughs.addItem.title",
  path: "/products",
  load: () => import("./addItemScene"),
  audioUrl: "/assistant/audio/add-item.wav",
  steps: [
    { key: "assistant.walkthroughs.addItem.s1", labels: { page: "products.listTitle", button: "products.add" } },
    { key: "assistant.walkthroughs.addItem.s2", labels: { field: "products.nameAr" } },
    { key: "assistant.walkthroughs.addItem.s3", labels: { field: "products.nameEn" } },
    { key: "assistant.walkthroughs.addItem.s4", labels: { button: "products.generate", field: "products.barcode" } },
    { key: "assistant.walkthroughs.addItem.s5", labels: { field: "products.category" } },
    { key: "assistant.walkthroughs.addItem.s6", labels: { a: "products.cost", b: "products.sellingPrice" } },
    { key: "assistant.walkthroughs.addItem.s7", labels: { field: "products.baseUnit" } },
    { key: "assistant.walkthroughs.addItem.s8", labels: { button: "products.save" } },
  ],
  actions: [
    { step: 0, action: "click", target: '[data-page-header] a[href="/products/create"]', ms: 1800 },
    { step: 1, action: "type", target: "#productNameAr", value: "عصير برتقال", ms: 2000 },
    { step: 2, action: "type", target: "#productNameEn", value: "Orange Juice", ms: 1800 },
    { step: 3, action: "click", target: generateButton, ms: 1500 },
    { step: 4, action: "select", target: "#categoryId", value: "مشروبات", ms: 1500 },
    { step: 5, action: "type", target: "#costPrice", value: "3.5", ms: 1300 },
    { step: 5, action: "type", target: "#sellingPrice", value: "5", ms: 1200 },
    { step: 6, action: "select", target: "#baseUnitId", value: "حبة", ms: 1600 },
    { step: 7, action: "tap", target: 'button[type="submit"]', toast: "common.saved", ms: 1400 },
    { step: 7, action: "move", target: 'button[type="submit"]', ms: 3500 },
  ],
}
