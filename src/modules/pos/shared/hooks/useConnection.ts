import { useCallback, useEffect, useRef, useState } from "react"
import { API_BASE_URL } from "@/shared/http/config"

export type ConnectionSpeed = "fast" | "medium" | "slow" | "offline"

/** The browser's own estimate; only Chromium browsers provide it. */
type NetworkInformation = { effectiveType?: string; downlink?: number; rtt?: number; addEventListener: (type: "change", cb: () => void) => void; removeEventListener: (type: "change", cb: () => void) => void }

const INTERVAL = 30_000
const TIMEOUT = 8_000

export const speedOf = (ms: number | null): ConnectionSpeed => (ms == null ? "offline" : ms < 300 ? "fast" : ms < 800 ? "medium" : "slow")

const getNetwork = () => (navigator as Navigator & { connection?: NetworkInformation }).connection

/**
 * Round trip to the server, measured with one tiny HEAD request (any reply counts: only the time matters). It repeats every
 * 30 seconds while the tab is visible, and again when the browser reports a network change or the tab comes back.
 */
export function useConnection() {
  const [latency, setLatency] = useState<number | null>(null)
  const [checkedAt, setCheckedAt] = useState<Date | null>(null)
  const [checking, setChecking] = useState(false)
  const [, setNetworkTick] = useState(0)
  const busy = useRef(false)

  const check = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    setChecking(true)
    let ms: number | null = null
    if (navigator.onLine) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
      const start = performance.now()
      try {
        await fetch(`${API_BASE_URL}/?_=${Date.now()}`, { method: "HEAD", mode: "no-cors", cache: "no-store", signal: ctrl.signal })
        ms = Math.round(performance.now() - start)
      } catch {
        ms = null
      } finally {
        clearTimeout(timer)
      }
    }
    setLatency(ms)
    setCheckedAt(new Date())
    setChecking(false)
    busy.current = false
  }, [])

  useEffect(() => {
    const run = () => { if (!document.hidden) void check() }
    run()
    const id = setInterval(run, INTERVAL)
    const net = getNetwork()
    const onNetwork = () => { setNetworkTick((n) => n + 1); run() }
    document.addEventListener("visibilitychange", run)
    window.addEventListener("online", onNetwork)
    window.addEventListener("offline", onNetwork)
    net?.addEventListener("change", onNetwork)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", run)
      window.removeEventListener("online", onNetwork)
      window.removeEventListener("offline", onNetwork)
      net?.removeEventListener("change", onNetwork)
    }
  }, [check])

  const net = getNetwork()
  return {
    latency,
    speed: speedOf(latency),
    checkedAt,
    checking,
    check,
    effectiveType: net?.effectiveType,
    downlink: net?.downlink,
    rtt: net?.rtt,
  }
}
