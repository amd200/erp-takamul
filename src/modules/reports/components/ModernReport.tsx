import type { ReactNode } from "react"
import { FileSpreadsheet, FileText, Loader2, Printer, RotateCcw, Search } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { DatePicker, localeOf } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { REPORTS } from "../catalog"
import { FISCAL_QUARTERS, FISCAL_YEARS, type useFiscalFilters } from "../useFiscalFilters"
import type { SummaryCard } from "./SummaryCards"

/** The parts every report page is built from: header with the export actions, a filter card, figure cards and the table card. */
const CARD = "rounded-xl bg-card ring-1 ring-foreground/10"

export function ReportHeader({ id, title, onPrint, onPdf, onExcel, pdfBusy, disabled }: {
  id: string; title: string; onPrint: () => void; onPdf: () => void; onExcel: () => void; pdfBusy?: boolean; disabled?: boolean
}) {
  const { t } = useTranslation()
  const category = REPORTS.find((r) => r.id === id)?.category
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
      <div className="min-w-0">
        <nav className="flex flex-wrap gap-1 text-xs text-faint">
          <Link to="/reports" className="hover:text-foreground">{t("nav.reports")}</Link>
          {category && <><span aria-hidden>/</span><Link to={`/reports/category/${category}`} className="hover:text-foreground">{t(`reports.cat.${category}`)}</Link></>}
        </nav>
        <h1 className="mt-0.5 text-[22px] font-bold text-balance">{title}</h1>
        <p className="mt-0.5 text-muted-foreground">{t(`reports.d.${id}`)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onPrint} disabled={disabled}><Printer />{t("reports.print")}</Button>
        <Button type="button" variant="outline" size="lg" onClick={onPdf} disabled={disabled || pdfBusy}>{pdfBusy ? <Loader2 className="animate-spin" /> : <FileText />}PDF</Button>
        <Button type="button" variant="outline" size="lg" onClick={onExcel} disabled={disabled}><FileSpreadsheet />Excel</Button>
      </div>
    </div>
  )
}

type Filters = Pick<ReturnType<typeof useFiscalFilters>, "filters" | "set" | "setYear" | "setQuarter" | "search" | "clear">

/** Fiscal year and quarter, the report's own filters (`extra` before the dates, `after` behind them), the dates and search / reset. */
export function ReportFilterCard({ f, loading, extra, after, withFiscal, dates = true }: { f: Filters; loading?: boolean; extra?: ReactNode; after?: ReactNode; withFiscal?: boolean; dates?: boolean }) {
  const { t, i18n } = useTranslation()
  const monthName = new Intl.DateTimeFormat(localeOf(i18n.language), { month: "long", timeZone: "UTC" })
  const month = (m: number) => monthName.format(Date.UTC(2000, m, 1))
  const field = "flex min-w-0 flex-col gap-2"
  const label = "text-xs font-medium text-muted-foreground"
  return (
    <form onSubmit={(e) => { e.preventDefault(); f.search() }} className={cn(CARD, "flex flex-wrap items-end gap-3 p-4 print:hidden md:p-5")}>
      {withFiscal && (
        <>
          <div className={cn(field, "w-full sm:w-32")}>
            <Label className={label}>{t("reports.fiscal_year")}</Label>
            <Select value={f.filters.fiscalYear} onValueChange={f.setYear}>
              <SelectTrigger className="h-10! w-full"><SelectValue placeholder={t("reports.select_year")} /></SelectTrigger>
              <SelectContent>{FISCAL_YEARS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className={cn(field, "w-full sm:w-60")}>
            <Label className={label}>{t("reports.fiscal_quarter")}</Label>
            <Select value={f.filters.fiscalQuarter} onValueChange={f.setQuarter}>
              <SelectTrigger className="h-10! w-full"><SelectValue placeholder={t("reports.select_quarter")} /></SelectTrigger>
              <SelectContent>
                {FISCAL_QUARTERS.map((q, i) => (
                  <SelectItem key={q.value} value={q.value}>
                    {t(`reports.quarter_${i + 1}`)}
                    <span className="text-xs text-muted-foreground">{month(i * 3)} - {month(i * 3 + 2)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
      {extra && <div className="contents *:min-w-44 *:flex-1">{extra}</div>}
      {dates && (
        <>
          <div className={cn(field, "min-w-36 flex-1 sm:max-w-52")}>
            <Label className={label}>{t("reports.from_date")}</Label>
            <DatePicker className="h-10" value={f.filters.from} onChange={(v) => f.set({ from: v })} />
          </div>
          <div className={cn(field, "min-w-36 flex-1 sm:max-w-52")}>
            <Label className={label}>{t("reports.to_date")}</Label>
            <DatePicker className="h-10" value={f.filters.to} onChange={(v) => f.set({ to: v })} />
          </div>
        </>
      )}
      {after && <div className="contents *:min-w-44 *:flex-1 sm:*:max-w-52">{after}</div>}
      <div className="flex w-full gap-2 sm:ms-auto sm:w-auto">
        <Button type="submit" disabled={loading} className="flex-1 sm:min-w-32">{loading ? <Loader2 className="animate-spin" /> : <Search />}{t("reports.search")}</Button>
        <Button type="button" variant="ghost" onClick={f.clear} aria-label={t("reports.reset")} title={t("reports.reset")} className="size-10 p-0"><RotateCcw /></Button>
      </div>
    </form>
  )
}

/**
 * The figures as plain cards, as many on a row as fit (all six on a desktop, two on a phone): a small one-line label
 * (full text in its tooltip) over the amount. Colour only on the amounts that mean something: the `main` one and a "red" one.
 */
export function ReportSummary({ cards }: { cards: SummaryCard[] }) {
  if (!cards.length) return null
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
      {cards.map((c) => (
        <div key={c.title} className="flex min-w-0 flex-col gap-2 rounded-xl border border-border/70 bg-card px-3 py-4 sm:px-4">
          <dt title={c.title} className="truncate text-xs text-muted-foreground">{c.title}</dt>
          <dd className={cn("flex flex-wrap items-baseline gap-x-1 text-xl leading-tight font-semibold tabular-nums", c.main && "text-success", c.color === "red" && "text-destructive")}>
            {c.value}{c.suffix && <span className="text-xs font-normal text-faint">{c.suffix}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function ReportCard({ children }: { children: ReactNode }) {
  return <div className={cn(CARD, "p-3 md:p-5 [&_td]:px-3 [&_td]:text-start [&_th]:px-3 [&_th]:text-start [&_th]:text-xs")}>{children}</div>
}
