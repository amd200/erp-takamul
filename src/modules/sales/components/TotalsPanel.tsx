import { useTranslation } from "react-i18next"
import { formatMoney } from "@/lib/format"
import { CurrencySymbol, useAppSettings } from "@/modules/settings"
import type { Totals } from "../types"

/**
 * The discount when there is one, before tax (already discounted) → tax → total, plus paid / remaining when payments apply. A tax-exempt branch sees
 * no tax rows, except on a `saved` document that was stored with tax.
 */
export function TotalsPanel({ totals, paid, returned, saved }: { totals: Totals; paid?: number; returned?: number; saved?: boolean }) {
  const { t } = useTranslation()
  const taxSetting = useAppSettings().taxSetting?.taxSetting
  const showTax = taxSetting !== "Exempt" || (!!saved && totals.tax > 0)
  const remaining = paid == null ? null : Math.max(0, totals.grandTotal - (returned ?? 0) - paid)
  const Row = ({ label, value, strong, tone }: { label: string; value: number; strong?: boolean; tone?: string }) => (
    <div className={`flex justify-between ${strong ? "border-t pt-2.5 text-base font-semibold" : ""}`}>
      <dt className={strong ? undefined : "text-muted-foreground"}>{label}</dt>
      <dd dir="ltr" className={tone}>{formatMoney(value)}{strong && <span className="ms-1 text-xs font-normal text-muted-foreground"><CurrencySymbol /></span>}</dd>
    </div>
  )
  return (
    <dl className="flex flex-col gap-2.5 tabular-nums">
      {totals.discount > 0 && <Row label={t("sales.discount")} value={-totals.discount} />}
      {showTax && <Row label={t("sales.beforeTax")} value={totals.grandTotal - totals.tax} />}
      {showTax && <Row label={t("sales.tax")} value={totals.tax} />}
      <Row label={t("sales.grandTotal")} value={totals.grandTotal} strong />
      {!!returned && <Row label={t("sales.returned")} value={-returned} />}
      {paid != null && <Row label={t("sales.paid")} value={paid} tone="text-success" />}
      {remaining != null && <Row label={t("sales.remaining")} value={remaining} tone={remaining > 0 ? "font-semibold text-destructive" : undefined} />}
    </dl>
  )
}
