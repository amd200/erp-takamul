import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { P } from "@/shared/permissions/permissions"
import { useCan } from "@/shared/permissions/usePermission"
import { usePendingOrdersCount } from "../queries"

const SIZE = 32

/** The badge picture: a red circle with the number ("9+" above nine), as a PNG data URL. */
function badgePng(count: number) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = SIZE
  const g = canvas.getContext("2d")
  if (!g) return null
  g.fillStyle = "#dc2626"
  g.beginPath()
  g.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = "#ffffff"
  g.textAlign = "center"
  g.textBaseline = "middle"
  const text = count > 9 ? "9+" : String(count)
  g.font = `bold ${text.length > 1 ? 18 : 22}px Arial, sans-serif`
  g.fillText(text, SIZE / 2, SIZE / 2 + 1)
  return canvas.toDataURL("image/png")
}

/** Desktop app only: shows the number of waiting orders on the taskbar icon (a badge over the icon); no badge at zero. */
export function TaskbarBadge() {
  const { t } = useTranslation()
  const allowed = useCan()(P.orderRequests.view)
  const { data } = usePendingOrdersCount(allowed)
  const count = allowed ? (data ?? 0) : 0

  useEffect(() => {
    window.desktop?.setBadgeCount(count, count > 0 ? badgePng(count) : null, t("desktopTray.pendingOrders", { count }))
  }, [count, t])
  return null
}
