import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Loader2, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useAuthStore } from "@/shared/auth/authStore"
import { ApiError } from "@/shared/http/ApiError"
import { useLocalBackup } from "../queries"

/** The Local API's error codes explained in this dialog; any other code falls back to the generic text. */
const CODES = ["invalid_path", "invalid_backup_target", "local_api_disabled", "backup_file_exists", "tenant_database_not_configured", "database_backup_failed", "backup_file_unavailable"]

/** The translation key that explains a backup error: by the Local API's `code`, else by status. */
function backupErrorKey(e: unknown) {
  if (e instanceof Error && e.message === "noFolder") return "localBackup.err.noFolder"
  if (!(e instanceof ApiError)) return "localBackup.err.generic"
  if (e.code && CODES.includes(e.code)) return `localBackup.err.${e.code}`
  if (e.status === 401) return "localBackup.err.unauthorized"
  if (e.status === 403) return "localBackup.err.forbidden"
  return "localBackup.err.generic"
}

/** The server's own words under our explanation (SQL errors come this way), when it sent any. */
const backupErrorDetail = (e: unknown) => (e instanceof ApiError && e.status !== 0 ? e.message : null)

/**
 * Desktop app only: when the window is closed (and backup on close is on), makes a backup into the Backups folder first,
 * then closes. A failure never traps the user: they can retry or close without a backup, and can close without one at any time.
 */
export function CloseBackupDialog() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const backup = useLocalBackup()
  const { mutate } = backup

  useEffect(() => window.desktop?.backup.onBeforeClose(() => {
    const desktop = window.desktop!.backup
    desktop.ackClose()
    // Nobody signed in: the local API would refuse the request, so there is nothing to back up with.
    if (!useAuthStore.getState().session) return desktop.closeNow()
    setOpen(true)
    mutate(undefined, { onSuccess: () => desktop.closeNow() })
  }), [mutate])

  const closeWithout = () => window.desktop?.backup.closeNow()
  const retry = () => mutate(undefined, { onSuccess: () => window.desktop?.backup.closeNow() })
  const failed = backup.isError

  return (
    <Dialog open={open} onOpenChange={() => { /* closes only through its buttons */ }}>
      <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("localBackup.closing.title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("localBackup.title")}</DialogDescription>
        </DialogHeader>
        {failed ? (
          <div className="rounded-lg bg-destructive-soft p-3 text-sm" role="alert">
            <div className="flex items-center gap-2 font-semibold text-destructive"><TriangleAlert className="size-4 shrink-0" />{t(backupErrorKey(backup.error))}</div>
            {backupErrorDetail(backup.error) && <p className="mt-2 break-words text-foreground">{backupErrorDetail(backup.error)}</p>}
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm" role="status">
            <Loader2 className="size-5 shrink-0 animate-spin text-primary" />
            {t("localBackup.closing.running")}
          </div>
        )}
        <DialogFooter>
          <Button size="lg" variant="outline" onClick={closeWithout}>{t("localBackup.closing.closeWithout")}</Button>
          {failed && <Button size="lg" onClick={retry}>{t("localBackup.closing.retry")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
