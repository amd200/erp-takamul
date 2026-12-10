import { useFieldArray, useFormContext, useFormState, useWatch } from "react-hook-form";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormInput } from "@/components/form/FormFields";
import { formatMoney } from "@/lib/format";
import { useAppSettings } from "@/modules/settings";
import { NumberInput } from "@/modules/pos/shared/components/NumberInput";
import { costFromTotal } from "@/modules/purchases/screen/lines";
import { cn } from "@/lib/utils";
import { useTaxes } from "@/modules/taxes/service";
import { lineAmounts } from "../totals";
import type { InvoiceLine } from "../types";
import { CategoryDiscountBadge } from "./CategoryDiscountBadge";
import { ProductPicker } from "./ProductPicker";

type LinesForm = { lines: InvoiceLine[] };

/** One grid for the header and every row, as in the current system: name, unit, price, quantity, tax type, before tax, tax, total, remove. */
const SPEC = [
  { id: "item", width: "2fr" },
  { id: "unit", width: "0.9fr" },
  { id: "price", width: "1fr" },
  { id: "qty", width: "0.9fr" },
  { id: "taxType", width: "1fr" },
  { id: "before", width: "1fr" },
  { id: "vat", width: "0.9fr" },
  { id: "total", width: "1fr" },
  { id: "remove", width: "56px" },
] as const;
type ColumnId = (typeof SPEC)[number]["id"];

/** A cell's caption on a phone, where the header row is hidden and each row becomes a card. */
const Caption = ({ children }: { children: string }) => <span className="mb-1 block text-xs text-muted-foreground md:hidden">{children}</span>;

/**
 * Editable invoice lines, shared by invoices, quotations and debit notes. Adding an item that is already on
 * the invoice (same item and unit) raises its quantity instead of adding a second row.
 * `simple` leaves the category discount out of the product picker (a quotation has none).
 */
export function LinesEditor({ purchase, simple, quickAdd }: { purchase?: boolean; simple?: boolean; quickAdd?: boolean }) {
  const { t } = useTranslation();
  const { control, getValues, setValue } = useFormContext<LinesForm>();
  const { errors } = useFormState({ control, name: "lines" });
  const rows = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });
  const rootError = errors.lines?.message ?? errors.lines?.root?.message;

  const add = (line: InvoiceLine) => {
    const i = settings.itemsTab?.showItemInOneLine ? getValues("lines").findIndex((l) => l.productId === line.productId && l.productName === line.productName && l.unitName === line.unitName) : -1;
    if (i >= 0) setValue(`lines.${i}.quantity`, getValues(`lines.${i}.quantity`) + 1, { shouldValidate: true });
    else rows.append(line, { shouldFocus: false });
  };

  // A tax-exempt branch has no tax to show, so the tax type, the amount before tax and the tax itself are left out.
  const settings = useAppSettings();
  const taxInclusive = !purchase && settings.sales?.enableReverseInvoiceDiscount === true;
  const exempt = settings.taxSetting?.taxSetting === "Exempt";
  // Purchase setting "تغيير سعر الإجمالي": the line total is typed and the unit cost is worked back from it, as in the current system.
  const editTotal = !!purchase && !!settings.purchasesScreenTab?.purchesSetting;
  const shown = SPEC.filter((c) => !(c.id === "taxType" && !purchase) && !(exempt && (c.id === "taxType" || c.id === "before" || c.id === "vat")));
  const { data: taxes = [] } = useTaxes();
  // Changing a line's tax keeps its total in total mode (the cost moves), otherwise the cost stays and the total moves.
  const setTax = (i: number, taxId: number) => {
    const rate = taxes.find((x) => x.id === taxId)?.amount ?? 0;
    const l = getValues(`lines.${i}`);
    if (editTotal) setValue(`lines.${i}.unitPrice`, costFromTotal(lineAmounts(l, taxInclusive).total, l.quantity, rate), { shouldValidate: true });
    setValue(`lines.${i}.taxId`, taxId, { shouldValidate: true });
    setValue(`lines.${i}.taxPercentage`, rate, { shouldValidate: true });
  };
  const has = (id: ColumnId) => shown.some((c) => c.id === id);
  const template = shown.map((c) => (c.width.endsWith("px") ? c.width : `minmax(0,${c.width})`)).join(" ");
  const L: Record<ColumnId, string> = {
    item: t("sales.productCol"),
    unit: t("products.unit"),
    price: purchase ? t("purchases.unitCost") : t("sales.unitPrice"),
    qty: t("products.quantity"),
    taxType: t("sales.taxType"),
    before: t("sales.beforeTax"),
    vat: t("sales.vat"),
    total: t("sales.lineTotal"),
    remove: "",
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          <ProductPicker onAdd={add} purchase={purchase} noCategoryDiscount={simple} quickAdd={quickAdd} />
        </div>
      </div>

      {rows.fields.length === 0 ? (
        // As in the current system: just the header row with an empty space under it (and the reason, if saving was refused).
        <div className="w-full overflow-x-auto pb-4" style={{ "--cols": template } as React.CSSProperties}>
          <div className="hidden gap-4 border-b border-border px-2 pb-3 text-xs font-medium tracking-wide text-faint uppercase md:grid md:[grid-template-columns:var(--cols)]">
            {shown.map((c, i) => (
              <div key={c.id} className={i === 0 ? "" : "text-center"}>
                {L[c.id]}
              </div>
            ))}
          </div>
          <div className="h-16">{rootError && <p className="pt-4 text-center text-sm text-destructive">{t(rootError)}</p>}</div>
        </div>
      ) : (
        <div className="w-full overflow-x-auto pb-4" style={{ "--cols": template } as React.CSSProperties}>
          <div className="hidden gap-4 border-b border-border px-2 pb-3 text-xs font-medium tracking-wide text-faint uppercase md:grid md:[grid-template-columns:var(--cols)]">
            {shown.map((c, i) => (
              <div key={c.id} className={i === 0 ? "" : "text-center"}>
                {L[c.id]}
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {rows.fields.map((f, i) => {
              const l = lines[i] ?? f;
              const a = lineAmounts(l, taxInclusive);
              return (
                <div key={f.id} className="grid grid-cols-1 items-center gap-3 rounded-xl border bg-muted/40 p-4 md:rounded-none md:border-none md:bg-transparent md:p-2 md:[grid-template-columns:var(--cols)] md:[&_[data-slot=field]]:relative md:[&_[data-slot=field-error]]:absolute md:[&_[data-slot=field-error]]:top-full md:[&_[data-slot=field-error]]:start-0 md:[&_[data-slot=field-error]]:text-xs md:[&_[data-slot=field-error]]:whitespace-nowrap">
                  <div className="min-w-0">
                    {l.productId === 0 ? <FormInput control={control} name={`lines.${i}.productName`} label={t("sales.serviceName")} labelHidden placeholder={t("sales.serviceName")} /> : <div className="font-semibold text-foreground">{l.productName}</div>}
                    <CategoryDiscountBadge line={l} className="mt-1" />
                  </div>
                  <div className="text-center">
                    <Caption>{L.unit}</Caption>
                    <span className="text-sm text-muted-foreground">{l.unitName}</span>
                  </div>
                  <div>
                    <Caption>{L.price}</Caption>
                    {editTotal ? <NumberInput value={l.unitPrice} decimals={2} label={t("sales.unitPrice")} className="w-full" onChange={(n) => setValue(`lines.${i}.unitPrice`, n, { shouldValidate: true })} /> : <FormInput control={control} name={`lines.${i}.unitPrice`} type="number" inputClassName="text-center" label={t("sales.unitPrice")} labelHidden />}
                  </div>
                  <div>
                    <Caption>{L.qty}</Caption>
                    {editTotal ? (
                      <NumberInput
                        value={l.quantity}
                        positive
                        label={L.qty}
                        className="w-full"
                        onChange={(n) => {
                          // The line keeps its total and the cost moves.
                          setValue(`lines.${i}.unitPrice`, costFromTotal(a.total, n, l.taxPercentage), { shouldValidate: true });
                          setValue(`lines.${i}.quantity`, n, { shouldValidate: true });
                        }}
                      />
                    ) : (
                      <FormInput control={control} name={`lines.${i}.quantity`} type="number" inputClassName="text-center" label={t("products.quantity")} labelHidden />
                    )}
                  </div>
                  {has("taxType") && (
                    // Buying only: the tax is picked per line from the tax list, as in the current system.
                    <div className="text-center">
                      <Caption>{L.taxType}</Caption>
                      <Select value={l.taxId ? String(l.taxId) : ""} onValueChange={(v) => setTax(i, Number(v))}>
                        <SelectTrigger className={cn("h-10 w-full", errors.lines?.[i]?.taxId && "border-destructive")} aria-label={L.taxType} aria-invalid={!!errors.lines?.[i]?.taxId || undefined}>
                          <SelectValue placeholder={t("pos3.pickTax")} />
                        </SelectTrigger>
                        <SelectContent>
                          {taxes.map((x) => (
                            <SelectItem key={x.id} value={String(x.id)}>
                              {x.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {has("before") && (
                    <div className="text-center font-medium text-foreground tabular-nums">
                      <Caption>{L.before}</Caption>
                      {formatMoney(a.net)}
                    </div>
                  )}
                  {has("vat") && (
                    <div className="text-center font-medium text-orange-500 tabular-nums">
                      <Caption>{L.vat}</Caption>
                      {formatMoney(a.tax)}
                    </div>
                  )}
                  <div className="text-center font-bold text-success tabular-nums">
                    <Caption>{L.total}</Caption>
                    {editTotal ? <NumberInput value={a.total} decimals={2} label={L.total} className="w-full font-bold text-success" onChange={(n) => setValue(`lines.${i}.unitPrice`, costFromTotal(n, l.quantity, l.taxPercentage), { shouldValidate: true })} /> : formatMoney(a.total)}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button type="button" aria-label={t("common.remove")} onClick={() => rows.remove(i)} className="p-2 text-muted-foreground transition-colors hover:text-red-500">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
