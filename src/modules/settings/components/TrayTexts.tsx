import { useEffect } from "react"
import { useTranslation } from "react-i18next"

/** Desktop app only: gives the tray icon's menu its texts in the current language (the menu itself belongs to the desktop shell). */
export function TrayTexts() {
  const { t, i18n } = useTranslation()
  useEffect(() => {
    window.desktop?.setFolderTexts({ data: t("desktopTray.openData"), backups: t("desktopTray.openBackups") })
    window.desktop?.setTrayTexts({ open: t("desktopTray.open"), autoStart: t("desktopTray.autoStart"), keepAwake: t("desktopTray.keepAwake"), lowPerf: t("desktopTray.lowPerf"), lowPerfAsk: t("desktopTray.lowPerfAsk"), restartNow: t("desktopTray.restartNow"), restartLater: t("desktopTray.restartLater"), quit: t("desktopTray.quit") })
  }, [t, i18n.language])
  useEffect(() => {
    window.desktop?.setUpdateTexts({ version: t("desktopTray.version"), check: t("desktopTray.checkUpdate"), none: t("desktopTray.updateNone"), available: t("desktopTray.updateAvailable"), failed: t("desktopTray.updateFailed") })
  }, [t, i18n.language])
  useEffect(() => {
    window.desktop?.setJumpTexts({ home: t("desktopTray.open"), pos: t("desktopTray.jumpPos"), invoices: t("desktopTray.jumpInvoices"), shifts: t("desktopTray.jumpShifts") })
  }, [t, i18n.language])
  return null
}
