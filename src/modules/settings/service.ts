import { http } from "@/shared/http/request"
import { emptyLoyalty, type LoyaltyValues } from "./schema"
import type { GroupKey, LoyaltyPoints, Settings, SettingValue } from "./types"

/** A form's values: field values by the server group they belong to. */
export type Values = Record<string, Record<string, SettingValue>>

/** The PUT that saves each server group. */
const ENDPOINT: Record<GroupKey, string> = {
  generalTab: "/Settings/tabs/general",
  paymentTab: "/Settings/tabs/payment",
  shiftsTab: "/Settings/tabs/shifts",
  printA4Tab: "/Settings/tabs/print-a4",
  operationsTab: "/Settings/tabs/operations",
  tablesTab: "/Settings/tabs/tables",
  salonsTab: "/Settings/tabs/salons",
  printRollTab: "/Settings/tabs/print-roll",
  salesScreenTab: "/Settings/tabs/sales-screen",
  preparationTicketTab: "/Settings/tabs/preparation-ticket",
  preparationScreenTab: "/Settings/tabs/preparation-screen",
  vouchersPrintTab: "/Settings/tabs/vouchers-print",
  purchasesScreenTab: "/Settings/tabs/purchases-screen",
  customersTab: "/Settings/tabs/customers",
  itemsTab: "/Settings/tabs/items",
  suppliersTab: "/Settings/tabs/suppliers",
  appearanceTab: "/Settings/tabs/appearance",
  notificationsTab: "/Settings/tabs/notifications",
  languagesTab: "/Settings/tabs/languages",
  // settings no tab carries yet
  sales: "/Settings/sales",
  print: "/Settings/Printting",
  taxSetting: "/Settings/tax",
  tobaccoFees: "/Settings/tobacco",
  barcodeScale: "/Settings/barcode",
  whatsApp: "/Settings/whatsapp",
}

/** The last settings read, so the screens have something to draw before the first answer arrives. */
let latest: Settings = {}

/** What a form starts with: the server's value for each field of `empty`, else the default. */
export function valuesOf<T extends Values>(empty: T, s: Settings): T {
  return Object.fromEntries(Object.entries(empty).map(([group, fields]) => {
    const held = (s as Record<string, Record<string, SettingValue> | undefined>)[group] ?? {}
    return [group, Object.fromEntries(Object.entries(fields).map(([key, fallback]) => {
      const v = held[key]
      return [key, v === undefined || (v === null && fallback !== null) ? fallback : v]
    }))]
  })) as T
}

/** Whether any field of a group differs from what was saved. */
const differs = (fields: Record<string, SettingValue>, saved: Record<string, SettingValue> | undefined) =>
  Object.entries(fields).some(([key, v]) => v !== saved?.[key])

export const settingsApi = {
  /** Synchronous read for first paint; the real answer follows. */
  snapshot: () => latest,

  get: async () => (latest = await http<Settings>("/Settings")),

  /**
   * Saves what a form changed. The forms hold only the fields their page shows, so each changed server group is merged
   * into a fresh copy of that group and sent back whole with its own PUT; fields the page does not show keep their values.
   */
  save: async (data: Values, saved: Values) => {
    const changed = Object.keys(data).filter(group => group in ENDPOINT && differs(data[group], saved[group]))
    if (changed.length) {
      const fresh = await http<Settings>("/Settings")
      // One request at a time: a failure then leaves the earlier groups saved and the rest untouched.
      for (const group of changed) {
        await http<unknown>(ENDPOINT[group as GroupKey], { method: "PUT", data: { ...fresh[group as GroupKey], ...data[group] } })
      }
    }
    return settingsApi.get()
  },

  /** Real endpoint: PUT /Settings/loyalty-points */
  setLoyaltyEnabled: (enableLoyaltyPoints: boolean) => http<unknown>("/Settings/loyalty-points", { method: "PUT", data: { enableLoyaltyPoints } }),

  /** Real endpoint: POST /zatca-invoices/sell-all-unsent */
  resendUnsent: () => http<{ totalCount?: number; successCount?: number; failedCount?: number }>("/zatca-invoices/sell-all-unsent", { method: "POST" }),
}

/** The loyalty tab's form values: the record as the server sends it (or its defaults until it is read) and the switch. */
export function loyaltyFormOf(rec: LoyaltyPoints | undefined, enabled: boolean | undefined): LoyaltyValues {
  const base = emptyLoyalty.loyalty
  return {
    enableLoyaltyPoints: enabled === true,
    // Only the form's own fields, so an extra one the server sends (an id) does not count as a change.
    loyalty: rec ? {
      calculationScope: rec.calculationScope, selectedCategoryIds: rec.selectedCategoryIds ?? [], workingDays: rec.workingDays ?? [],
      earningInvoiceAmount: rec.earningInvoiceAmount ?? base.earningInvoiceAmount, earnedPoints: rec.earnedPoints ?? base.earnedPoints,
      redemptionPoints: rec.redemptionPoints ?? base.redemptionPoints,
      minimumRedemptionInvoiceAmount: rec.minimumRedemptionInvoiceAmount ?? base.minimumRedemptionInvoiceAmount,
      redemptionDiscountAmount: rec.redemptionDiscountAmount ?? base.redemptionDiscountAmount,
    } : base,
  }
}

export const loyaltyApi = {
  get: () => http<LoyaltyPoints>("/LoyaltyPoints"),

  save: async (data: LoyaltyValues, saved: LoyaltyValues) => {
    if (JSON.stringify(data.loyalty) !== JSON.stringify(saved.loyalty)) {
      const all = data.loyalty.calculationScope === "AllCategories"
      await http<unknown>("/LoyaltyPoints", { method: "PUT", data: { ...data.loyalty, selectedCategoryIds: all ? [] : data.loyalty.selectedCategoryIds } })
    }
    if (data.enableLoyaltyPoints !== saved.enableLoyaltyPoints) await settingsApi.setLoyaltyEnabled(data.enableLoyaltyPoints)
  },
}
