import { PAPERS, renderDocument, type PrintDoc } from "./document"
import { ROLL_DOTS, escPosRaster } from "./escpos"
import { withFrame } from "./frame"

/** Sends a roll receipt to `printer` through QZ Tray as raw ESC/POS (a picture of the page, a feed and a cut). Throws when QZ Tray or the printer refuses. */
export async function printRoll(doc: PrintDoc, printer: string) {
  const { px } = PAPERS.roll80
  const { domToCanvas } = await import("modern-screenshot")
  const bytes = await withFrame(renderDocument(doc), px, async (d) => {
    const canvas = await domToCanvas(d.documentElement, { scale: ROLL_DOTS / px, width: px, height: d.documentElement.scrollHeight, backgroundColor: "#ffffff" })
    return escPosRaster(canvas)
  })
  await (await import("../printers/qz")).printEscPos(printer, bytes)
}

/**
 * Prints `doc` from a hidden frame, so nothing on the screen is disturbed.
 * With a `printer` name a roll receipt goes straight to that printer through QZ Tray, without a dialog;
 * when QZ Tray is not running (or fails), the normal print dialog opens instead.
 */
export async function printDocument(doc: PrintDoc, printer?: string | null) {
  if (printer && doc.paper === "roll80") {
    try {
      await printRoll(doc, printer)
      return
    } catch {
      // QZ Tray is closed or refused the job: fall back to the dialog below.
    }
  }
  return withFrame(renderDocument(doc), PAPERS[doc.paper].px, (_, win) => {
    win.focus()
    win.print()
  }, 2000)
}
