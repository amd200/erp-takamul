import { Link } from "react-router-dom"
import { MessageSquareWarning, Plus, Search, ThumbsUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { DataTable, type Column } from "@/components/DataTable"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { SectionCard } from "@/components/SectionCard"
import { formatNumber } from "@/lib/format"
import { SummaryCards } from "@/modules/reports/components/SummaryCards"
import type { SearchStat, UnansweredQuestion } from "../types"
import { MOCK_TOP_SEARCHES, MOCK_UNANSWERED } from "../mock"

const pct = (n: number) => `${Math.round(n * 100)}%`

/** Design stage: every number here is mock data; there is no endpoint that logs assistant searches yet. */
export default function HelpReportsPage() {
  const { t } = useTranslation()
  const answered = MOCK_TOP_SEARCHES.reduce((s, r) => s + r.searches, 0)
  const unanswered = MOCK_UNANSWERED.reduce((s, r) => s + r.count, 0)
  const yes = MOCK_TOP_SEARCHES.reduce((s, r) => s + r.helpful, 0)
  const no = MOCK_TOP_SEARCHES.reduce((s, r) => s + r.notHelpful, 0)

  const unansweredCols: Column<UnansweredQuestion>[] = [
    { id: "question", header: t("assistant.reports.question"), cell: (r) => <span className="font-semibold">{r.question}</span> },
    { id: "count", header: t("assistant.reports.count"), cell: (r) => formatNumber(r.count) },
    { id: "last", header: t("assistant.reports.lastAsked"), cell: (r) => <span dir="ltr" className="text-muted-foreground">{r.lastAsked}</span> },
    { id: "actions", header: "", align: "end", cell: () => (
      <Button asChild variant="outline" size="sm"><Link to="/help/articles"><Plus />{t("assistant.reports.addArticle")}</Link></Button>
    ) },
  ]

  const topCols: Column<SearchStat>[] = [
    { id: "question", header: t("assistant.reports.question"), cell: (r) => <span className="font-semibold">{r.question}</span> },
    { id: "searches", header: t("assistant.reports.searches"), cell: (r) => formatNumber(r.searches) },
    { id: "helpful", header: t("assistant.reports.helpful"), cell: (r) => <span className="text-success">{formatNumber(r.helpful)}</span> },
    { id: "notHelpful", header: t("assistant.reports.notHelpful"), cell: (r) => <span className="text-destructive">{formatNumber(r.notHelpful)}</span> },
    { id: "ratio", header: t("assistant.reports.ratio"), cell: (r) => {
      const ratio = r.helpful / Math.max(1, r.helpful + r.notHelpful)
      return (
        <div className="flex min-w-36 items-center gap-2">
          <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-destructive-soft">
            <div className="h-full rounded-full bg-success" style={{ width: pct(ratio) }} />
          </div>
          <span className="w-10 text-end text-xs font-medium tabular-nums">{pct(ratio)}</span>
        </div>
      )
    } },
  ]

  return (
    <>
      <PageHeader title={t("assistant.reports.title")} description={t("assistant.reports.description")} />
      <SummaryCards cards={[
        { title: t("assistant.reports.totalSearches"), value: formatNumber(answered + unanswered), icon: Search, color: "blue" },
        { title: t("assistant.reports.unansweredRate"), value: pct(unanswered / (answered + unanswered)), icon: MessageSquareWarning, color: "red" },
        { title: t("assistant.reports.helpfulRate"), value: pct(yes / (yes + no)), icon: ThumbsUp, color: "green" },
      ]} />
      <div className="flex flex-col gap-6">
        <SectionCard title={t("assistant.reports.unanswered")} description={t("assistant.reports.unansweredHint")}>
          <DataTable rows={MOCK_UNANSWERED} columns={unansweredCols} rowKey={(r) => r.id} pager={false}
            empty={<EmptyState icon={<MessageSquareWarning />} title={t("common.noData")} />} />
        </SectionCard>
        <SectionCard title={t("assistant.reports.top")} description={t("assistant.reports.topHint")}>
          <DataTable rows={MOCK_TOP_SEARCHES} columns={topCols} rowKey={(r) => r.id} pager={false}
            empty={<EmptyState icon={<MessageSquareWarning />} title={t("common.noData")} />} />
        </SectionCard>
      </div>
    </>
  )
}
