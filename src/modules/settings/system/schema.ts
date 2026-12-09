import { z } from "zod"
import { count, group } from "../rules"

/** Validation for the system settings tabs; see rules.ts. */
export const languagesSchema = z.object({
  languagesTab: group({}).refine((v) => Object.values(v).some(Boolean), { message: "validation.oneLanguage" }),
})
export const tobaccoSchema = z.object({ tobaccoFees: group({ tobaccoFees: z.number({ error: "validation.number" }).min(0, "validation.min0").max(100, "validation.percentMax") }) })
export const emailSchema = z.object({ email: group({ smtpPort: count(1, 65535) }) })

/** The mail server has no field on the server: this form only shows these defaults and is never saved. */
export const emptyEmail = { email: { smtpHost: "smtp.office365.com", smtpPort: 587, smtpEncryption: "TLS", smtpUser: "invoices@takamul.sa", smtpPassword: "" } }
