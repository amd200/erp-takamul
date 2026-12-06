/** The roll printer's width in dots (80 mm paper, 203 dpi). */
export const ROLL_DOTS = 576

const BAND_ROWS = 256

/**
 * ESC/POS bytes for a picture: initialise, the picture as 1-bit raster bands (GS v 0), a feed and a partial cut.
 * Raw data ignores the driver's page size, so the receipt is exactly as wide as the printer's dots and as long as it is.
 */
export function escPosRaster(canvas: HTMLCanvasElement): Uint8Array {
  const { width, height } = canvas
  const rowBytes = Math.ceil(width / 8)
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, width, height).data
  const out: number[] = [0x1b, 0x40]
  for (let y0 = 0; y0 < height; y0 += BAND_ROWS) {
    const rows = Math.min(BAND_ROWS, height - y0)
    out.push(0x1d, 0x76, 0x30, 0x00, rowBytes & 255, rowBytes >> 8, rows & 255, rows >> 8)
    for (let y = y0; y < y0 + rows; y++) {
      for (let b = 0; b < rowBytes; b++) {
        let byte = 0
        for (let bit = 0; bit < 8; bit++) {
          const x = b * 8 + bit
          if (x >= width) continue
          const i = (y * width + x) * 4
          // Dark enough to print; the page is drawn on white, so transparency never counts.
          if (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114 < 160) byte |= 0x80 >> bit
        }
        out.push(byte)
      }
    }
  }
  // Feed 4 lines, then a partial cut.
  out.push(0x1b, 0x64, 0x04, 0x1d, 0x56, 0x42, 0x00)
  return Uint8Array.from(out)
}

/** Local choice between the two silent-print modes on this computer: "html" (default, through the driver) or "raw" (ESC/POS). */
const MODE_KEY = "qz-print-mode"
export const getRawPrint = () => { try { return localStorage.getItem(MODE_KEY) === "raw" } catch { return false } }
export const setRawPrint = (on: boolean) => { try { localStorage.setItem(MODE_KEY, on ? "raw" : "html") } catch { /* private mode */ } }
