import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { useTabForm, type TabFormProps } from "../components/useTabForm"

/** A sales settings tab as a form, in the current system's look: a grid with a cancel / save footer. */
export function SalesTabForm({ groups, Fields, schema, defaults, readOnly }: TabFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { save, submit, leave, fields } = useTabForm({ groups, Fields, schema, defaults })
  return (
    <form onSubmit={submit} noValidate>
      {fields(readOnly)}
      {readOnly && <p className="mt-4 text-sm text-muted-foreground">{t("settings.readOnly")}</p>}
      <div className="mt-8 flex flex-col-reverse justify-between gap-3 rounded border border-border px-3 py-4 sm:flex-row">
        <Button type="button" size="lg" variant="destructive" className="h-12 w-full px-8 sm:w-auto" onClick={() => navigate(-1)}>{t("common.cancel")}</Button>
        {!readOnly && <Button type="submit" size="lg" className="h-12 w-full px-8 text-base sm:w-auto" disabled={save.isPending}>{t("settings.saveSettings")}</Button>}
      </div>
      {leave}
    </form>
  )
}
