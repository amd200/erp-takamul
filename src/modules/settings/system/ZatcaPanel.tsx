import { Loader2, Send } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { SectionCard } from "@/components/SectionCard"
import { useResendUnsent } from "../queries"

/** Phase 2 maintenance: push every invoice that hasn't reached ZATCA yet. */
export function ZatcaPanel({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation()
  const resend = useResendUnsent()

  return (
    <SectionCard title={t("settings.g.zatcaResend")} description={t("settings.gh.zatcaResend")}>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border px-4 py-4">
        <Button size="lg" disabled={readOnly || resend.isPending} onClick={() => resend.mutate()}>
          {resend.isPending ? <Loader2 className="animate-spin" /> : <Send />}
          {resend.isPending ? t("settings.resending") : t("settings.resendNow")}
        </Button>
      </div>
      {resend.data && (
        <p className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-success" role="status">
          {t("settings.resendResult", { total: resend.data.totalCount ?? 0, sent: resend.data.successCount ?? 0, failed: resend.data.failedCount ?? 0 })}
        </p>
      )}
    </SectionCard>
  )
}
