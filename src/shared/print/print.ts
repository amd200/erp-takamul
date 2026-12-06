import { PAPERS, renderDocument, type PrintDoc } from "./document"
import { withFrame } from "./frame"

/**
 * Prints `doc` from a hidden frame, so nothing on the screen is disturbed.
 * With a `printer` name a receipt goes straight to that printer through QZ Tray, without a dialog;
 * when QZ Tray is not running (or fails), the normal print dialog opens instead.
 */
export async function printDocument(doc: PrintDoc, printer?: string | null) {
  const html = renderDocument(doc)
  if (printer && doc.paper === "roll80") {
    try {
      await (await import("../printers/qz")).printHtml(printer, html, parseFloat(PAPERS.roll80.width))
      return
    } catch {
      // QZ Tray is closed or refused the job: fall back to the dialog below.
    }
  }
  return withFrame(html, PAPERS[doc.paper].px, (_, win) => {
    win.focus()
    win.print()
  }, 2000)
}
