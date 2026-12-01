import { PageBox } from "@/components/PageBox"
import type { ReactNode } from "react"
import { FileSpreadsheet, FileText, Loader2, Printer, RotateCcw, Search, type LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FISCAL_QUARTERS, FISCAL_YEARS, type useFiscalFilters } from "../useFiscalFilters"

/** The titled box every report sits in, with print, PDF and Excel on its corner. */
export function ReportShell({ title, icon: Icon, onPrint, onPdf, onExcel, pdfBusy, children }: {
  title: string; icon: LucideIcon; onPrint: () => void; onPdf: () => void; onExcel: () => void; pdfBusy?: boolean; children: ReactNode
}) {
  const { t } = useTranslation()
  const action = "flex items-center gap-1.5 text-slate-600 transition-colors hover:text-primary disabled:opacity-50 dark:text-slate-400"
  return (
    <PageBox icon={Icon} title={title}
      action={<div className="flex items-center gap-4 text-sm font-medium">
            <button type="button" onClick={onPrint} className={action}><Printer size={16} /><span className="hidden sm:inline">{t("oldReports.print")}</span></button>
            <button type="button" onClick={onPdf} disabled={pdfBusy} className={action}>{pdfBusy ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}<span className="hidden sm:inline">PDF</span></button>
            <button type="button" onClick={onExcel} className={action}><FileSpreadsheet size={16} /><span className="hidden sm:inline">Excel</span></button>
      </div>}>
      <div className="space-y-4">{children}</div>
    </PageBox>
  )
}

type Filters = ReturnType<typeof useFiscalFilters>

/** Fiscal year and quarter, the two dates and the search / reset buttons; `extra` adds a report's own filters before the dates. */
export function FiscalFilters({ f, loading, extra, withFiscal = true, dates = true }: { f: Filters; loading?: boolean; extra?: ReactNode; withFiscal?: boolean; dates?: boolean }) {
  const { t } = useTranslation()
  const field = "space-y-2"
  const label = "text-xs font-medium"
  return (
    <div className="rounded-2xl border border-border bg-card p-4 md:p-5">
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {withFiscal && (
          <>
            <div className={field}>
              <Label className={label}>{t("oldReports.fiscal_year")}</Label>
              <Select value={f.filters.fiscalYear} onValueChange={f.setYear}>
                <SelectTrigger className="w-full"><SelectValue placeholder={t("oldReports.select_year")} /></SelectTrigger>
                <SelectContent>{FISCAL_YEARS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className={field}>
              <Label className={label}>{t("oldReports.fiscal_quarter")}</Label>
              <Select value={f.filters.fiscalQuarter} onValueChange={f.setQuarter}>
                <SelectTrigger className="w-full"><SelectValue placeholder={t("oldReports.select_quarter")} /></SelectTrigger>
                <SelectContent>{FISCAL_QUARTERS.map((q) => <SelectItem key={q.value} value={q.value}>{q.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </>
        )}
        {extra}
        {dates && (
          <>
        <div className={field}>
          <Label className={label}>{t("oldReports.from_date")}</Label>
          <DatePicker value={f.filters.from} onChange={(v) => f.set({ from: v })} />
        </div>
        <div className={field}>
          <Label className={label}>{t("oldReports.to_date")}</Label>
          <DatePicker value={f.filters.to} onChange={(v) => f.set({ to: v })} />
        </div>
          </>
        )}
        <div className="mb-2 flex flex-row items-end gap-2">
          <Button type="button" onClick={f.search} disabled={loading} className="h-9 flex-1 gap-2 rounded-lg px-4 font-bold shadow-sm"><Search size={16} />{t("oldReports.search")}</Button>
          <Button type="button" onClick={f.clear} variant="outline" className="h-9 gap-1 px-3" aria-label={t("oldReports.reset")}><RotateCcw size={15} className="text-primary" /></Button>
        </div>
      </div>
    </div>
  )
}
