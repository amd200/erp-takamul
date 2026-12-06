import * as qz from "qz-tray"
import { sha256 } from "js-sha256"
import { API_BASE_URL } from "@/shared/http/config"
import { useAuthStore } from "@/shared/auth/authStore"

/**
 * QZ Tray talks to the printers of this computer. The page proves who it is with the public certificate in
 * /qz-production and a signature the server makes for every request (POST /qz/sign), so the user is not asked each time.
 */
qz.api.setSha256Type((data: string) => sha256(data))
qz.api.setPromiseType((resolver: ConstructorParameters<typeof Promise<unknown>>[0]) => new Promise(resolver))

qz.security.setCertificatePromise((resolve: (v: string) => void, reject: (e: unknown) => void) => {
  fetch("/qz-production/certificate.pem", { cache: "no-store" })
    .then((res) => (res.ok ? res.text() : Promise.reject(res.statusText)))
    .then(resolve)
    .catch(reject)
})

qz.security.setSignatureAlgorithm("SHA512")
qz.security.setSignaturePromise((toSign: string) => (resolve: (v: string) => void, reject: (e: unknown) => void) => {
  const token = useAuthStore.getState().session?.accessToken
  fetch(`${API_BASE_URL.replace(/\/+$/, "")}/qz/sign`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ data: toSign }),
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
    .then((body: { signature?: string }) => (body?.signature ? resolve(body.signature) : reject("No signature in response")))
    .catch(reject)
})

async function connect() {
  if (!qz.websocket.isActive()) await qz.websocket.connect()
}

// ESC/POS pulse on pin 2: 25 ms on, 250 ms off. Most receipt printers wire the drawer to it.
const DRAWER_PULSE = "\x1B\x70\x00\x19\xFA"

/** Opens the cash drawer without printing anything: through the branch's default printer, or the computer's default one. */
export async function openCashDrawer(printerName?: string | null) {
  await connect()
  const name = printerName || (await qz.printers.getDefault())
  if (!name) throw new Error("No printer configured")
  const printer = await qz.printers.find(name)
  await qz.print(qz.configs.create(printer), [{ type: "raw", format: "command", data: DRAWER_PULSE }])
}

/** The names of the printers installed on this computer. */
export async function listPrinters(): Promise<string[]> {
  await connect()
  const found = await qz.printers.find()
  return Array.isArray(found) ? found : found ? [found] : []
}

/** Prints a finished HTML page straight to `printerName`, with no dialog. The page is `widthMm` wide and `heightMm` tall. */
export async function printHtml(printerName: string, html: string, widthMm: number, heightMm: number) {
  await connect()
  const printer = await qz.printers.find(printerName)
  const config = qz.configs.create(printer, { units: "mm", size: { width: widthMm, height: heightMm }, margins: 0, scaleContent: true, rasterize: true })
  await qz.print(config, [{ type: "pixel", format: "html", flavor: "plain", data: html, options: { pageWidth: widthMm, pageHeight: heightMm } }])
}

/** Sends ESC/POS bytes (already built, e.g. a raster picture with feed and cut) to `printerName` as one raw job. */
export async function printEscPos(printerName: string, bytes: Uint8Array) {
  await connect()
  const printer = await qz.printers.find(printerName)
  let binary = ""
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  await qz.print(qz.configs.create(printer), [{ type: "raw", format: "command", flavor: "base64", data: btoa(binary) }])
}

/** A short test page for `printerName`, to check that QZ Tray and the printer work together. Failures are thrown. */
export async function printTestPage(printerName: string, title: string) {
  const html = `<!doctype html><html><body style="margin:0;padding:4mm;font:14px Arial,sans-serif;text-align:center"><h2 style="margin:0 0 6px">${title}</h2><div dir="ltr">${printerName}</div><div dir="ltr">${new Date().toLocaleString()}</div></body></html>`
  await printHtml(printerName, html, 80, 40)
}
