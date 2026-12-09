import { RefreshCw } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useConnection, type ConnectionSpeed } from "../hooks/useConnection"

const TONE: Record<ConnectionSpeed, string> = { fast: "text-success", medium: "text-warning", slow: "text-destructive", offline: "text-destructive" }
const SOFT: Record<ConnectionSpeed, string> = { fast: "bg-success-soft", medium: "bg-warning-soft", slow: "bg-destructive-soft", offline: "bg-destructive-soft" }
const SPEED_KEY: Record<ConnectionSpeed, string> = { fast: "pos1.speedFast", medium: "pos1.speedMedium", slow: "pos1.speedSlow", offline: "pos1.speedOffline" }
/** Wifi arcs lit for each speed; the rest are dimmed. */
const BARS: Record<ConnectionSpeed, number> = { fast: 3, medium: 2, slow: 1, offline: 0 }

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums" dir="ltr">{value}</span>
    </div>
  )
}

/** The connection badge in the POS strip: the speed class on the button, the measured details in a popover. */
export function ConnectionIndicator() {
  const { t, i18n } = useTranslation()
  const c = useConnection()
  const bars = BARS[c.speed]
  const na = t("pos1.connectionUnavailable")
  const label = t(SPEED_KEY[c.speed])
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={t("pos1.connectionTitle")} className={cn("flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-1 transition-colors hover:bg-muted", TONE[c.speed])}>
          <span className="hidden text-xs font-bold @md:inline">{label}</span>
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
            <path d="M1.42 9a16 16 0 0 1 21.16 0" opacity={bars >= 3 ? 1 : 0.25} />
            <path d="M5 12.55a11 11 0 0 1 14.08 0" opacity={bars >= 2 ? 1 : 0.25} />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" opacity={bars >= 1 ? 1 : 0.25} />
            <circle cx="12" cy="20" r="1" fill="currentColor" />
          </svg>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-3 rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[15px] font-semibold">{t("pos1.connectionTitle")}</div>
          <span className={cn("rounded-md px-2 py-1 text-xs font-medium", SOFT[c.speed], TONE[c.speed])}>{label}</span>
        </div>
        <div className="divide-y divide-border">
          <Row label={t("pos1.connectionStatus")} value={t(c.speed === "offline" ? "pos1.connectionOffline" : "pos1.connectionOnline")} />
          <Row label={t("pos1.connectionLatency")} value={c.latency == null ? na : `${c.latency} ms`} />
          <Row label={t("pos1.connectionType")} value={c.effectiveType ? c.effectiveType.toUpperCase() : na} />
          <Row label={t("pos1.connectionDownlink")} value={c.downlink != null ? `${c.downlink} Mbps` : na} />
          <Row label={t("pos1.connectionRtt")} value={c.rtt != null ? `${c.rtt} ms` : na} />
          <Row label={t("pos1.connectionLastCheck")} value={c.checkedAt ? c.checkedAt.toLocaleTimeString(i18n.language) : na} />
        </div>
        <Button type="button" variant="secondary" disabled={c.checking} onClick={() => void c.check()} className="w-full">
          <RefreshCw className={cn("size-4", c.checking && "animate-spin")} />
          {t(c.checking ? "pos1.connectionChecking" : "pos1.connectionRecheck")}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
