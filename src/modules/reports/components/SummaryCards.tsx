import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const COLORS = {
  purple: ["bg-purple-50 dark:bg-purple-500/15", "text-purple-600 dark:text-purple-300"], blue: ["bg-blue-50 dark:bg-blue-500/15", "text-blue-600 dark:text-blue-300"], green: ["bg-success-soft", "text-success"],
  red: ["bg-red-50 dark:bg-red-500/15", "text-red-600 dark:text-red-300"], teal: ["bg-teal-50 dark:bg-teal-500/15", "text-teal-600 dark:text-teal-300"], slate: ["bg-slate-50 dark:bg-slate-500/15", "text-slate-600 dark:text-slate-300"], orange: ["bg-orange-50 dark:bg-orange-500/15", "text-orange-600 dark:text-orange-300"],
} as const

export type SummaryCard = { title: string; value: string | number; suffix?: string; icon?: LucideIcon; color?: keyof typeof COLORS
  /** The tinted card of the new report look. */
  main?: boolean }

/** The summary tiles above a report: a coloured icon, the title and the figure. */
export function SummaryCards({ cards }: { cards: SummaryCard[] }) {
  return (
    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map((c) => {
        const [bg, fg] = COLORS[c.color ?? "blue"]
        const Icon = c.icon
        return (
          <div key={c.title} className="rounded-2xl border border-border bg-card p-4 shadow-sm dark:bg-slate-900">
            <div className="flex items-center gap-4">
              {Icon && <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", bg)}><Icon size={24} className={fg} /></div>}
              <div className="flex-1 text-start">
                <p className="mb-1 text-sm font-medium text-slate-500 dark:text-slate-400">{c.title}</p>
                <h3 className="flex items-baseline gap-1 text-2xl font-bold text-slate-900 dark:text-foreground">
                  {c.value}{c.suffix && <span className="text-xs font-medium text-slate-400">{c.suffix}</span>}
                </h3>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
