import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

const TOAST_ID = "desktop-update"

/**
 * Desktop app only: a small notice when a new version has been downloaded in the background. "Restart and update" closes the
 * window the normal way (the backup on close still runs) and installs; "Later" only hides it, and the update installs when the app is closed.
 */
export function UpdateNotice() {
  const { t } = useTranslation()

  useEffect(() => {
    const update = window.desktop?.update
    if (!update) return
    const show = (version: string) =>
      toast(t("desktopUpdate.title"), {
        id: TOAST_ID,
        description: t("desktopUpdate.ready", { version }),
        duration: Infinity,
        action: { label: t("desktopUpdate.restart"), onClick: () => update.restart() },
        cancel: { label: t("desktopUpdate.later"), onClick: () => toast.dismiss(TOAST_ID) },
      })
    void update.pending().then((version) => version && show(version))
    return update.onReady(show)
  }, [t])

  return null
}
