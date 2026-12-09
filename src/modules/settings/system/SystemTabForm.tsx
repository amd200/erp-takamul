import { Save } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTabForm, type TabFormProps } from "../components/useTabForm"

/** A system settings tab as a form: a titled box with a sticky save bar once something changed. */
export function SystemTabForm({ id, icon: Icon, groups, Fields, schema, defaults, readOnly }: TabFormProps) {
  const { t } = useTranslation()
  const { form, saved, save, submit, leave, fields } = useTabForm({ groups, Fields, schema, defaults })
  return (
    <form onSubmit={submit} noValidate>
      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5 text-[15px]">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon size={16} /></span>
              {t(`settings.s.${id}`)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {fields(readOnly)}
            {readOnly && <p className="mt-4 text-sm text-muted-foreground">{t("settings.readOnly")}</p>}
          </CardContent>
        </Card>
        {!readOnly && form.formState.isDirty && (
          <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t bg-background/90 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
            <span className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><span className="size-2 rounded-full bg-warning" />{t("settings.unsaved")}</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="lg" onClick={() => form.reset(saved)}>{t("settings.discard")}</Button>
              <Button type="submit" size="lg" disabled={save.isPending}><Save size={16} />{t("settings.saveSettings")}</Button>
            </div>
          </div>
        )}
      </div>
      {leave}
    </form>
  )
}
