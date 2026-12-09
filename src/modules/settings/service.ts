import { http } from "@/shared/http/request";
import { emptyLoyalty, type LoyaltyValues } from "./sales/schema";
import type { GroupKey, LocalBackup, LoyaltyPoints, Settings, SettingValue } from "./types";

/** A form's values: each server group as GET /Settings sends it. */
export type Values = Record<string, Record<string, SettingValue>>;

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
};

/** The last settings read, so the screens have something to draw before the first answer arrives. */
let latest: Settings = {};

export const settingsApi = {
  /** Synchronous read for first paint; the real answer follows. */
  snapshot: () => latest,

  get: async () => (latest = await http<Settings>("/Settings")),

  /** Saves one server group, whole. A group with no endpoint (the mail server) is not saved. */
  save: (group: string, data: Record<string, SettingValue>) => (group in ENDPOINT ? http<unknown>(ENDPOINT[group as GroupKey], { method: "PUT", data }) : undefined),

  /** Real endpoint: PUT /Settings/loyalty-points */
  setLoyaltyEnabled: (enableLoyaltyPoints: boolean) => http<unknown>("/Settings/loyalty-points", { method: "PUT", data: { enableLoyaltyPoints } }),

  /** POST /local-database/backup (desktop Local API): writes a .bak at `filePath` on the Local API machine; never overwrites. A big database can take minutes. */
  backupLocalDatabase: (filePath: string) => http<LocalBackup>("/local-database/backup", { method: "POST", data: { filePath }, timeout: 15 * 60_000 }),

  /** Desktop only: a new file name in the Backups folder (from Electron), the backup itself, then the oldest backups beyond the number kept are deleted. */
  backupNow: async () => {
    const filePath = await window.desktop?.backup.newPath();
    if (!filePath) throw new Error("noFolder");
    const result = await settingsApi.backupLocalDatabase(filePath);
    await window.desktop?.backup.done();
    return result;
  },

  /** Real endpoint: POST /zatca-invoices/sell-all-unsent */
  resendUnsent: () => http<{ totalCount?: number; successCount?: number; failedCount?: number }>("/zatca-invoices/sell-all-unsent", { method: "POST" }),
};

/** The loyalty tab's form values: the record as the server sends it (or its defaults until it is read) and the switch. */
export function loyaltyFormOf(rec: LoyaltyPoints | undefined, enabled: boolean | undefined): LoyaltyValues {
  const base = emptyLoyalty.loyalty;
  return {
    enableLoyaltyPoints: enabled === true,
    // Only the form's own fields, so an extra one the server sends (an id) does not count as a change.
    loyalty: rec
      ? {
          calculationScope: rec.calculationScope,
          selectedCategoryIds: rec.selectedCategoryIds ?? [],
          workingDays: rec.workingDays ?? [],
          earningInvoiceAmount: rec.earningInvoiceAmount ?? base.earningInvoiceAmount,
          earnedPoints: rec.earnedPoints ?? base.earnedPoints,
          redemptionPoints: rec.redemptionPoints ?? base.redemptionPoints,
          minimumRedemptionInvoiceAmount: rec.minimumRedemptionInvoiceAmount ?? base.minimumRedemptionInvoiceAmount,
          redemptionDiscountAmount: rec.redemptionDiscountAmount ?? base.redemptionDiscountAmount,
        }
      : base,
  };
}

export const loyaltyApi = {
  get: () => http<LoyaltyPoints>("/LoyaltyPoints"),

  save: async (data: LoyaltyValues, saved: LoyaltyValues) => {
    if (JSON.stringify(data.loyalty) !== JSON.stringify(saved.loyalty)) {
      const all = data.loyalty.calculationScope === "AllCategories";
      await http<unknown>("/LoyaltyPoints", { method: "PUT", data: { ...data.loyalty, selectedCategoryIds: all ? [] : data.loyalty.selectedCategoryIds } });
    }
    if (data.enableLoyaltyPoints !== saved.enableLoyaltyPoints) await settingsApi.setLoyaltyEnabled(data.enableLoyaltyPoints);
  },
};
