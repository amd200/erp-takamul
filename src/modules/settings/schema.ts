import { z } from "zod"

/**
 * Validation only. A tab's form holds the server's own groups as GET /Settings sends them (see tabs.tsx), so only the
 * fields that have a rule are listed here; every group is loose, so the others pass through untouched.
 */
const flag = z.boolean()
const count = (min: number, max: number) =>
  z.number({ error: "validation.number" }).int("validation.wholeNumber").min(min, { message: "validation.minValue" }).max(max, { message: "validation.maxValue" })
const group = <T extends z.core.$ZodLooseShape>(shape: T) => z.looseObject(shape)

export const generalSchema = z.object({ generalTab: group({ rowsPerPage: count(5, 100) }) })
export const appearanceSchema = z.object({
  appearanceTab: group({ itemNameSize: count(1, 99), itemPriceSize: count(1, 99), categorySize: count(1, 99), subItemNameSize: count(1, 99), subItemPriceSize: count(1, 99) }),
})
export const rollSchema = z.object({ printRollTab: group({ printCount: count(1, 5) }) })
export const voucherSchema = z.object({ vouchersPrintTab: group({ voucherPrintCount: count(1, 5) }) })
export const preparationSchema = z.object({ preparationScreenTab: group({ autoReadyOrderTimeInMinutes: count(0, 240) }) })
export const barcodeSchema = z.object({
  barcodeScale: group({
    barcodeTotalCharacters: count(8, 20), barcodeFlagCharacters: count(0, 999999), barcodeStartPosition: count(1, 20),
    barcodeCodeCharactersCount: count(1, 10), barcodeWeightStartPosition: count(1, 20), barcodeWeightCharactersCount: count(1, 10), barcodeDivideWeightBy: count(1, 100000),
  }),
})
export const languagesSchema = z.object({
  languagesTab: group({}).refine((v) => Object.values(v).some(Boolean), { message: "validation.oneLanguage" }),
})
export const tobaccoSchema = z.object({ tobaccoFees: group({ tobaccoFees: z.number({ error: "validation.number" }).min(0, "validation.min0").max(100, "validation.percentMax") }) })
export const emailSchema = z.object({ email: group({ smtpPort: count(1, 65535) }) })

/** The mail server has no field on the server: this form only shows these defaults and is never saved. */
export const emptyEmail = { email: { smtpHost: "smtp.office365.com", smtpPort: 587, smtpEncryption: "TLS", smtpUser: "invoices@takamul.sa", smtpPassword: "" } }

/**
 * The loyalty program: GET|PUT /LoyaltyPoints (one record; 404 = none yet, so the defaults below are shown) plus the
 * on/off switch `enableLoyaltyPoints` from GET /Settings, saved with PUT /Settings/loyalty-points. Field names are the
 * server's. Earning: every `earningInvoiceAmount` of an invoice gives `earnedPoints`. Redemption: every
 * `redemptionPoints` points are worth a `redemptionDiscountAmount` discount on an invoice of at least
 * `minimumRedemptionInvoiceAmount`. Days are `DayOfWeek` names ("Saturday"), as the current system sends them.
 * The rules are the server's: nothing negative, `redemptionPoints` above zero once a minimum or a discount is given,
 * at least one category when the scope is `SelectedCategories`.
 */
const money = z.number({ error: "validation.number" }).min(0, "validation.min0")
const points = z.number({ error: "validation.number" }).int("validation.wholeNumber").min(0, "validation.min0")
export const loyaltySchema = z.object({
  enableLoyaltyPoints: flag,
  loyalty: z.object({
    calculationScope: z.enum(["AllCategories", "SelectedCategories"]),
    selectedCategoryIds: z.array(z.number()),
    workingDays: z.array(z.enum(["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"])).min(1, "settings.loyalty.err.days"),
    earningInvoiceAmount: money,
    earnedPoints: points,
    redemptionPoints: points,
    minimumRedemptionInvoiceAmount: money,
    redemptionDiscountAmount: money,
  }).superRefine((v, ctx) => {
    if (v.calculationScope === "SelectedCategories" && v.selectedCategoryIds.length === 0)
      ctx.addIssue({ code: "custom", path: ["selectedCategoryIds"], message: "validation.pickCategory" })
    if ((v.minimumRedemptionInvoiceAmount > 0 || v.redemptionDiscountAmount > 0) && !(v.redemptionPoints > 0))
      ctx.addIssue({ code: "custom", path: ["redemptionPoints"], message: "settings.loyalty.err.points" })
  }),
})
export type LoyaltyValues = z.infer<typeof loyaltySchema>
/** What the server starts with when there is no record: every category, Saturday to Thursday, zeros. */
export const emptyLoyalty: LoyaltyValues = {
  enableLoyaltyPoints: false,
  loyalty: {
    calculationScope: "AllCategories", selectedCategoryIds: [], workingDays: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
    earningInvoiceAmount: 0, earnedPoints: 0, redemptionPoints: 0, minimumRedemptionInvoiceAmount: 0, redemptionDiscountAmount: 0,
  },
}
