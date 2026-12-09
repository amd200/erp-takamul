import { useEffect, useMemo, type ComponentType } from "react"
import { useBlocker } from "react-router-dom"
import { useForm, type FieldValues } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { ZodObject } from "zod"
import type { LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useAppSettings, useSaveTab } from "../queries"
import type { Values } from "../service"
import type { FieldsProps } from "./fields"

/** A form tab: the server groups it shows (its values are those groups as sent), their rules and their fields. */
export type TabFormProps = {
  id: string; icon: LucideIcon; groups: string[]; Fields: ComponentType<FieldsProps>
  schema?: ZodObject
  /** Values for a group the server does not send (the mail server). */
  defaults?: Values
  readOnly: boolean
}

/** The logic both settings forms share: the saved groups, the form over them, save, and the leave-with-changes guard. */
export function useTabForm({ groups, schema, defaults, Fields }: Pick<TabFormProps, "groups" | "schema" | "defaults" | "Fields">) {
  const { t } = useTranslation()
  const settings = useAppSettings()
  const save = useSaveTab()
  const saved = useMemo<Values>(
    () => Object.fromEntries(groups.map((g) => [g, (settings as Record<string, Values[string] | undefined>)[g] ?? defaults?.[g] ?? {}])),
    [groups, defaults, settings],
  )
  const form = useForm<FieldValues>({ resolver: schema ? (zodResolver(schema) as never) : undefined, defaultValues: saved })
  useEffect(() => { form.reset(saved) }, [saved, form])
  const blocker = useBlocker(({ currentLocation, nextLocation }) => form.formState.isDirty && currentLocation.pathname !== nextLocation.pathname)
  const submit = form.handleSubmit((data) => save.mutate({ data, saved }))
  const leave = (
    <ConfirmDialog open={blocker.state === "blocked"} onOpenChange={(o) => !o && blocker.reset?.()}
      title={t("settings.leaveTitle")} description={t("settings.leaveBody")} confirmLabel={t("settings.leave")}
      onConfirm={() => blocker.proceed?.()} />
  )
  const fields = (readOnly: boolean) => <fieldset disabled={readOnly} className="contents"><Fields form={form} /></fieldset>
  return { form, saved, save, submit, leave, fields }
}
