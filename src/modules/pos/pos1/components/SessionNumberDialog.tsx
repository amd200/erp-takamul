import { useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

// The server column holds 50 characters.
const MAX_LENGTH = 50

type Props = { initial: string | null; onConfirm: (value: string | null) => void }

/** Asks for the session number (any text) before paying. It is stored and sent as the order's `tableNumber`. */
export function SessionNumberDialog({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-6">
        <DialogHeader>
          <DialogTitle>{t("pos.selectSessionNumber")}</DialogTitle>
          <DialogDescription className="sr-only">{t("pos.selectSessionNumber")}</DialogDescription>
        </DialogHeader>
        <SessionNumberForm {...props} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

/** Mounted with the dialog's content, so it opens on the number already chosen. */
function SessionNumberForm({ initial, onConfirm, onCancel }: Props & { onCancel: () => void }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initial ?? "")

  // Done with nothing means no number.
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onConfirm(value.trim() || null)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input autoFocus dir="auto" autoComplete="off" maxLength={MAX_LENGTH} aria-label={t("pos.selectSessionNumber")}
        className="h-10 rounded-lg text-sm" value={value} onFocus={(e) => e.target.select()}
        onChange={(e) => setValue(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>{t("common.cancel")}</Button>
        <Button type="submit" size="lg">{t("pos1.done")}</Button>
      </div>
    </form>
  )
}
