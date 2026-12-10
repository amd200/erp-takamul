const { app, BrowserWindow, shell, dialog, ipcMain } = require("electron")
const fs = require("node:fs")
const path = require("node:path")
const { createServer } = require("./server.cjs")

const WEB_ROOT = path.join(__dirname, "web") // the bundled build (npm run desktop:build)

/** Settings: bundled defaults, overridden by an editable copy in the user's data folder. */
function loadConfig() {
  const defaults = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"))
  const userFile = path.join(app.getPath("userData"), "config.json")
  if (!fs.existsSync(userFile)) fs.writeFileSync(userFile, JSON.stringify(defaults, null, 2))
  let user = {}
  try { user = JSON.parse(fs.readFileSync(userFile, "utf8")) } catch { /* keep defaults */ }
  return { ...defaults, ...user, serverUrl: process.env.TAKAMUL_SERVER_URL || user.serverUrl || defaults.serverUrl }
}

// Local database backups: the local API writes the .bak file itself into the Backups folder of the Takamul folder.
const BACKUP_FILE = /^TakamulLocal-\d{8}-\d{6}\.bak$/i
const isDir = (p) => { try { return fs.statSync(p).isDirectory() } catch { return false } }

/**
 * The Takamul folder: the parent of the folder the app is installed in (installed in <Takamul>\app, so <Takamul>), where the
 * backups go (<Takamul>\Backups). TAKAMUL_ROOT overrides it; a development run (Electron from node_modules) uses the app data folder.
 */
function takamulRoot() {
  if (process.env.TAKAMUL_ROOT) return process.env.TAKAMUL_ROOT
  if (!app.isPackaged) return app.getPath("userData")
  return path.dirname(path.dirname(process.execPath))
}
const backupFolder = () => { const root = takamulRoot(); return root ? path.join(root, "Backups") : null }

const pad = (n) => String(n).padStart(2, "0")
const stampOf = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`

/** A new file path in Backups (the folder is created when missing); the local API refuses to overwrite, so the name is never one that exists. Null when there is no Takamul folder. */
function newBackupPath() {
  const folder = backupFolder()
  if (!folder) return null
  fs.mkdirSync(folder, { recursive: true })
  let time = Date.now()
  let file
  do { file = path.join(folder, `TakamulLocal-${stampOf(new Date(time))}.bak`); time += 1000 } while (fs.existsSync(file))
  return file
}

/** Keeps the newest `keep` backups made by this feature (names TakamulLocal-YYYYMMDD-HHmmss.bak); any other file in the folder is left alone. */
function pruneBackups(keep) {
  const folder = backupFolder()
  if (!folder || !isDir(folder) || !(keep >= 1)) return
  const names = fs.readdirSync(folder).filter((n) => BACKUP_FILE.test(n)).sort().reverse()
  for (const n of names.slice(keep)) { try { fs.unlinkSync(path.join(folder, n)) } catch { /* in use or no right: keep it */ } }
}

if (!app.requestSingleInstanceLock()) app.quit()

const originOf = (url) => { try { return new URL(url).origin } catch { return null } }

/** A link that leaves the app opens in the system browser, and only a secure web link: any other scheme could start a program. */
const openOutside = (url) => { if (/^https:/i.test(url)) shell.openExternal(url).catch(() => {}) }

/** Every window, child windows included, stays on the app's own address. */
function keepOnOrigin(origin) {
  app.on("web-contents-created", (_e, contents) => {
    const block = (event, url) => { if (originOf(url) !== origin) { event.preventDefault(); openOutside(url) } }
    contents.on("will-navigate", block)
    contents.on("will-redirect", (event, url, _inPlace, isMainFrame) => { if (isMainFrame) block(event, url) })
    contents.setWindowOpenHandler(({ url }) => {
      // The customer and preparation screens: a new window gets no preload by itself, and without it the app has no server address.
      if (originOf(url) === origin) return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: path.join(__dirname, "icon.ico"), webPreferences: { preload: path.join(__dirname, "preload.cjs") } } }
      openOutside(url)
      return { action: "deny" }
    })
  })
}

// Auto-update (electron-updater, GitHub Releases of the public takamul-erp-releases repo; see electron-builder.yml `publish`).
// Packaged app only. Downloads in the background, shows the progress on the taskbar icon and in the web app (UpdateNotice),
// and otherwise installs when the app quits. The app never waits for it. Failures are written to update.log in the user's data
// folder; only a failed download is shown to the user (with a retry), a failed check (offline, no release yet) is not.
// The channel is fixed when the installer is built (`npm run desktop:dist:beta` writes updateChannel into the packaged package.json).
const { updateChannel } = require("./package.json")
const UPDATE_FIRST_CHECK_MS = 5 * 1000
const UPDATE_CHECK_MS = 30 * 60 * 1000
const UPDATE_LOG_MAX = 256 * 1024
let updater = null
let updateState = null // null (nothing new) or { status: "downloading" | "downloaded" | "error", version, percent }
let restartForUpdate = false // the user chose "restart and update": install once the window has closed (after the backup)
let checkForUpdate = () => {}

/** Appends one line to update.log; the previous log is kept as update.log.old once it grows too big. */
function logUpdate(text) {
  try {
    const file = path.join(app.getPath("userData"), "update.log")
    if (fs.existsSync(file) && fs.statSync(file).size > UPDATE_LOG_MAX) fs.renameSync(file, `${file}.old`)
    fs.appendFileSync(file, `${new Date().toISOString()} ${app.getVersion()} ${text}\n`)
  } catch { /* logging never breaks the app */ }
}

function startUpdates(getWindow) {
  if (!app.isPackaged || process.env.TAKAMUL_NO_UPDATE) return // never in development (`npm run desktop`)
  try { updater = require("electron-updater").autoUpdater } catch (e) { logUpdate(`electron-updater not loaded: ${e.message}`); return }
  updater.autoDownload = true
  updater.autoInstallOnAppQuit = true
  if (updateChannel === "beta") {
    updater.channel = "beta" // reads beta.yml from a pre-release
    updater.allowPrerelease = true // also sees a newer normal release (latest.yml)
    updater.allowDowngrade = false // after `channel`, whose setter turns it on
  }

  /** Remembers the state, tells the web app, and draws the green bar on the taskbar icon while downloading. */
  const set = (state) => {
    updateState = state
    const win = getWindow()
    if (!win || win.isDestroyed()) return
    win.setProgressBar(state?.status === "downloading" ? Math.max(state.percent, 1) / 100 : -1)
    win.webContents.send("update-status", state)
  }
  updater.on("update-available", (info) => set({ status: "downloading", version: info.version, percent: 0 }))
  updater.on("update-not-available", () => set(null))
  updater.on("download-progress", (p) => {
    const percent = Math.floor(p.percent)
    if (updateState?.status === "downloading" && percent !== updateState.percent) set({ ...updateState, percent })
  })
  updater.on("update-downloaded", (info) => set({ status: "downloaded", version: info.version, percent: 100 }))
  updater.on("error", (e) => {
    logUpdate(e?.stack || String(e))
    if (updateState?.status === "downloading") set({ ...updateState, status: "error" })
  })

  const busy = () => updateState?.status === "downloading" || updateState?.status === "downloaded"
  const run = () => {
    // Both promises are caught: the failure itself arrives in the "error" event above.
    try { updater.checkForUpdates().then((r) => r?.downloadPromise?.catch(() => {})).catch(() => {}) } catch (e) { logUpdate(String(e)) }
  }
  checkForUpdate = (retry) => {
    if (retry) {
      if (updateState?.status !== "error") return
      set({ ...updateState, status: "downloading", percent: 0 })
      run()
    } else if (!busy()) run()
  }
  setTimeout(checkForUpdate, UPDATE_FIRST_CHECK_MS) // not while the app is starting
  setInterval(checkForUpdate, UPDATE_CHECK_MS)
}

// The build time is written by `npm run desktop:build` (desktop/build.json) and shown in the window title, to tell which build is running.
const builtAt = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "build.json"), "utf8")).built } catch { return "unknown build" } }

app.whenReady().then(() => {
  const config = loadConfig()
  const server = createServer({ webRoot: WEB_ROOT, serverUrl: config.serverUrl })
  const origin = `http://127.0.0.1:${config.appPort}`
  keepOnOrigin(origin)

  // The web app asks for the backend address when it starts (preload.cjs), and calls it directly.
  ipcMain.on("server-url", (e) => { e.returnValue = config.serverUrl })
  // A local backend usually has a self-signed certificate: accept it for localhost only, never for another host.
  const serverHost = new URL(config.serverUrl).hostname
  const isLocal = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(serverHost)
  app.on("certificate-error", (event, _wc, url, _error, _cert, callback) => {
    const ok = isLocal && new URL(url).hostname === serverHost
    if (ok) event.preventDefault()
    callback(ok)
  })

  server.on("error", (e) => {
    dialog.showErrorBox("Takamul ERP", `Cannot start the app on port ${config.appPort}: ${e.message}`)
    app.quit()
  })

  server.listen(config.appPort, "127.0.0.1", () => {
    const win = new BrowserWindow({ width: 1366, height: 820, show: false, autoHideMenuBar: true, backgroundColor: "#ffffff", icon: path.join(__dirname, "icon.ico"), webPreferences: { preload: path.join(__dirname, "preload.cjs") } })
    win.on("page-title-updated", (e) => { e.preventDefault(); win.setTitle(`Takamul ERP — ${builtAt()}`) })

    // Backups (see the functions above). The web app makes the request to the local API; Electron only owns the folder.
    ipcMain.handle("backup-path", () => newBackupPath())
    ipcMain.handle("backup-done", () => pruneBackups(config.backupKeep))

    // Backup on close: the web app asks the user whether to back up first (yes: back up then close, no: close, cancel: stay open).
    // Closing for "restart and update" does not ask: it backs up first, since the new version may change the database.
    // If the web app does not answer (still loading, or stuck), the window closes anyway: the user is never trapped.
    let allowClose = false
    let ackTimer = null
    win.on("close", (e) => {
      if (allowClose || config.backupOnClose === false) return
      e.preventDefault()
      if (ackTimer) return // already asked
      win.webContents.send("before-close", !restartForUpdate)
      ackTimer = setTimeout(() => { allowClose = true; win.close() }, 4000)
    })
    ipcMain.on("close-ack", () => { clearTimeout(ackTimer); ackTimer = true })
    ipcMain.on("close-now", () => { allowClose = true; win.close() })
    ipcMain.on("close-cancel", () => { ackTimer = null; restartForUpdate = false })

    // Auto-update: see startUpdates. "Restart and update" closes the window the normal way, so the backup on close still runs first.
    ipcMain.handle("update-state", () => updateState)
    ipcMain.on("update-retry", () => checkForUpdate(true))
    ipcMain.on("update-restart", () => { if (updateState?.status !== "downloaded") return; restartForUpdate = true; win.close() })
    startUpdates(() => win)
    win.webContents.on("render-process-gone", () => { allowClose = true })
    win.maximize()
    win.once("ready-to-show", () => win.show())
    win.loadURL(origin)
  })

  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) { if (win.isMinimized()) win.restore(); win.focus() }
  })
})

app.on("window-all-closed", () => {
  // Not silent: the installer shows its progress bar, closes by itself and starts the app again (installer.nsh).
  if (restartForUpdate && updater) updater.quitAndInstall(false, true)
  else app.quit() // an update already downloaded installs now (autoInstallOnAppQuit), without starting the app again
})
