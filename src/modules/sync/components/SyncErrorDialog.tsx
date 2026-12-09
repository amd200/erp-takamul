import { Copy } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { SyncRun } from "../types"

/** The full error of one sync run: it can be long, so the table only shows its first lines. */
export function SyncErrorDialog({ run, onOpenChange }: { run: SyncRun | null; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation()
  const text = run ? [run.errorCode, run.errorMessage].filter(Boolean).join("\n") : ""

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t("sync.errorCopied"))
    } catch {
      toast.error(t("common.loadFailed"))
    }
  }

  return (
    <Dialog open={!!run} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("sync.errorDetails")}</DialogTitle>
          {run?.errorCode && <DialogDescription dir="ltr" className="text-start">{run.errorCode}</DialogDescription>}
        </DialogHeader>
        <DialogBody>
          <p className="max-h-[50vh] overflow-y-auto rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">{run?.errorMessage}</p>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>{t("common.close")}</Button>
          <Button size="lg" onClick={() => void copy()}><Copy />{t("sync.copyError")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
