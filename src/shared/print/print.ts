import { PAPERS, renderDocument, type PrintDoc } from "./document"
import { withFrame } from "./frame"

/** The page as a PNG (base64) at twice its size, and its height / width ratio. */
async function pictureOf(html: string, width: number) {
  const { domToCanvas } = await import("modern-screenshot")
  return withFrame(html, width, async (d) => {
    // The real end of the receipt: the bottom of its last element plus the body's bottom padding. scrollHeight can be taller (fixed heights, margins, the frame itself).
    const last = d.body.lastElementChild?.getBoundingClientRect().bottom ?? 0
    const real = Math.ceil(last + parseFloat(getComputedStyle(d.body).paddingBottom || "0"))
    const height = real > 0 ? Math.min(real, d.documentElement.scrollHeight) : d.documentElement.scrollHeight
    const canvas = await domToCanvas(d.documentElement, { scale: 2, width, height, backgroundColor: "#ffffff" })
    // TEMPORARY: compare the content height with the picture sent to QZ while the blank-paper issue is investigated.
    console.log("[qz-print]", { scrollHeight: d.documentElement.scrollHeight, realBottom: real, usedPx: height, canvasPx: [canvas.width, canvas.height] })
    return { png: canvas.toDataURL("image/png").split(",")[1], ratio: canvas.height / canvas.width }
  })
}

/**
 * Prints `doc` from a hidden frame, so nothing on the screen is disturbed.
 * With a `printer` name a receipt goes straight to that printer through QZ Tray, without a dialog, as a picture of the page;
 * when QZ Tray is not running (or fails), the normal print dialog opens instead.
 */
export async function printDocument(doc: PrintDoc, printer?: string | null) {
  const html = renderDocument(doc)
  const { px, width } = PAPERS[doc.paper]
  if (printer && doc.paper === "roll80") {
    try {
      const { png, ratio } = await pictureOf(html, px)
      const widthMm = parseFloat(width)
      await (await import("../printers/qz")).printImage(printer, png, widthMm, Math.ceil(widthMm * ratio * 10) / 10)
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
