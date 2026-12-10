import { useMutation } from "@tanstack/react-query"
import { Download, Loader2, Printer } from "lucide-react"
import { useWatch } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { esc, printRoll } from "@/shared/print"
import { useTranslation } from "react-i18next"
import { FormInput, FormSelect } from "@/components/form/FormFields"
import { LANGUAGES } from "@/shared/i18n"
import { usePrinterOptions } from "@/shared/printers/usePrinters"
import { useAppSettings } from "../queries"
import { Choice, Flag, useLabel, type FieldsProps } from "../components/fields"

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

function PrinterRow({ printer, children }: { printer?: string | null; children: React.ReactNode }) {
  return (
    <div className="flex min-w-72 flex-1 items-end gap-2 max-sm:flex-col max-sm:items-stretch">
      <div className="min-w-0 flex-1">{children}</div>
      <TestPrintButton printer={printer} />
    </div>
  )
}

function TestPrintButton({ printer }: { printer?: string | null }) {
  const { t } = useTranslation()
  const test = useMutation({
    mutationFn: (name: string) =>
      printRoll({ title: t("pos.testPrintTitle"), paper: "roll80", body: `<h1>${esc(t("pos.testPrintTitle"))}</h1><div class="c" dir="ltr">${esc(name)}</div><div class="c muted" dir="ltr">${esc(new Date().toLocaleString())}</div>` }, name),
    onSuccess: () => toast.success(t("pos.testPrintDone")),
    onError: () => toast.error(t("pos.testPrintFailed")),
  })
  return (
    <Button type="button" variant="outline" className="h-10" disabled={!printer || test.isPending} onClick={() => printer && test.mutate(printer)}>
      {test.isPending ? <Loader2 className="animate-spin" /> : <Printer />}{t("pos.testPrint")}
    </Button>
  )
}

export function PrintRoutingFields({ form: { control } }: FieldsProps) {
  const { t } = useTranslation()
  const label = useLabel()
  const values = useWatch({ control, name: "print" }) as { defultPrinter?: string | null; defultPreparedPrinter?: string | null } | undefined
  const invoicePrinters = usePrinterOptions(values?.defultPrinter)
  const ticketPrinters = usePrinterOptions(values?.defultPreparedPrinter)
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <PrinterRow printer={values?.defultPrinter}>
        <FormSelect control={control} name="print.defultPrinter" label={label("defultPrinter")} allowEmpty={t("common.none")} options={invoicePrinters} />
      </PrinterRow>
      <PrinterRow printer={values?.defultPreparedPrinter}>
        <FormSelect control={control} name="print.defultPreparedPrinter" label={label("defultPreparedPrinter")} allowEmpty={t("common.none")} options={ticketPrinters} />
      </PrinterRow>
      {/* The public certificate QZ Tray is told to trust; the private key stays on the server (POST /qz/sign). */}
      <Button asChild variant="outline" className="h-10 max-sm:w-full">
        <a href={`${import.meta.env.BASE_URL}qz-production/certificate.pem`} download="qz-certificate.pem">
          <Download />{t("pos.downloadQzCert")}
        </a>
      </Button>
    </div>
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
      <FormInput control={control} name="email.smtpHost" dir="ltr" label={label("smtpHost")} />
      <FormInput control={control} name="email.smtpPort" type="number" required label={label("smtpPort")} />
      <FormSelect control={control} name="email.smtpEncryption" label={label("smtpEncryption")} options={["None", "SSL", "TLS"].map((o) => ({ value: o, label: t(`settings.o.smtpEncryption.${o}`) }))} />
      <FormInput control={control} name="email.smtpUser" dir="ltr" label={label("smtpUser")} />
      <FormInput control={control} name="email.smtpPassword" type="password" dir="ltr" label={label("smtpPassword")} />
    </Grid>
  )
}
