import { useCallback, useEffect, useState } from "react"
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
  if (e.isNetwork) return "localBackup.err.unreachable"
  if (e.status === 401) return "localBackup.err.unauthorized"
  if (e.status === 403) return "localBackup.err.forbidden"
  return "localBackup.err.generic"
}

/** The server's own words under our explanation (SQL errors come this way), when it sent any. */
const backupErrorDetail = (e: unknown) => (e instanceof ApiError && e.status !== 0 ? e.message : null)

/**
 * Desktop app only: when the window is closed (and backup on close is on), asks whether to make a backup into the Backups
 * folder first. Yes backs up then closes, no closes, cancel (or Esc) keeps the app open. Closing to install an update backs
 * up without asking. A failure never traps the user: they can retry or close without a backup, and can close without one at any time.
 */
export function CloseBackupDialog() {
  const { t } = useTranslation()
  const [step, setStep] = useState<"ask" | "backup" | null>(null)
  const backup = useLocalBackup()
  const { mutate, reset } = backup

  const run = useCallback(() => {
    setStep("backup")
    mutate(undefined, { onSuccess: () => window.desktop?.backup.closeNow() })
  }, [mutate])

  useEffect(() => window.desktop?.backup.onBeforeClose((ask) => {
    const desktop = window.desktop!.backup
    desktop.ackClose()
    // Nobody signed in: the local API would refuse the request, so there is nothing to back up with.
    if (!useAuthStore.getState().session) return desktop.closeNow()
    reset()
    if (ask) setStep("ask")
    else run()
  }), [reset, run])

  const closeWithout = () => window.desktop?.backup.closeNow()
  const cancel = () => { setStep(null); window.desktop?.backup.cancelClose() }
  const asking = step === "ask"
  const failed = backup.isError

  return (
    <Dialog open={step !== null} onOpenChange={() => { /* closes only through its buttons and Esc */ }}>
      <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => { e.preventDefault(); if (asking || failed) cancel() }} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("localBackup.closing.title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("localBackup.title")}</DialogDescription>
        </DialogHeader>
        {asking ? (
          <p className="text-sm">{t("localBackup.closing.ask")}</p>
        ) : failed ? (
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
          {(asking || failed) && <Button size="lg" variant="ghost" onClick={cancel}>{t("localBackup.closing.cancel")}</Button>}
          {asking ? (
            <>
              <Button size="lg" variant="outline" onClick={closeWithout}>{t("localBackup.closing.no")}</Button>
              <Button size="lg" autoFocus onClick={run}>{t("localBackup.closing.yes")}</Button>
            </>
          ) : (
            <>
              <Button size="lg" variant="outline" onClick={closeWithout}>{t("localBackup.closing.closeWithout")}</Button>
              {failed && <Button size="lg" onClick={run}>{t("localBackup.closing.retry")}</Button>}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
