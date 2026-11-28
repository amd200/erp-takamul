import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** The old system's status chip: a flat rounded-md tag, text-xs medium, with a soft tinted background. */
const TONES = {
  success: "text-[#09ad95] bg-[#00e6821a] dark:text-success dark:bg-success-soft",
  danger: "text-[#b40b09] bg-[#f50b0b1a] dark:text-destructive dark:bg-destructive-soft",
  warning: "text-[#f59e0b] bg-[#fef3c7] dark:text-warning dark:bg-warning-soft",
  refunded: "text-[#ef4444] bg-[#fee2e2] dark:text-destructive dark:bg-destructive-soft",
  neutral: "bg-slate-100 text-slate-700 dark:bg-muted dark:text-muted-foreground",
} as const

export type StatusTone = keyof typeof TONES

export function StatusBadge({ tone, className, ...props }: ComponentProps<"span"> & { tone: StatusTone }) {
  return <span className={cn("inline-flex items-center rounded-md px-2 py-1 text-xs font-medium", TONES[tone], className)} {...props} />
}
