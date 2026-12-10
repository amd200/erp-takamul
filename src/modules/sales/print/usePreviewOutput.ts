import { usePrintQuote } from "@/modules/quotes/print/usePrintQuote"
import { useInvoiceOutput } from "./useInvoiceOutput"
import { usePrintReturn } from "./usePrintReturn"

export type PreviewKind = "invoice" | "return" | "quote"
type Args = { id: number; paper: "a4" | "roll"; as: "preview" | "pdf" }

/** The preview dialog's document source: each kind keeps its own print template and options. */
export function usePreviewOutput(kind: PreviewKind) {
  const invoice = useInvoiceOutput()
  const ret = usePrintReturn()
  const quote = usePrintQuote()
  const run = ({ id, paper, as }: Args) =>
    kind === "return" ? ret.mutateAsync({ ret: { id }, paper, as })
      : kind === "quote" ? quote.mutateAsync({ id, as })
        : invoice.mutateAsync({ invoice: { id }, paper, as })
  return { run, isPending: invoice.isPending || ret.isPending || quote.isPending }
}
