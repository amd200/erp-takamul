import { Field, FieldLabel } from "@/components/ui/field"
import { CurrencySymbol } from "@/modules/settings"
import { formatMoney } from "@/lib/format"

/** A money figure that is only shown, in the shape of the inputs beside it. */
export function BalanceField({ label, value }: { label: string; value: number | null }) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <output aria-label={label} className={`flex h-10 items-center gap-1 rounded-sm border border-input bg-muted px-3 text-xs font-semibold tabular-nums ${value != null && value < 0 ? "text-destructive" : ""}`}>
        {value == null ? "—" : <><span dir="ltr">{formatMoney(value)}</span><CurrencySymbol /></>}
      </output>
    </Field>
  )
}
