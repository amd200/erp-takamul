const { app, BrowserWindow, Tray, Menu, nativeImage, shell, dialog, ipcMain, powerSaveBlocker } = require("electron")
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

/** Opens a folder in the system file explorer (`create`: makes it first when missing, as the backup feature does). */
function openFolder(folder, create = false) {
  if (!folder) return
  try { if (create) fs.mkdirSync(folder, { recursive: true }) } catch { /* openPath reports the failure */ }
  shell.openPath(folder).then((error) => { if (error) dialog.showErrorBox("Takamul ERP", error) })
}
let folderTexts = { data: "Open data folder", backups: "Open backups folder" }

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

// One copy only: a second launch just brings the running one (possibly hidden in the tray) back.
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) app.quit()
// The installed app does not start with remote debugging: any local program could then drive the signed-in app.
if (app.isPackaged && ["remote-debugging-port", "remote-debugging-pipe"].some((s) => app.commandLine.hasSwitch(s))) app.exit(0)

// Tray: closing the window hides it and the app keeps running (sync, printing, update download); only the tray menu's "quit" (or the
// system, or an update install) really ends it. `quitting` is true from the moment the app is really going away: the window then closes
// the normal way (backup on close first). The menu texts come from the web app in its language (see TrayTexts.tsx).
let tray = null
let showMainWindow = (route) => { if (route) pendingRoute = route } // replaced once the main window exists
let quitting = false
let trayTexts = { open: "Open Takamul ERP", autoStart: "Start with Windows", keepAwake: "Keep the screen on", lowPerf: "Low performance mode", lowPerfAsk: "The change takes effect after the app restarts. Restart now?", restartNow: "Restart now", restartLater: "Later", quit: "Quit" }
// Texts of the manual update check (tray menu item and its result message); the web app sends them in its language (TrayTexts.tsx).
let updateTexts = { version: "Version", check: "Check for updates now", none: "No update available. You are using the latest version.", available: "A new version ({{version}}) is available and is being downloaded.", failed: "Could not check for updates. Check your internet connection and try again." }
// Start with Windows: the login item runs the app with --hidden, so it starts in the tray instead of opening the window.
const HIDDEN_ARG = "--hidden"
const startHidden = process.argv.includes(HIDDEN_ARG)
const canAutoStart = () => app.isPackaged && process.platform === "win32" // an unpackaged run would register electron.exe itself
const autoStartOn = () => canAutoStart() && app.getLoginItemSettings({ args: [HIDDEN_ARG] }).openAtLogin
const setAutoStart = (on) => app.setLoginItemSettings({ openAtLogin: on, args: [HIDDEN_ARG] })
// Keep the screen on: a tray checkbox; the choice is saved in the user config.json (keepAwake) and applied again at the next start.
let awakeId = null
const keepAwakeOn = () => awakeId !== null && powerSaveBlocker.isStarted(awakeId)
/** Saves one setting in the user config.json (the other settings stay as they are). */
const saveUserSetting = (key, value) => {
  const userFile = path.join(app.getPath("userData"), "config.json")
  try {
    let user = {}
    try { user = JSON.parse(fs.readFileSync(userFile, "utf8")) } catch { /* new file */ }
    fs.writeFileSync(userFile, JSON.stringify({ ...user, [key]: value }, null, 2))
  } catch { /* the choice just is not remembered */ }
}
const setKeepAwake = (on, save = true) => {
  if (on && !keepAwakeOn()) awakeId = powerSaveBlocker.start("prevent-display-sleep")
  if (!on && awakeId !== null) { powerSaveBlocker.stop(awakeId); awakeId = null }
  if (save) saveUserSetting("keepAwake", on)
}
// Low performance mode (weak computers): a menu checkbox saved in the user config.json (lowPerf). On: the GPU acceleration is off (it can only be
// changed before the app is ready, so the change needs a restart) and the web app gets the "low-perf" class (no animations, shadows or blur).
let lowPerfSaved = false
try { lowPerfSaved = JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), "config.json"), "utf8")).lowPerf === true } catch { /* off */ }
const lowPerfActive = lowPerfSaved // what this run started with
if (lowPerfActive) app.disableHardwareAcceleration()
let relaunchAfterQuit = false
// Jump List (right click on the taskbar icon, Windows): quick tasks that start the app with --route=<name>. A running copy gets them through
// "second-instance"; the window then goes to that screen (the web app asks for it, see DesktopRoute.tsx). Only these names are accepted.
// "pos" is the cashier screen the branch chose: the web app picks which one (setting "postype").
const JUMP_ROUTES = { home: "/", pos: "pos", invoices: "/sales/pos-invoices", shifts: "/shifts" }
let jumpTexts = { home: "Open the app", pos: "New invoice", invoices: "POS invoices", shifts: "Shifts" }
const routeOf = (argv) => {
  const arg = argv.find((a) => a.startsWith("--route="))
  const name = arg ? arg.slice("--route=".length) : ""
  return Object.hasOwn(JUMP_ROUTES, name) ? JUMP_ROUTES[name] : null
}
let pendingRoute = routeOf(process.argv) // the screen the app was started for; taken by the web app once it is running
/** Sets the Jump List tasks, in the web app's language (Windows keeps the list as it was set, so it is set again whenever the texts change). */
const applyJumpList = () => {
  if (!canAutoStart()) return // packaged Windows app only: an unpackaged run would start electron.exe itself
  try {
    app.setUserTasks(Object.keys(JUMP_ROUTES).map((name) => ({ program: process.execPath, arguments: `--route=${name}`, iconPath: process.execPath, iconIndex: 0, title: jumpTexts[name], description: jumpTexts[name] })))
  } catch { /* no Jump List: the tray still works */ }
}
app.on("before-quit", () => { quitting = true })
app.on("will-quit", () => { if (awakeId !== null) setKeepAwake(false, false); if (tray) tray.destroy(); if (relaunchAfterQuit) app.relaunch() })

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
let installTexts = null // { title, message, rtl } for the small window shown while the update installs (sent by the web app, in its language)
let checkForUpdate = () => {}
let checkUpdateNow = async () => "failed" // the tray's manual check: resolves "none" | "available" | "failed" (set by startUpdates)

/**
 * The small "Installing Updates / Please wait" window with a moving bar, shown while the silent installer runs. The installer has no
 * window of its own (quitAndInstall is silent), and this app is gone by then, so the window is a separate PowerShell form.
 * It is started through `cmd /c start`: PowerShell spawned "detached" from Electron ends without running the script. The call waits
 * for cmd only (`start` returns at once), so the app cannot quit before the form's process exists.
 * It closes when the installer has ended (it waits up to 60 seconds for it to start, and gives up after 5 minutes at most).
 */
function showInstallProgress() {
  if (process.platform !== "win32") return
  try {
    const script = path.join(app.getPath("temp"), "takamul-update-progress.ps1")
    // UTF-8 with a BOM: Windows PowerShell 5 reads the Arabic text only that way.
    fs.writeFileSync(script, "\ufeff" + INSTALL_PROGRESS_PS, "utf8")
    const { title, message, rtl } = installTexts || {}
    // The logo, copied out because PowerShell cannot read a file inside app.asar. Without it the window just has no picture.
    const icon = path.join(app.getPath("temp"), "takamul-update-progress.ico")
    try { fs.writeFileSync(icon, fs.readFileSync(path.join(__dirname, "icon.ico"))) } catch (e) { logUpdate(`progress logo: ${e.message}`) }
    const system32 = path.join(process.env.SystemRoot || "C:\\Windows", "System32")
    // The script is named without its folder (cwd), so no character of the temp path goes through cmd.
    const started = require("node:child_process").spawnSync(
      path.join(system32, "cmd.exe"),
      ["/d", "/c", "start", "", "/min", path.join(system32, "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", path.basename(script)],
      { cwd: path.dirname(script), stdio: "ignore", windowsHide: true, timeout: 10000, env: { ...process.env, TAKAMUL_TITLE: title || "Installing Updates", TAKAMUL_MESSAGE: message || "Please wait, this may take a minute.", TAKAMUL_RTL: rtl ? "1" : "0", TAKAMUL_ICON: icon } },
    )
    if (started.error || started.status !== 0) logUpdate(`progress window: ${started.error?.message || `cmd exit ${started.status}`}`)
  } catch (e) { logUpdate(`progress window: ${e.message}`) }
}

const INSTALL_PROGRESS_PS = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$rtl = $env:TAKAMUL_RTL -eq '1'
$form = New-Object System.Windows.Forms.Form
$form.Text = 'Takamul ERP'
$form.ClientSize = New-Object System.Drawing.Size(440, 150)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.ControlBox = $false
$form.TopMost = $true
$form.BackColor = [System.Drawing.Color]::White
if ($rtl) { $form.RightToLeft = 'Yes'; $form.RightToLeftLayout = $true }
$title = New-Object System.Windows.Forms.Label
$title.Text = $env:TAKAMUL_TITLE
$title.Font = New-Object System.Drawing.Font('Segoe UI', 14)
$title.ForeColor = [System.Drawing.Color]::FromArgb(30, 58, 95)
$title.SetBounds(88, 18, 328, 32)
$msg = New-Object System.Windows.Forms.Label
$msg.Text = $env:TAKAMUL_MESSAGE
$msg.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$msg.SetBounds(88, 54, 328, 40)
$bar = New-Object System.Windows.Forms.ProgressBar
$bar.Style = 'Marquee'
$bar.MarqueeAnimationSpeed = 30
$bar.SetBounds(24, 96, 392, 18)
$form.Controls.AddRange(@($title, $msg, $bar))
if ($env:TAKAMUL_ICON -and (Test-Path -LiteralPath $env:TAKAMUL_ICON)) {
  $form.Icon = New-Object System.Drawing.Icon($env:TAKAMUL_ICON)
  $logo = New-Object System.Windows.Forms.PictureBox
  # The sizes inside icon.ico are PNG pictures, which Icon.ToBitmap() draws as noise: take the 128px one as it is.
  $bytes = [System.IO.File]::ReadAllBytes($env:TAKAMUL_ICON)
  $entry = 0..([BitConverter]::ToUInt16($bytes, 4) - 1) | ForEach-Object { 6 + 16 * $_ } | Where-Object { $bytes[$_] -ge 96 } | Select-Object -First 1
  $stream = New-Object System.IO.MemoryStream($bytes, [BitConverter]::ToInt32($bytes, $entry + 12), [BitConverter]::ToInt32($bytes, $entry + 8))
  $logo.Image = [System.Drawing.Image]::FromStream($stream)
  $logo.SizeMode = 'Zoom'
  $logo.SetBounds(24, 24, 48, 48)
  $form.Controls.Add($logo)
}
$started = Get-Date
$seen = $false
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 500
$timer.Add_Tick({
  $running = @(Get-Process -Name 'Takamul-ERP-Setup*' -ErrorAction SilentlyContinue).Count -gt 0
  if ($running) { $seen = $true }
  $waited = ((Get-Date) - $started).TotalSeconds
  if (($seen -and -not $running) -or (-not $seen -and $waited -gt 60) -or $waited -gt 300) { $form.Close() }
})
$timer.Start()
[System.Windows.Forms.Application]::Run($form)
`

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
  checkUpdateNow = async () => {
    if (busy()) return "available" // already downloading or downloaded: nothing to check
    try {
      const r = await updater.checkForUpdates() // the same check as the automatic one; "update-available" starts the download and tells the web app
      r?.downloadPromise?.catch(() => {})
      return (r?.isUpdateAvailable ?? r?.updateInfo?.version !== app.getVersion()) ? "available" : "none"
    } catch (e) { logUpdate(`manual check: ${e?.message || e}`); return "failed" }
  }
  setTimeout(checkForUpdate, UPDATE_FIRST_CHECK_MS) // not while the app is starting
  setInterval(checkForUpdate, UPDATE_CHECK_MS)
}

// The build time is written by `npm run desktop:build` (desktop/build.json) and shown in the window title, to tell which build is running.
const builtAt = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "build.json"), "utf8")).built } catch { return "unknown build" } }

app.whenReady().then(() => {
  if (!gotLock) return
  const config = loadConfig()
  const server = createServer({ webRoot: WEB_ROOT, serverUrl: config.serverUrl })
  const origin = `http://127.0.0.1:${config.appPort}`
  keepOnOrigin(origin)

  // The web app asks for the backend address when it starts (preload.cjs), and calls it directly.
  ipcMain.on("server-url", (e) => { e.returnValue = config.serverUrl })
  ipcMain.on("low-perf", (e) => { e.returnValue = lowPerfActive })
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
      if (!quitting && !allowClose) { e.preventDefault(); win.hide(); return } // the close button hides to the tray
      if (allowClose || config.backupOnClose === false) return
      e.preventDefault()
      if (ackTimer) return // already asked
      win.webContents.send("before-close", !restartForUpdate)
      ackTimer = setTimeout(() => { allowClose = true; win.close() }, 4000)
    })
    ipcMain.on("close-ack", () => { clearTimeout(ackTimer); ackTimer = true })
    ipcMain.on("close-now", () => { allowClose = true; win.close() })
    ipcMain.on("close-cancel", () => { ackTimer = null; restartForUpdate = false; quitting = false })

    // Auto-update: see startUpdates. "Restart and update" closes the window the normal way, so the backup on close still runs first.
    ipcMain.handle("update-state", () => updateState)
    ipcMain.on("update-retry", () => checkForUpdate(true))
    ipcMain.on("update-restart", (_e, texts) => {
      if (updateState?.status !== "downloaded") return
      if (texts && typeof texts.title === "string" && typeof texts.message === "string") installTexts = { title: texts.title.slice(0, 80), message: texts.message.slice(0, 160), rtl: texts.rtl === true }
      restartForUpdate = true
      quitting = true
      win.close()
    })
    startUpdates(() => win)
    win.webContents.on("render-process-gone", () => { allowClose = true })
    win.on("session-end", () => { quitting = true; allowClose = true }) // Windows shutdown or log off: never hold it back
    // The main window is gone for good: close the customer and preparation windows too, so the app can end.
    win.on("closed", () => { for (const w of BrowserWindow.getAllWindows()) w.destroy() })

    let shownOnce = false
    const showWindow = () => {
      if (win.isDestroyed()) return
      if (!shownOnce) { shownOnce = true; win.maximize() }
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
    }
    // Tray "check for updates now": one check at a time, the result is shown in a message box.
    let checkingNow = false
    const manualUpdateCheck = async () => {
      if (checkingNow) return
      checkingNow = true
      try {
        const result = await checkUpdateNow()
        const version = updateState?.version || ""
        const message = result === "available" ? updateTexts.available.replace("{{version}}", version) : result === "none" ? updateTexts.none : updateTexts.failed
        const parent = win.isDestroyed() || !win.isVisible() ? undefined : win
        await dialog.showMessageBox(parent, { type: result === "failed" ? "warning" : "info", title: "Takamul ERP", message, buttons: ["OK"], noLink: true })
      } finally { checkingNow = false }
    }
    const updateMenuItems = () => [
      { label: `${updateTexts.version} ${app.getVersion()}`, enabled: false },
      { label: updateTexts.check, click: manualUpdateCheck },
    ]
    // The window's menu bar (hidden until Alt is pressed): the app's own menu first, then the standard Edit / View / Window menus.
    // Other items for the "Takamul ERP" menu go into appMenuItems().
    const keepAwakeItem = () => ({ label: trayTexts.keepAwake, type: "checkbox", checked: keepAwakeOn(), click: (item) => { setKeepAwake(item.checked); buildTrayMenu() } })
    // Changing it asks to restart (the GPU setting is read at the start); "later" keeps the choice for the next start.
    const lowPerfItem = () => ({ label: trayTexts.lowPerf, type: "checkbox", checked: lowPerfSaved, click: async (item) => {
      lowPerfSaved = item.checked
      saveUserSetting("lowPerf", lowPerfSaved)
      buildTrayMenu()
      if (lowPerfSaved === lowPerfActive) return
      showWindow()
      const { response } = await dialog.showMessageBox(win, { type: "question", title: "Takamul ERP", message: trayTexts.lowPerfAsk, buttons: [trayTexts.restartNow, trayTexts.restartLater], defaultId: 0, cancelId: 1, noLink: true })
      if (response === 0) { relaunchAfterQuit = true; requestQuit() }
    } })
    const autoStartItems = () => canAutoStart() ? [{ label: trayTexts.autoStart, type: "checkbox", checked: autoStartOn(), click: (item) => { setAutoStart(item.checked); buildTrayMenu() } }] : []
    const folderItems = () => [
      { label: folderTexts.data, click: () => openFolder(takamulRoot()) },
      { label: folderTexts.backups, click: () => openFolder(backupFolder(), true) },
    ]
    const appMenuItems = () => [...autoStartItems(), keepAwakeItem(), lowPerfItem(), { type: "separator" }, ...updateMenuItems(), { type: "separator" }, ...folderItems()]
    // No Help menu (Electron's default one has only links to its own site). It is also the application menu, so no window (child windows included) falls back to the default.
    const buildWindowMenu = () => {
      const menu = Menu.buildFromTemplate([
        { label: "Takamul ERP", submenu: appMenuItems() },
        { role: "editMenu" }, { role: "viewMenu" }, { role: "windowMenu" },
      ])
      Menu.setApplicationMenu(menu)
      win.setMenu(menu)
    }
    // The real quit: the window is shown first so the backup question (and its progress) is seen, then it closes the normal way.
    const requestQuit = () => { quitting = true; showWindow(); win.close() }
    const buildTrayMenu = () => { buildWindowMenu(); tray.setContextMenu(Menu.buildFromTemplate([
      { label: trayTexts.open, click: showWindow },
      ...autoStartItems(),
      keepAwakeItem(),
      lowPerfItem(),
      { type: "separator" },
      ...updateMenuItems(),
      { type: "separator" },
      ...folderItems(),
      { type: "separator" },
      { label: trayTexts.quit, click: requestQuit },
    ])) }
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "icon.ico")))
    tray.setToolTip("Takamul ERP")
    tray.on("click", showWindow)
    if (config.keepAwake === true) setKeepAwake(true, false)
    buildTrayMenu()
    ipcMain.on("tray-texts", (_e, texts) => {
      if (!texts || typeof texts.open !== "string" || typeof texts.quit !== "string") return
      trayTexts = { open: texts.open.slice(0, 60), autoStart: typeof texts.autoStart === "string" ? texts.autoStart.slice(0, 60) : trayTexts.autoStart, keepAwake: typeof texts.keepAwake === "string" ? texts.keepAwake.slice(0, 60) : trayTexts.keepAwake, ...Object.fromEntries(["lowPerf", "lowPerfAsk", "restartNow", "restartLater"].map((k) => [k, typeof texts[k] === "string" ? texts[k].slice(0, 200) : trayTexts[k]])), quit: texts.quit.slice(0, 60) }
      buildTrayMenu()
    })
    ipcMain.on("folder-texts", (_e, t) => {
      if (!t || typeof t.data !== "string" || typeof t.backups !== "string") return
      folderTexts = { data: t.data.slice(0, 60), backups: t.backups.slice(0, 60) }
      buildTrayMenu()
    })
    ipcMain.on("update-texts", (_e, t) => {
      if (!t || ![t.version, t.check, t.none, t.available, t.failed].every((x) => typeof x === "string")) return
      updateTexts = { version: t.version.slice(0, 40), check: t.check.slice(0, 60), none: t.none.slice(0, 200), available: t.available.slice(0, 200), failed: t.failed.slice(0, 200) }
      buildTrayMenu()
    })
    // Jump List: the web app takes the pending screen when it starts, and is told (no data, it asks) when a new one arrives while it runs.
    ipcMain.handle("route-take", () => { const r = pendingRoute; pendingRoute = null; return r })
    ipcMain.on("jump-texts", (_e, t) => {
      if (!t || !Object.keys(JUMP_ROUTES).every((k) => typeof t[k] === "string")) return
      jumpTexts = Object.fromEntries(Object.keys(JUMP_ROUTES).map((k) => [k, t[k].slice(0, 60)]))
      applyJumpList()
    })
    applyJumpList()
    showMainWindow = (route) => {
      showWindow()
      if (route) { pendingRoute = route; if (!win.isDestroyed() && !win.webContents.isLoading()) win.webContents.send("route-pending") }
    }
    win.once("ready-to-show", () => { if (!startHidden) showWindow() }) // started by Windows: stay in the tray
    win.loadURL(origin)
  })

  app.on("second-instance", (_e, argv) => showMainWindow(routeOf(argv)))
})

app.on("window-all-closed", () => {
  // Silent (/S): the installer has no window; showInstallProgress shows the small progress window, and the app starts again (--force-run).
  if (restartForUpdate && updater) { showInstallProgress(); updater.quitAndInstall(true, true) }
  else app.quit() // an update already downloaded installs now (autoInstallOnAppQuit), without starting the app again
})
