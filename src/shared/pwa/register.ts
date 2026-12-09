/** Makes the web build installable. The desktop (Electron) build is left alone. */
export function registerPwa() {
  if (!import.meta.env.PROD || /Electron/i.test(navigator.userAgent)) return
  if (location.protocol !== "https:" && location.protocol !== "http:") return

  // /qr is its own installable app and adds its own manifest (LastInvoicePage); the first manifest link wins.
  if (!location.pathname.startsWith("/qr")) {
    const links = [["manifest", "/app.webmanifest"], ["apple-touch-icon", "/qr-icon-180.png"]]
    for (const [rel, href] of links) document.head.append(Object.assign(document.createElement("link"), { rel, href }))
  }

  // push-sw.js also receives the /qr page's pushes: one scope holds only one service worker.
  navigator.serviceWorker?.register("/push-sw.js").catch((error) => console.warn("Service worker not registered:", error))
}
