import { useEffect, useRef } from "react"
import { usePosPath } from "@/modules/pos/shared/hooks/hooks"
import { router } from "./router"

/** Desktop app only: a Jump List task (right click on the taskbar icon) starts the app for a screen; this opens it in the window. */
export function DesktopRoute() {
  const posPath = usePosPath()
  const pos = useRef(posPath)
  pos.current = posPath
  useEffect(() => {
    const go = () => window.desktop?.route.take().then((route) => { if (route) router.navigate(route === "pos" ? pos.current : route) })
    go()
    return window.desktop?.route.onPending(go)
  }, [])
  return null
}
