import { useMutation } from "@tanstack/react-query"
import { FileDown, FlaskConical, Loader2, Printer } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { errorToast } from "@/shared/api/errors"
import { downloadPdf, printDocument, type Paper } from "@/shared/print"
import { rawMaterialsDoc } from "../print/rawMaterialsDoc"
import type { RawMaterial, ShiftReport } from "../types"

/** The button on the shift statement that opens the raw materials consumed during the shift. */
export function RawMaterialsButton({ report, items }: { report: ShiftReport; items: RawMaterial[] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const print = useMutation({
    mutationFn: ({ paper, as }: { paper: Extract<Paper, "roll80" | "a4">; as: "print" | "pdf" }) => {
      const doc = rawMaterialsDoc(report, paper)
      return as === "pdf" ? downloadPdf(doc, `raw-materials-${report.shiftId}-${paper}`) : printDocument(doc)
    },
    onError: (e, { as }) => errorToast(e, as === "pdf" ? "shifts.pdfFailed" : "shifts.printFailed"),
  })

  return (
    <>
      <Button type="button" variant="secondary" size="lg" className="mb-6 w-full" onClick={() => setOpen(true)}>
        <FlaskConical />{t("shiftStatement.rawMaterials")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{t("shiftStatement.rawMaterials")}</DialogTitle></DialogHeader>
          <DialogBody>
            <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-center text-xs font-medium text-muted-foreground">{t("shiftStatement.rawMaterialName")}</TableHead>
                    <TableHead className="text-center text-xs font-medium text-muted-foreground">{t("shiftStatement.consumedQuantity")}</TableHead>
                    <TableHead className="text-center text-xs font-medium text-muted-foreground">{t("shiftStatement.unit")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((x, i) => (
                    <TableRow key={i}>
                      <TableCell className="py-3 text-center font-semibold whitespace-normal">{x.rawMaterialName}</TableCell>
                      <TableCell className="py-3 text-center tabular-nums">{x.totalQuantityConsumed}</TableCell>
                      <TableCell className="py-3 text-center">{x.unitName}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </DialogBody>
          <div className="grid grid-cols-2 gap-2 border-t p-4">
            {([["roll80", "print", "printRoll", Printer], ["a4", "print", "printA4", Printer], ["roll80", "pdf", "pdfRoll", FileDown], ["a4", "pdf", "pdfA4", FileDown]] as const).map(([paper, as, label, Icon]) => (
              <Button key={label} type="button" variant="outline" disabled={print.isPending} onClick={() => print.mutate({ paper, as })}>
                {print.isPending && print.variables?.paper === paper && print.variables.as === as ? <Loader2 className="animate-spin" /> : <Icon />}{t(`shiftStatement.${label}`)}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
