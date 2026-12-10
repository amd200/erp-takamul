import { useState } from "react"
import { errorToast } from "@/shared/api/errors"

/** Print / PDF / Excel of every row: reads them all, is `busy` meanwhile, and toasts a failure. */
export function useReportExport(failKey = "reports.export_failed") {
  const [busy, setBusy] = useState(false)
  const withAll = async <T,>(readAll: () => Promise<T[]>, output: (all: T[]) => unknown) => {
    setBusy(true)
    try {
      await output(await readAll())
    } catch (e) {
      errorToast(e, failKey)
    } finally {
      setBusy(false)
    }
  }
  return { busy, withAll }
}
