import { useEffect } from "react"
import { useTranslation } from "react-i18next"

/** Desktop app only: gives the tray icon's menu its texts in the current language (the menu itself belongs to the desktop shell). */
export function TrayTexts() {
  const { t, i18n } = useTranslation()
  useEffect(() => {
    window.desktop?.setTrayTexts({ open: t("desktopTray.open"), quit: t("desktopTray.quit") })
  }, [t, i18n.language])
  return null
}
