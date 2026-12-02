import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { LANGUAGES } from "@/shared/i18n"
import type { Settings } from "./types"

/**
 * The languages the settings offer. When the current one is not among them, switches to the first that is. A switch the
 * server does not send counts as on, and so does every language if all of them are off.
 */
export function useLanguages(settings: Settings | undefined) {
  const { i18n } = useTranslation()
  const tab = settings?.languagesTab
  const offered = useMemo(() => {
    const on = LANGUAGES.filter((l) => tab?.[l.setting] !== false)
    return on.length ? on : LANGUAGES
  }, [tab])
  useEffect(() => {
    if (!offered.some((l) => l.code === i18n.language)) i18n.changeLanguage(offered[0].code)
  }, [offered, i18n, i18n.language])
  return offered
}
