import { PAPERS, renderDocument, type PrintDoc } from "./document"
import { ROLL_DOTS, escPosRaster, getRawPrint } from "./escpos"
import { withFrame } from "./frame"

const PX_PER_MM = 96 / 25.4

/**
 * Prints `doc` from a hidden frame, so nothing on the screen is disturbed.
 * With a `printer` name a receipt goes straight to that printer through QZ Tray, without a dialog;
 * when QZ Tray is not running (or fails), the normal print dialog opens instead.
 */
export async function printDocument(doc: PrintDoc, printer?: string | null) {
  const html = renderDocument(doc)
  const { px, width } = PAPERS[doc.paper]
  if (printer && doc.paper === "roll80") {
    try {
      if (getRawPrint()) {
        const { domToCanvas } = await import("modern-screenshot")
        const bytes = await withFrame(html, px, async (d) => {
          const height = d.documentElement.scrollHeight
          const canvas = await domToCanvas(d.documentElement, { scale: ROLL_DOTS / px, width: px, height, backgroundColor: "#ffffff" })
          return escPosRaster(canvas)
        })
        await (await import("../printers/qz")).printEscPos(printer, bytes)
        return
      }
      const height = await withFrame(html, px, (d) => d.documentElement.scrollHeight)
      await (await import("../printers/qz")).printHtml(printer, html, parseFloat(width), Math.ceil(height / PX_PER_MM))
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
