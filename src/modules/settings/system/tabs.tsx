import type { ComponentType } from "react"
import { Coins, Languages, Mail, MessageCircle, Percent, Printer, Send, Truck, type LucideIcon } from "lucide-react"
import type { ZodObject } from "zod"
import { P, type Permission } from "@/shared/permissions/permissions"
import { LIST_SECTIONS } from "../lists"
import type { FieldsProps } from "../components/fields"
import type { Tab } from "../tab"
import type { Values } from "../service"
import { SystemTabForm } from "./SystemTabForm"
import { ZatcaPanel } from "./ZatcaPanel"
import * as f from "./SystemFields"
import * as s from "./schema"

const form = (id: string, icon: LucideIcon, perm: Permission, groups: string[], Fields: ComponentType<FieldsProps>, schema?: ZodObject, defaults?: Values): Tab => ({
  id, icon, perm,
  Body: ({ readOnly }) => <SystemTabForm id={id} icon={icon} groups={groups} Fields={Fields} schema={schema} defaults={defaults} readOnly={readOnly} />,
})
const screen = (id: string, icon: LucideIcon, perm: Permission, Body: Tab["Body"] = LIST_SECTIONS[id]): Tab => ({ id, icon, perm, Body })

const { settings: p } = P

/** The system (site) settings tabs, in the old system's order. */
export const SYSTEM_TABS: Tab[] = [
  form("tobacco", Percent, p.company, ["tobaccoFees"], f.TobaccoFields, s.tobaccoSchema),
  form("languages", Languages, p.company, ["languagesTab"], f.LanguagesFields, s.languagesSchema),
  form("print_routing", Printer, p.printing, ["print"], f.PrintRoutingFields),
  screen("delivery_companies", Truck, p.sales),
  screen("currencies", Coins, p.sales),
  screen("taxes", Percent, p.company),
  form("tax_system", Percent, p.company, ["taxSetting"], f.TaxSystemFields),
  screen("tax_exemption_reasons", Percent, p.company),
  form("whatsapp", MessageCircle, p.integrations, ["whatsApp"], f.WhatsappFields),
  form("email", Mail, p.integrations, ["email"], f.EmailFields, s.emailSchema, s.emptyEmail),
  screen("zatca", Send, p.zatca, ZatcaPanel),
]
