import type { ComponentType } from "react"
import { BellRing, Barcode, ChefHat, Clock, CreditCard, DollarSign, FileText, Grid3x3, Monitor, Package, Printer, Receipt, Scissors, ShoppingCart, SlidersHorizontal, Star, Tag, Truck, Type, Users, type LucideIcon } from "lucide-react"
import type { ZodObject } from "zod"
import { P, type Permission } from "@/shared/permissions/permissions"
import { LIST_SECTIONS } from "../lists"
import type { FieldsProps } from "../components/fields"
import type { Tab } from "../tab"
import { LoyaltyTab } from "./LoyaltyTab"
import { SalesTabForm } from "./SalesTabForm"
import * as f from "./SalesFields"
import * as s from "./schema"

const form = (id: string, icon: LucideIcon, perm: Permission, groups: string[], Fields: ComponentType<FieldsProps>, schema?: ZodObject): Tab => ({
  id, icon, perm,
  Body: ({ readOnly }) => <SalesTabForm id={id} icon={icon} groups={groups} Fields={Fields} schema={schema} readOnly={readOnly} />,
})
const screen = (id: string, icon: LucideIcon, perm: Permission, Body: Tab["Body"] = LIST_SECTIONS[id]): Tab => ({ id, icon, perm, Body })

const { settings: p } = P

/** The sales settings tabs, in the old system's order. */
export const SALES_TABS: Tab[] = [
  form("general", SlidersHorizontal, p.sales, ["generalTab", "preparationTicketTab"], f.GeneralFields, s.generalSchema),
  form("salons", Scissors, p.sales, ["salonsTab"], f.SalonsFields),
  form("shifts", Clock, p.sales, ["shiftsTab"], f.ShiftsFields),
  form("sale", Monitor, p.sales, ["salesScreenTab", "sales"], f.SaleScreenFields),
  form("invoice", FileText, p.sales, ["generalTab", "preparationTicketTab"], f.TicketFields),
  form("payment", CreditCard, p.sales, ["paymentTab", "sales"], f.PaymentFields),
  form("preparation", ChefHat, p.sales, ["preparationScreenTab", "sales"], f.PreparationFields, s.preparationSchema),
  form("appearance", Type, p.sales, ["appearanceTab"], f.AppearanceFields, s.appearanceSchema),
  form("a4_printing", Printer, p.printing, ["printA4Tab"], f.A4Fields),
  form("roll_printing", Receipt, p.printing, ["printRollTab"], f.RollFields, s.rollSchema),
  form("voucher_printing", Receipt, p.printing, ["vouchersPrintTab"], f.VoucherFields, s.voucherSchema),
  form("operations", SlidersHorizontal, p.operations, ["operationsTab"], f.OperationsFields),
  form("barcode", Barcode, p.barcode, ["barcodeScale"], f.BarcodeFields, s.barcodeSchema),
  form("customers", Users, p.partners, ["customersTab"], f.CustomersFields),
  screen("loyalty", Star, p.sales, LoyaltyTab),
  form("suppliers", Truck, p.partners, ["suppliersTab"], f.SuppliersFields),
  form("purchases_screen", ShoppingCart, p.partners, ["purchasesScreenTab"], f.PurchasesScreenFields),
  screen("tables", Grid3x3, p.sales),
  form("notifications", BellRing, p.sales, ["notificationsTab"], f.NotificationsFields),
  form("items", Package, p.items, ["itemsTab"], f.ItemsFields),
  screen("pricing_systems", DollarSign, p.sales),
  screen("category_discounts", Tag, p.sales),
]
