import { useCallback, useEffect, useState } from "react"

/** A short wait before the first letter, as a person would take before starting to type. */
const START_MS = 300
const PUNCTUATION = /[،؛.؟!?,:;]/

const between = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * How long to wait after typing `ch`, like a person typing: 40–70 ms a letter, a little longer at the end of a word,
 * and a clear pause after punctuation.
 */
function delayAfter(ch: string) {
  if (PUNCTUATION.test(ch)) return between(280, 420)
  if (ch === " ") return between(80, 140)
  return between(40, 70)
}

/** Texts already typed out (by key) during this visit, so reopening the panel or re-rendering shows them whole. */
const typed = new Set<string>()

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Shows `text` as if a person were typing it. `key` names this appearance of the text (for example the search and the
 * article): the effect runs once per key. No key, or a user who prefers reduced motion, gets the full text at once.
 * `skip()` shows the rest immediately.
 */
export function useTypewriter(text: string, key?: string) {
  const instant = !key || typed.has(key) || reducedMotion()
  const [count, setCount] = useState(instant ? text.length : 0)
  const done = count >= text.length

  const skip = useCallback(() => setCount(text.length), [text.length])

  useEffect(() => {
    // Marked as soon as typing starts: closing the panel half way and opening it again shows the whole text.
    if (key) typed.add(key)
    if (done) return
    const timer = window.setTimeout(() => setCount((c) => Math.min(text.length, c + 1)), count === 0 ? START_MS : delayAfter(text[count - 1]))
    return () => window.clearTimeout(timer)
  }, [count, done, key, text])

  return { shown: text.slice(0, count), done, skip }
}
