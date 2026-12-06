import { PAPERS, renderDocument, type PrintDoc } from "./document"
import { withFrame } from "./frame"

const PX_PER_MM = 96 / 25.4

/**
 * Prints `doc` from a hidden frame, so nothing on the screen is disturbed.
 * With a `printer` name the page goes straight to that printer through QZ Tray, without a dialog;
 * when QZ Tray is not running (or fails), the normal print dialog opens instead.
 */
export async function printDocument(doc: PrintDoc, printer?: string | null) {
  const html = renderDocument(doc)
  const { px, width } = PAPERS[doc.paper]
  if (printer && doc.paper === "roll80") {
    try {
      const heightPx = await withFrame(html, px, (d) => d.documentElement.scrollHeight)
      const heightMm = Math.ceil(heightPx / PX_PER_MM)
      // TEMPORARY: compare the content height with what is sent to QZ while the blank-paper issue is investigated.
      console.log("[qz-print]", { contentPx: heightPx, sentMm: heightMm, widthMm: parseFloat(width) })
      await (await import("../printers/qz")).printHtml(printer, html, parseFloat(width), heightMm)
      return
    } catch {
      // QZ Tray is closed or refused the job: fall back to the dialog below.
    }
  }
  return withFrame(html, px, (_, win) => {
    win.focus()
    win.print()
  }, 2000)
}
