// Local web server inside the desktop app: only serves the bundled web build (the app is opened from http://127.0.0.1:<appPort>).
// The web app calls the backend directly at the configured server address (see main.cjs and src/shared/http/config.ts).
const http = require("node:http")
const fs = require("node:fs")
const path = require("node:path")

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".pem": "application/x-pem-file", ".txt": "text/plain; charset=utf-8", ".map": "application/json",
}

// Same policy as the web build (vercel.json), plus the configured backend, which may be plain http.
// Scripts: only the bundle's own files. Loose on purpose: inline styles, and any https server for requests and images.
function securityHeaders(serverUrl) {
  const server = new URL(serverUrl).origin
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https: http:",
    "media-src 'self' data: blob: https: http:",
    // The backend and its SignalR socket; QZ Tray (printing) listens on localhost.
    `connect-src 'self' data: blob: https: wss: ${server} ${server.replace(/^http/, "ws")} http://localhost:* ws://localhost:* ws://localhost.qz.io:*`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ")
  return { "Content-Security-Policy": csp, "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" }
}

function createServer({ webRoot, serverUrl }) {
  const security = securityHeaders(serverUrl)
  return http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname)
    // The app calls the backend directly; an /api or /hubs path here means a stale web build, so fail loudly instead of answering with index.html.
    if (/^\/(api|hubs)(\/|$)/i.test(pathname)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("The app is not set to call the backend directly. Rebuild it: npm run desktop:build") }
    let file = path.join(webRoot, pathname)
    if (file !== webRoot && !file.startsWith(webRoot + path.sep)) { res.writeHead(403); return res.end() }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      // Real files (assets, images) must exist; any other path is a client-side route.
      if (path.extname(pathname)) { res.writeHead(404); return res.end() }
      file = path.join(webRoot, "index.html")
    }
    res.writeHead(200, { ...security, "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" })
    fs.createReadStream(file).pipe(res)
  })
}

module.exports = { createServer }
