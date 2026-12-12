import { useFormContext } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Barcode } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ProductForm } from "../schema"

const randomBarcode = () => String(6221100000000 + Math.floor(Math.random() * 99999))

/** Fills the barcode field `name` with a new number; goes at the end of that field. */
export function GenerateBarcodeButton({ name }: { name: "barcode" | `units.${number}.barcode` }) {
  const { t } = useTranslation()
  const { setValue } = useFormContext<ProductForm>()
  return (
    <Button type="button" size="icon-lg" className="shrink-0 border-success/30 bg-success-soft text-success hover:bg-success/20 hover:text-success" aria-label={t("products.generate")} title={t("products.generate")} onClick={() => setValue(name, randomBarcode(), { shouldValidate: true })}><Barcode size={16} /></Button>
  )
}
