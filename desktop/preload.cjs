const { contextBridge, ipcRenderer } = require("electron")

// What the web app may ask of the desktop shell (nothing else of Electron is exposed).
contextBridge.exposeInMainWorld("desktop", {
  /** The backend address from config.json; the web app calls it directly (no local proxy). */
  serverUrl: ipcRenderer.sendSync("server-url"),
  /** Local database backups: the folder is <Takamul>/Backups, beside the app's install folder; the web app asks the local API to write the file. */
  backup: {
    /** A new, unused TakamulLocal-YYYYMMDD-HHmmss.bak path in that folder (created if missing), or null. */
    newPath: () => ipcRenderer.invoke("backup-path"),
    /** After a successful backup: deletes the oldest backups beyond the number kept. */
    done: () => ipcRenderer.invoke("backup-done"),
    /** Called when the user closes the window (backup on close is on); `ask` is false when no question is wanted. Returns the unsubscribe function. */
    onBeforeClose: (fn) => { const h = (_e, ask) => fn(ask); ipcRenderer.on("before-close", h); return () => ipcRenderer.removeListener("before-close", h) },
    /** Tells the window the close request was received, so it waits instead of closing after a few seconds. */
    ackClose: () => ipcRenderer.send("close-ack"),
    /** Closes the window now (after the backup, or without one). */
    closeNow: () => ipcRenderer.send("close-now"),
    /** The user chose to stay: the window stays open, and the next close asks again. */
    cancelClose: () => ipcRenderer.send("close-cancel"),
  },
  /** The tray icon's menu texts, in the web app's language: { open, quit }. */
  setTrayTexts: (texts) => ipcRenderer.send("tray-texts", texts),
  /** Auto-update (packaged app only): the state is null, or { status: "downloading" | "downloaded" | "error", version, percent }. */
  update: {
    /** Runs `fn(state)` on every change; returns the unsubscribe function. */
    onStatus: (fn) => { const h = (_e, state) => fn(state); ipcRenderer.on("update-status", h); return () => ipcRenderer.removeListener("update-status", h) },
    /** The state reached before the web app started listening. */
    status: () => ipcRenderer.invoke("update-state"),
    /** After a failed download: tries again. */
    retry: () => ipcRenderer.send("update-retry"),
    /** Closes the window (the backup on close still runs), then installs the update and starts the app again. `texts` is { title, message, rtl } for the small progress window shown while it installs. */
    restart: (texts) => ipcRenderer.send("update-restart", texts),
  },
})
