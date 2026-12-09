import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Barcode } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormInput, FormSelect } from "@/components/form/FormFields"
import { useCategories } from "@/modules/categories/queries"
import { useExemptionReasons, useTaxes } from "@/modules/taxes/service"
import { useUnits } from "@/modules/units/queries"
import { useSaveProduct } from "../queries"
import { emptyProduct, productSchema, type ProductForm } from "../schema"
import { TAX_CALCULATION } from "../types"

const randomBarcode = () => String(6221100000000 + Math.floor(Math.random() * 99999))
const fresh = (): ProductForm => ({ ...emptyProduct("Direct"), barcode: randomBarcode() })

/**
 * A small form for a direct item (one that is both bought and sold) with only what the full form requires of it: names,
 * barcode, category, unit, cost, price and tax. It uses the same schema and the same save as the full form, so it cannot
 * save what the full form would refuse. `onSaved` gets the new item's barcode.
 */
export function QuickProductDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved?: (barcode: string) => void }) {
  const { t } = useTranslation()
  const save = useSaveProduct()
  const { data: categories = [] } = useCategories()
  const { data: units = [] } = useUnits()
  const { data: taxes = [] } = useTaxes()
  const { data: reasons = [] } = useExemptionReasons()
  const form = useForm<ProductForm>({ resolver: zodResolver(productSchema), defaultValues: fresh() })
  const { control, setValue, getValues } = form
  const [taxId, baseUnitId] = useWatch({ control, name: ["taxId", "baseUnitId"] })
  const zeroRate = taxes.find((x) => x.id === taxId)?.amount === 0

  useEffect(() => { if (open) form.reset(fresh()) }, [open, form])
  // As in the full form, a new item starts on the first unit and the first tax.
  useEffect(() => {
    if (!open) return
    if (!baseUnitId && units[0]) setValue("baseUnitId", units[0].id)
    if (!taxId && taxes[0]) setValue("taxId", taxes[0].id)
  }, [open, units, taxes, baseUnitId, taxId, setValue])
  useEffect(() => { if (!zeroRate && getValues("taxExemptionReasonId") != null) setValue("taxExemptionReasonId", null) }, [zeroRate, getValues, setValue])

  // A tax is required, and a 0% tax needs an exemption reason.
  const checkTax = (data: ProductForm) => {
    if (!data.taxId) form.setError("taxId", { message: "validation.taxRequired" })
    else if (zeroRate && !data.taxExemptionReasonId) form.setError("taxExemptionReasonId", { message: "validation.exemptionRequired" })
    else return true
    return false
  }
  const submit = form.handleSubmit(
    (data) => { if (checkTax(data)) save.mutate({ data: { ...data, calories: null } }, { onSuccess: () => { onOpenChange(false); onSaved?.(data.barcode) } }) },
    () => { checkTax(getValues()) },
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-4 overflow-hidden p-4 sm:max-w-[640px] sm:p-6">
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("products.quick.title")}</DialogTitle>
          <DialogDescription>{t("products.quick.hint")}</DialogDescription>
        </DialogHeader>

        <form id="quick-product-form" onSubmit={submit} noValidate className="-mx-1 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput control={control} name="productNameAr" label={t("products.nameAr")} required className="sm:col-span-2" />
            <FormInput control={control} name="productNameEn" label={t("products.nameEn")} dir="ltr" />
            <FormInput control={control} name="productNameUr" label={t("products.nameUr")} dir="auto" />
            <FormInput control={control} name="barcode" label={t("products.barcode")} dir="ltr" required
              end={<Button type="button" size="icon-lg" className="shrink-0 border-success/30 bg-success-soft text-success hover:bg-success/20 hover:text-success" aria-label={t("products.generate")} title={t("products.generate")} onClick={() => setValue("barcode", randomBarcode(), { shouldValidate: true })}><Barcode size={16} /></Button>} />
            <FormSelect control={control} name="categoryId" numeric required label={t("products.category")} placeholder={t("products.pickCategory")}
              options={categories.map((c) => ({ value: String(c.id), label: c.parentCategoryId ? `— ${c.categoryNameAr}` : c.categoryNameAr }))} />
            <FormSelect control={control} name="baseUnitId" numeric required label={t("products.baseUnit")}
              options={units.map((u) => ({ value: String(u.id), label: u.name }))} />
            <FormInput control={control} name="costPrice" type="number" label={t("products.cost")} />
            <FormInput control={control} name="sellingPrice" type="number" label={t("products.sellingPrice")} required />
            <FormSelect control={control} name="taxId" numeric required label={t("products.tax")}
              options={taxes.map((x) => ({ value: String(x.id), label: `${x.name} (${x.amount}%)` }))} />
            {zeroRate ? (
              <FormSelect control={control} name="taxExemptionReasonId" numeric required label={t("products.exemptionReason")} placeholder={t("products.pickReason")}
                options={reasons.filter((r) => r.taxId === taxId).map((r) => ({ value: String(r.id), label: r.taxExemptionReasonText || r.taxExemptionReasonCode || "" }))} />
            ) : (
              <FormSelect control={control} name="taxCalculation" numeric label={t("products.taxCalculation")}
                options={[{ value: String(TAX_CALCULATION.Inclusive), label: t("products.taxInclusive") }, { value: String(TAX_CALCULATION.Exclusive), label: t("products.taxExclusive") }]} />
            )}
          </div>
        </form>

        <DialogFooter className="shrink-0">
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form="quick-product-form" size="lg" disabled={save.isPending}>{t("products.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
