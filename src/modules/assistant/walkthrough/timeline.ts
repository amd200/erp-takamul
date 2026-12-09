import type { Walkthrough } from "./types"

export const totalMs = (w: Walkthrough) => w.actions.reduce((s, a) => s + a.ms, 0)

/** The action running at `t` ms and how far through it (0–1). */
export function frameAt(w: Walkthrough, t: number) {
  let start = 0
  for (let i = 0; i < w.actions.length; i++) {
    const a = w.actions[i]
    if (t < start + a.ms) return { index: i, p: (t - start) / a.ms, action: a }
    start += a.ms
  }
  const i = w.actions.length - 1
  return { index: i, p: 1, action: w.actions[i] }
}

/** How many characters of a `type` action are on screen at `p`: typing starts once the cursor has reached the field. */
export const typedLength = (value: string, p: number) => Math.ceil(value.length * Math.max(0, Math.min(1, (p - 0.25) / 0.65)))
