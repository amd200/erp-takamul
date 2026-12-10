import { useEffect, useRef, useState } from "react"
import { newIdempotencyKey, renewIfReused } from "@/shared/http/idempotency"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeftRight, Plus } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { DatePicker } from "@/components/ui/date-picker"
import { BalanceField } from "@/components/BalanceField"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { DataTable, type Column } from "@/components/DataTable"
import { useTableSort } from "@/components/useTableSort"
import { EmptyState } from "@/components/EmptyState"
import { FormInput, FormSelect, FormTextarea } from "@/components/form/FormFields"
import { PageHeader } from "@/components/PageHeader"
import { RowActions } from "@/components/RowActions"
import { formatMoney, formatDateTime } from "@/lib/format"
import { Can, useCan } from "@/shared/permissions/usePermission"
import { P } from "@/shared/permissions/permissions"
import type { Transfer } from "../types"
import { useDeleteTransfer, useTransfer, useTransferList, useTreasuryList } from "../queries"
import { SectionCard } from "@/components/SectionCard"
import { emptyTransfer, transferSchema, type TransferForm } from "../schema"

function TransferDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation()
  const { data: treasuries = [] } = useTreasuryList()
  const run = useTransfer()
  // One key per transfer being typed: a double click or a retry moves the money once.
  const key = useRef(newIdempotencyKey())
  const form = useForm<TransferForm>({ resolver: zodResolver(transferSchema), defaultValues: emptyTransfer() })
  const [fromTreasuryId, toTreasuryId, amount] = useWatch({ control: form.control, name: ["fromTreasuryId", "toTreasuryId", "amount"] })
  const balanceOf = (id: number) => treasuries.find((x) => x.id === id)?.currentBalance ?? null
  const fromBalance = balanceOf(fromTreasuryId)
  const over = fromBalance != null && (amount || 0) > fromBalance
  useEffect(() => { if (open) { form.reset(emptyTransfer()); key.current = newIdempotencyKey() } }, [open, form])
  const options = treasuries.map((x) => ({ value: String(x.id), label: `${x.name} — ${x.currentBalance == null ? "—" : formatMoney(x.currentBalance)}` }))
  const submit = form.handleSubmit((v) => !over && run.mutate({ ...v, key: key.current }, { onSuccess: () => onOpenChange(false), onError: renewIfReused(key) }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] lg:max-w-[min(1200px,calc(100%-2rem))]">
        <DialogHeader><DialogTitle>{t("treasuries.newTransfer")}</DialogTitle></DialogHeader>
        <DialogBody>
          <form id="transfer-form" onSubmit={submit} noValidate>
            <FieldGroup className="gap-4">
              <Controller control={form.control} name="date" render={({ field }) => (
                <Field><FieldLabel htmlFor="tr-date">{t("common.date")}</FieldLabel><DatePicker id="tr-date" value={field.value} onChange={field.onChange} onBlur={field.onBlur} /></Field>
              )} />
              {/* One row on a desktop; it wraps by itself on narrower screens. */}
              <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <FormSelect control={form.control} name="fromTreasuryId" numeric required label={t("treasuries.from")} options={options} />
                <BalanceField label={t("treasuries.treasuryBalance")} value={fromBalance} />
                <FormSelect control={form.control} name="toTreasuryId" numeric required label={t("treasuries.to")} options={options} />
                <BalanceField label={t("treasuries.treasuryBalance")} value={balanceOf(toTreasuryId)} />
                <FormInput control={form.control} name="amount" type="number" required label={t("sales.amount")} />
              </div>
              {over && <p className="text-sm text-destructive">{t("treasuries.errors.insufficient")}</p>}
              <FormTextarea control={form.control} name="notes" label={t("common.notes")} />
            </FieldGroup>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form="transfer-form" disabled={run.isPending || over}>{t("treasuries.transfer")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function TransfersPage() {
  const { t, i18n } = useTranslation()
  const can = useCan()
  const { sort, sortBy, sortDescending } = useTableSort()
  const { data, isLoading } = useTransferList({ SortBy: sortBy, SortDescending: sortDescending })
  const { data: treasuries = [] } = useTreasuryList()
  const del = useDeleteTransfer()
  const [open, setOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Transfer | null>(null)
  const name = (id: number) => treasuries.find((x) => x.id === id)?.name ?? "—"

  const columns: Column<Transfer>[] = [
    { id: "id", sortable: true, header: t("reports.c.doc"), cell: (x) => <span className="font-semibold">TRF-{x.id}</span> },
    { id: "date", sortable: true, header: t("common.date"), cell: (x) => <span className="text-muted-foreground">{formatDateTime(x.date, i18n.language)}</span> },
    { id: "fromTreasuryName", sortable: true, header: t("treasuries.route"), cell: (x) => (
      <span className="inline-flex items-center gap-2">{name(x.fromTreasuryId)}<ArrowLeftRight className="size-3.5 text-faint" />{name(x.toTreasuryId)}</span>
    ) },
    { id: "amount", sortable: true, header: t("sales.amount"), cell: (x) => <span className="font-semibold">{formatMoney(x.amount)}</span> },
    { id: "notes", sortable: true, header: t("common.notes"), cell: (x) => <span className="text-muted-foreground">{x.notes || "—"}</span> },
    { id: "actions", header: "", align: "end", cell: (x) => can(P.treasuries.transfers) && <RowActions onDelete={() => setToDelete(x)} /> },
  ]

  return (
    <>
      <PageHeader title={t("treasuries.transfersTitle")} description={t("treasuries.transfersDescription")}
        actions={<Can perm={P.treasuries.transfers}><Button size="lg" onClick={() => setOpen(true)}><Plus />{t("treasuries.newTransfer")}</Button></Can>} />
      <SectionCard>
        <DataTable rows={data ?? []} loading={isLoading} columns={columns} sort={sort} rowKey={(x) => x.id} searchText={(x) => `TRF-${x.id} ${x.notes ?? ""}`} searchPlaceholder={t("treasuries.searchTransfers")}
          empty={<EmptyState icon={<ArrowLeftRight />} title={t("treasuries.noTransfers")} hint={t("treasuries.noTransfersHint")} />} />
      </SectionCard>
      <TransferDialog open={open} onOpenChange={setOpen} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} pending={del.isPending}
        title={t("treasuries.deleteTransferTitle")} description={t("treasuries.deleteTransferBody")}
        onConfirm={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })} />
    </>
  )
}
