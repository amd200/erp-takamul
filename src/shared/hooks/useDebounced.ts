import { useEffect, useState } from "react"

const DEBOUNCE_MS = 250

/** A value that follows `value` after it has stopped changing for a moment, so typing does not ask the server per key. */
export function useDebounced<T>(value: T, ms = DEBOUNCE_MS) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return settled
}
