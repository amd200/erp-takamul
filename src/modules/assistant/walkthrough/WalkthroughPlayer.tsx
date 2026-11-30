import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { CircleCheck, Loader2, MousePointer2, Pause, Play, RotateCcw } from "lucide-react"
import { useTranslation } from "react-i18next"
import { frameAt, totalMs, typedLength } from "./timeline"
import type { Target, Walkthrough } from "./types"

type Point = { x: number; y: number }
const ease = (q: number) => (q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2)

/** The screens run at a desktop size and are scaled down to the dialog, so they look exactly as in the app. */
const VIEW_W = 1280
const viewHeight = () => Math.min(900, Math.max(640, window.innerHeight))

const find = (root: HTMLElement, target: Target) => (typeof target === "string" ? root.querySelector(target) : target(root)) as HTMLElement | null

/** Types into a React-controlled input as a person would: the value changes and React's onChange runs. */
function setInputValue(el: HTMLElement, value: string) {
  const input = el as HTMLInputElement
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value)
  input.dispatchEvent(new Event("input", { bubbles: true }))
}

/**
 * Plays a walkthrough on the real screens: they run inside the stage (their own router and a copy of the app's data, see
 * the walkthrough's `mount`), scaled down, and cannot be used by hand. A cursor glides to each target and clicks, types or
 * picks for real; «save» is only shown, never sent. Progress bar, play / pause / replay and the current step sit underneath.
 * Narration (`audioUrl`) plays and pauses with it.
 */
export function WalkthroughPlayer({ walkthrough: w, header }: {
  walkthrough: Walkthrough
  /** Draws the dialog header around the current step text (so the step can sit beside the title). */
  header: (step: ReactNode) => ReactNode
}) {
  const { t } = useTranslation()
  const source = useQueryClient()
  const total = totalMs(w)
  const [viewH] = useState(viewHeight)
  const [run, setRun] = useState(0)
  const [ready, setReady] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [scale, setScale] = useState(0.5)
  const stage = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const sceneBox = useRef<HTMLDivElement>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const ripple = useRef<HTMLSpanElement>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const from = useRef<{ index: number; pos: Point | null }>({ index: -1, pos: null })
  const pos = useRef<Point | null>(null)
  const doneActs = useRef(new Set<number>())
  const typed = useRef(new Map<number, number>())

  const frame = frameAt(w, elapsed)

  // Fit the desktop-size screens to the stage width.
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const fit = () => setScale(el.clientWidth / VIEW_W)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Start (and on replay restart) the real screens.
  useEffect(() => {
    const box = sceneBox.current
    if (!box) return
    let stop: (() => void) | undefined
    let alive = true
    setReady(false)
    w.load().then(({ mount }) => {
      if (!alive) return
      const host = document.createElement("div")
      box.appendChild(host)
      const unmount = mount(host, source, w.path)
      stop = () => { unmount(); host.remove() }
      // Give the first screen a moment to render before the cursor moves.
      window.setTimeout(() => { if (alive) { setReady(true); setPlaying(true) } }, 500)
    })
    return () => { alive = false; stop?.() }
  }, [run, w, source])

  // The clock.
  useEffect(() => {
    if (!playing || !ready) return
    let last: number | null = null
    let raf = requestAnimationFrame(function tick(now) {
      // At most 100 ms a frame: a throttled (background) tab slows the demo down instead of skipping actions.
      if (last !== null) { const dt = Math.max(0, Math.min(100, now - last)); setElapsed((e) => Math.min(total, e + dt)) }
      last = now
      raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [playing, ready, total])

  useEffect(() => { if (elapsed >= total) setPlaying(false) }, [elapsed, total])

  // Narration follows play / pause (not every frame, so the clock does not keep restarting it).
  useEffect(() => {
    if (!w.audioUrl || !ready) return
    const a = (audio.current ??= new Audio(w.audioUrl))
    if (playing) {
      if (Number.isFinite(a.duration) && elapsed / 1000 < a.duration) a.currentTime = elapsed / 1000
      a.play().catch(() => {})
    } else a.pause()
  }, [playing, ready, w.audioUrl])
  useEffect(() => () => { audio.current?.pause() }, [])

  // Each frame: do what the running action does on the screens, then place the cursor and the click ripple.
  useLayoutEffect(() => {
    const box = stage.current
    const root = sceneBox.current
    const scroll = scroller.current
    if (!box || !root || !scroll || !cursor.current || !ready) return
    const { index, p, action } = frame
    const el = find(root, action.target)

    // A new action: bring its target into view inside the screens.
    if (from.current.index !== index) {
      from.current = { index, pos: pos.current }
      if (el) {
        const er = el.getBoundingClientRect(), sr = scroll.getBoundingClientRect()
        const top = (er.top - sr.top) / scale, bottom = (er.bottom - sr.top) / scale
        if (top < 70 || bottom > viewH - 40) scroll.scrollTo({ top: scroll.scrollTop + top - viewH / 2 + (bottom - top) / 2, behavior: "smooth" })
      }
    }

    // Anything an earlier action left undone (a frame came late) is finished first, in order.
    for (let i = 0; i < index; i++) {
      const a = w.actions[i]
      const prev = doneActs.current.has(i) ? null : find(root, a.target)
      if (!prev) continue
      doneActs.current.add(i)
      if (a.action === "type" && a.value) setInputValue(prev, a.value)
      if (a.action === "click") prev.click()
      if (a.action === "select" && a.value) prev.dispatchEvent(new KeyboardEvent("keydown", { key: a.value[0], bubbles: true }))
      if (a.action === "tap" && a.toast) setToast(a.toast)
    }

    if (el && !doneActs.current.has(index)) {
      if (action.action === "type" && action.value) {
        const n = typedLength(action.value, p)
        if (n > (typed.current.get(index) ?? 0)) {
          if (!typed.current.has(index)) el.focus({ preventScroll: true })
          typed.current.set(index, n)
          setInputValue(el, action.value.slice(0, n))
        }
        if (n >= action.value.length) doneActs.current.add(index)
      } else if (p >= 0.6) {
        doneActs.current.add(index)
        if (action.action === "click") el.click()
        if (action.action === "select" && action.value) {
          el.focus({ preventScroll: true })
          el.dispatchEvent(new KeyboardEvent("keydown", { key: action.value[0], bubbles: true }))
        }
        if (action.action === "tap" && action.toast) setToast(action.toast)
      }
    }

    const b = box.getBoundingClientRect()
    const rest: Point = { x: b.width / 2, y: b.height * 0.85 }
    const start = from.current.pos ?? rest
    let end = start
    if (el) { const r = el.getBoundingClientRect(); end = { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 } }
    const q = ease(Math.min(1, p / (action.action === "type" ? 0.25 : 0.6)))
    const now = { x: start.x + (end.x - start.x) * q, y: start.y + (end.y - start.y) * q }
    pos.current = now
    cursor.current.style.transform = `translate(${now.x}px, ${now.y}px)`
    if (ripple.current) {
      ripple.current.style.transform = `translate(${end.x}px, ${end.y}px)`
      ripple.current.style.opacity = playing && action.action !== "type" && action.action !== "move" && p > 0.6 && p < 0.95 ? "1" : "0"
    }
  })

  const replay = () => {
    audio.current?.pause()
    if (audio.current) audio.current.currentTime = 0
    from.current = { index: -1, pos: null }
    pos.current = null
    doneActs.current = new Set()
    typed.current = new Map()
    setToast(null)
    setElapsed(0)
    setPlaying(false)
    setRun((r) => r + 1)
  }
  const toggle = () => (elapsed >= total ? replay() : setPlaying((p) => !p))
  const step = w.steps[frame.action.step]
  const labels = Object.fromEntries(Object.entries(step.labels ?? {}).map(([k, v]) => [k, t(v)]))

  const pct = (elapsed / total) * 100
  const label = playing ? t("assistant.player.pause") : elapsed >= total ? t("assistant.player.replay") : t("assistant.player.play")

  return (
    <>
    {header(
      <span aria-live="polite" title={t(step.key, labels)}>
        <span className="font-semibold text-foreground">{t("assistant.player.stepOf", { n: frame.action.step + 1, total: w.steps.length })}:</span> {t(step.key, labels)}
      </span>,
    )}
    {/* As wide as the dialog allows, but short enough that it stays on screen. */}
    <div className="mx-auto flex w-full flex-col gap-2" style={{ maxWidth: `calc((100dvh - 190px) * ${VIEW_W / viewH})` }}>

      {/* The controls: a compact bar above the demo, centred. */}
      <div className="mx-auto flex w-[min(420px,100%)] items-center gap-1.5 rounded-md border bg-card px-1.5 py-1">
        <button type="button" disabled={!ready} onClick={toggle} aria-label={label} title={label} className="grid size-7 shrink-0 place-items-center rounded-sm text-foreground hover:bg-muted disabled:opacity-50 [&_svg]:size-3.5">
          {playing ? <Pause className="fill-current" /> : elapsed >= total ? <RotateCcw /> : <Play className="fill-current" />}
        </button>
        {/* Once finished the first button is already «replay», so the second one goes. */}
        {elapsed < total && (
          <button type="button" onClick={replay} aria-label={t("assistant.player.replay")} title={t("assistant.player.replay")} className="grid size-7 shrink-0 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-3.5"><RotateCcw /></button>
        )}
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        <span dir="ltr" className="px-1 text-[11px] text-muted-foreground tabular-nums">{fmt(elapsed)} / {fmt(total)}</span>
      </div>

      <div className="relative">
        <div ref={stage} className="relative w-full overflow-hidden rounded-md border bg-background" aria-hidden="true" style={{ aspectRatio: `${VIEW_W} / ${viewH}` }}>
          {/* The screens: desktop size, scaled to fit; not usable by hand. Placed from the left in pixels, as measured. */}
          <div className="pointer-events-none absolute top-0 left-0 origin-top-left select-none" style={{ width: VIEW_W, height: viewH, transform: `scale(${scale})` }}>
            <div ref={scroller} className="h-full w-full overflow-hidden">
              <div ref={sceneBox} key={run} className="min-h-full" />
            </div>
          </div>

          {!ready && <div className="absolute inset-0 grid place-items-center bg-background/70"><Loader2 className="size-6 animate-spin text-primary" /></div>}

          {toast && (
            <div className="absolute end-3 bottom-14 flex items-center gap-2 rounded-md border bg-popover px-3 py-2 text-xs font-medium text-popover-foreground shadow-lg animate-in fade-in slide-in-from-bottom-2">
              <CircleCheck className="size-4 text-success" />{t(toast)}
            </div>
          )}

          <span ref={ripple} className="pointer-events-none absolute top-0 left-0 -mt-4 -ml-4 size-8 rounded-full bg-primary/30 ring-2 ring-primary/60 transition-opacity duration-150" style={{ opacity: 0 }} />
          <div ref={cursor} className="pointer-events-none absolute top-0 left-0 drop-shadow-md" style={{ transform: "translate(-100px,-100px)" }}>
            <MousePointer2 className="size-5 -translate-x-[3px] -translate-y-[2px] fill-foreground text-background" />
          </div>
        </div>

      </div>
    </div>
    </>
  )
}

const fmt = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }
