import { PageBox } from "@/components/PageBox"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { FileSpreadsheet, FileText, Filter, Printer, RotateCcw, Search, WalletCards } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { DatePicker } from "@/components/ui/date-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DataTable, type Column } from "@/components/DataTable"
import { useTableSort } from "@/components/useTableSort"
import { excelReport, pdfReport, printReport, type ReportOutput } from "@/modules/reports/output"
import { useStatement, useTreasuryList } from "../queries"
import type { StatementRow } from "../types"

type Filter = { treasuryId?: number; from: string; to: string }
const num = (v?: number) => Number(v ?? 0).toLocaleString("en-US")
const day = (v?: string) => {
  if (!v) return "-"
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString("en-GB")
}

/** The treasury statement, as in the current system: a titled box with print and Excel, a filters box, the chosen filters, and a plain table. */
export default function TreasuryStatement() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const { data: treasuries = [] } = useTreasuryList()
  const first = Number(params.get("treasury")) || undefined
  const [filters, setFilters] = useState<Filter>({ treasuryId: first, from: "", to: "" })
  const [applied, setApplied] = useState<Filter>({ treasuryId: first, from: "", to: "" })
  const { sort, sortBy, sortDescending } = useTableSort()
  const { data: moves = [], isFetching } = useStatement(applied.treasuryId, applied.from, applied.to, { SortBy: sortBy, SortDescending: sortDescending })
  const treasuryName = treasuries.find((x) => x.id === applied.treasuryId)?.name ?? ""
  const rows = applied.treasuryId ? moves : []

  const columns: Column<StatementRow>[] = [
    { id: "type", sortable: true, header: t("treasuryStatement.type"), cell: (r) => r.type },
    { id: "date", sortable: true, header: t("treasuryStatement.date"), cell: (r) => <span className="whitespace-nowrap">{day(r.date)}</span> },
    { id: "number", sortable: true, header: t("treasuryStatement.number"), cell: (r) => <span className="break-all">{r.number}</span> },
    { id: "partyName", sortable: true, header: t("treasuryStatement.party"), cell: (r) => r.partyName ?? "-" },
    { id: "debit", sortable: true, header: t("treasuryStatement.debit"), cell: (r) => <span className="whitespace-nowrap">{num(r.debit)}</span> },
    { id: "credit", sortable: true, header: t("treasuryStatement.credit"), cell: (r) => <span className="whitespace-nowrap">{num(r.credit)}</span> },
    { id: "balance", sortable: true, header: t("treasuryStatement.balance"), cell: (r) => <span className="font-semibold whitespace-nowrap text-primary">{num(r.balance)}</span> },
  ]

  // Print / PDF and Excel read the same rows and filter line; as in the old system, print and PDF show one "amount" column
  // (the debit, else the credit, else "-") and an arrow on the balance, while Excel keeps debit and credit apart.
  const dateText = (v: string) => (v ? v.split("-").reverse().join("/") : "-")
  const filtersLine = `${t("treasuryStatement.treasury")}: ${treasuryName || t("treasuryStatement.all")} | ${t("treasuryStatement.from")}: ${dateText(applied.from)} | ${t("treasuryStatement.to")}: ${dateText(applied.to)}`
  const lead: ReportOutput<StatementRow>["columns"] = [
    { header: t("treasuryStatement.serial"), value: (_, i) => i + 1 },
    { header: t("treasuryStatement.type"), value: (r) => r.type || "-" },
    { header: t("treasuryStatement.date"), value: (r) => day(r.date) },
    { header: t("treasuryStatement.number"), value: (r) => r.number || "-" },
    { header: t("treasuryStatement.party"), value: (r) => r.partyName || "-" },
  ]
  const output: ReportOutput<StatementRow> = {
    title: t("treasuryStatement.title"), cards: [], rows, filters: filtersLine,
    columns: [...lead,
      { header: t("treasuryStatement.amount"), value: (r) => (r.debit > 0 ? num(r.debit) : r.credit > 0 ? num(r.credit) : "-") },
      { header: t("treasuryStatement.balance"), value: (r) => `${r.balance > 0 ? "↑" : "↓"} ${num(r.balance)}` },
    ],
  }
  const excel: ReportOutput<StatementRow> = {
    ...output,
    columns: [...lead,
      { header: t("treasuryStatement.debit"), value: (r) => r.debit },
      { header: t("treasuryStatement.credit"), value: (r) => r.credit },
      { header: t("treasuryStatement.balance"), value: (r) => r.balance },
    ],
  }
  const [pdfBusy, setPdfBusy] = useState(false)
  const pdf = async () => { setPdfBusy(true); try { await pdfReport(output) } finally { setPdfBusy(false) } }

  const clear = () => { const empty: Filter = { treasuryId: undefined, from: "", to: "" }; setFilters(empty); setApplied(empty) }
  const link = "flex items-center gap-1.5 text-slate-600 transition-colors hover:text-primary disabled:opacity-50"

  return (
    <PageBox icon={WalletCards} title={t("treasuryStatement.title")} subtitle={t("treasuryStatement.subtitle")}
      action={<div className="flex items-center gap-4 text-sm font-medium">
            <button type="button" className={link} disabled={!rows.length} onClick={() => printReport(output)}><Printer size={16} /><span className="hidden sm:inline">{t("treasuryStatement.print")}</span></button>
            <button type="button" className={link} disabled={!rows.length || pdfBusy} onClick={pdf}><FileText size={16} /><span className="hidden sm:inline">{pdfBusy ? t("treasuryStatement.loading") : "PDF"}</span></button>
            <button type="button" className={link} disabled={!rows.length} onClick={() => excelReport(excel)}><FileSpreadsheet size={16} /><span className="hidden sm:inline">Excel</span></button>
      </div>}>

      <div className="space-y-5">
        <div className="rounded-2xl border border-border bg-card p-4 md:p-5 print:hidden">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[rgba(49,201,110,0.12)]"><Filter size={18} className="text-primary" /></div>
            <div>
              <h3 className="text-sm font-bold md:text-base">{t("treasuryStatement.filters")}</h3>
              <p className="text-xs text-muted-foreground md:text-sm">{t("treasuryStatement.filtersHint")}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field>
              <FieldLabel htmlFor="st-treasury">{t("treasuryStatement.treasury")}</FieldLabel>
              <Select value={filters.treasuryId ? String(filters.treasuryId) : ""} onValueChange={(v) => setFilters((f) => ({ ...f, treasuryId: Number(v) }))}>
                <SelectTrigger id="st-treasury" className="h-10 w-full"><SelectValue placeholder={t("treasuryStatement.pickTreasury")} /></SelectTrigger>
                <SelectContent>{treasuries.map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field><FieldLabel htmlFor="st-from">{t("treasuryStatement.from")}</FieldLabel><DatePicker id="st-from" value={filters.from} max={filters.to || undefined} onChange={(v) => setFilters((f) => ({ ...f, from: v }))} /></Field>
            <Field><FieldLabel htmlFor="st-to">{t("treasuryStatement.to")}</FieldLabel><DatePicker id="st-to" value={filters.to} min={filters.from || undefined} onChange={(v) => setFilters((f) => ({ ...f, to: v }))} /></Field>
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end">
              <Button type="button" className="w-full sm:w-auto" onClick={() => setApplied(filters)}><Search size={18} />{t("treasuryStatement.show")}</Button>
              <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={clear}><RotateCcw size={16} />{t("treasuryStatement.clear")}</Button>
            </div>
          </div>
        </div>

       

        <DataTable rows={rows} loading={isFetching && !!applied.treasuryId} columns={columns} sort={sort} rowKey={(r) => `${r.type}-${r.number}-${r.date}-${r.balance}`} searchPlaceholder={t("treasuryStatement.search")}
          emptyText={t("treasuryStatement.empty")} empty={null} />
      </div>
    </PageBox>
  )
}
