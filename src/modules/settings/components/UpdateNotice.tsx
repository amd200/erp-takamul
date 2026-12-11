import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

const TOAST_ID = "desktop-update"

/**
 * Desktop app only: a small notice from the moment a new version is found. It shows the download progress, then "Restart and
 * update", which closes the window the normal way (the backup on close still runs) and installs; a failed download offers a
 * retry. "Later" only hides it: a hidden download stays hidden, and the notice comes back when it finishes or fails. The update
 * installs when the app is closed.
 */
export function UpdateNotice() {
  const { t, i18n } = useTranslation()

  useEffect(() => {
    const update = window.desktop?.update
    if (!update) return
    let hidden = false // "Later" was chosen while downloading
    const later = { label: t("desktopUpdate.later"), onClick: () => { hidden = true; toast.dismiss(TOAST_ID) } }
    const show = (state: DesktopUpdateState | null) => {
      if (!state) return void toast.dismiss(TOAST_ID)
      const { status, version, percent } = state
      // `action` is always passed: a toast updated by id keeps whatever is not replaced.
      const common = { id: TOAST_ID, duration: Infinity, cancel: later, onDismiss: () => { hidden = true } }
      if (status === "downloading") {
        if (hidden) return
        toast(t("desktopUpdate.title"), {
          ...common,
          action: undefined,
          description: (
            <div className="flex min-w-48 flex-col gap-1.5">
              <span>{t("desktopUpdate.downloading", { version, percent })}</span>
              <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-green-600 transition-[width]" style={{ width: `${percent}%` }} />
              </div>
            </div>
          ),
        })
        return
      }
      hidden = false
      if (status === "error")
        toast.error(t("desktopUpdate.failed"), {
          ...common,
          description: t("desktopUpdate.failedHint"),
          // preventDefault keeps the toast open: it turns into the progress bar again.
          action: { label: t("desktopUpdate.retry"), onClick: (e) => { e.preventDefault(); update.retry() } },
        })
      else
        toast.success(t("desktopUpdate.title"), {
          ...common,
          description: t("desktopUpdate.ready", { version }),
          action: { label: t("desktopUpdate.restart"), onClick: () => update.restart({ title: t("desktopUpdate.installingTitle"), message: t("desktopUpdate.installingHint"), rtl: i18n.dir() === "rtl" }) },
        })
    }
    const unsubscribe = update.onStatus(show)
    void update.status().then((state) => state && show(state))
    return unsubscribe
  }, [t, i18n])

  return null
}
