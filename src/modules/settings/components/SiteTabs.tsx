import { useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { FormInput, FormSelect } from "@/components/form/FormFields"
import { LANGUAGES } from "@/shared/i18n"
import { useAppSettings } from "../queries"
import { PRINTERS } from "../service"
import { Choice, Flag, useLabel, type FieldsProps } from "./fields"

/** The fields of each site-settings tab. Names are the server's. */
const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-1 gap-8 md:grid-cols-2">{children}</div>

export function TobaccoFields({ form: { control } }: FieldsProps) {
  const label = useLabel()
  // No tobacco fee when the branch is tax exempt.
  if (useAppSettings().taxSetting?.taxSetting === "Exempt") return null
  return <Grid><FormInput control={control} name="tobaccoFees.tobaccoFees" type="number" required label={label("tobaccoFees")} /></Grid>
}

export function LanguagesFields({ form: { control } }: FieldsProps) {
  const { t } = useTranslation()
  const values: Record<string, boolean> = useWatch({ control, name: "languagesTab" }) ?? {}
  const on = LANGUAGES.filter((l) => values[l.setting])
  return (
    <Grid>
      {LANGUAGES.map(({ setting }) => {
        // The last language still on cannot be switched off.
        const last = on.length === 1 && on[0].setting === setting
        return <Flag key={setting} control={control} name={`languagesTab.${setting}`} disabled={last} hint={last ? t("validation.oneLanguage") : undefined} />
      })}
    </Grid>
  )
}

export function PrintRoutingFields({ form: { control } }: FieldsProps) {
  const { t } = useTranslation()
  const label = useLabel()
  const options = PRINTERS.map((p) => ({ value: p, label: p }))
  return (
    <Grid>
      <FormSelect control={control} name="print.defultPrinter" label={label("defultPrinter")} allowEmpty={t("common.none")} options={options} />
      <FormSelect control={control} name="print.defultPreparedPrinter" label={label("defultPreparedPrinter")} allowEmpty={t("common.none")} options={options} />
    </Grid>
  )
}

export function TaxSystemFields({ form: { control } }: FieldsProps) {
  return <Grid><Choice control={control} name="taxSetting.taxSetting" values={["Exempt", "FirstStage", "SecondStage"]} /></Grid>
}

export function WhatsappFields({ form: { control } }: FieldsProps) {
  const label = useLabel()
  return (
    <Grid>
      {["whatsAppBusinessAccountId", "whatsAppPhoneNumberId", "whatsAppAppId", "whatsAppAccessToken", "whatsAppAppSecret", "whatsAppTemplateName"].map((k) => (
        <FormInput key={k} control={control} name={`whatsApp.${k}`} dir="ltr" label={label(k)} type={k.endsWith("Token") || k.endsWith("Secret") ? "password" : "text"} />
      ))}
    </Grid>
  )
}

export function EmailFields({ form: { control } }: FieldsProps) {
  const { t } = useTranslation()
  const label = useLabel()
  return (
    <Grid>
      <FormInput control={control} name="local.smtpHost" dir="ltr" label={label("smtpHost")} />
      <FormInput control={control} name="local.smtpPort" type="number" required label={label("smtpPort")} />
      <FormSelect control={control} name="local.smtpEncryption" label={label("smtpEncryption")} options={["None", "SSL", "TLS"].map((o) => ({ value: o, label: t(`settings.o.smtpEncryption.${o}`) }))} />
      <FormInput control={control} name="local.smtpUser" dir="ltr" label={label("smtpUser")} />
      <FormInput control={control} name="local.smtpPassword" type="password" dir="ltr" label={label("smtpPassword")} />
    </Grid>
  )
}
