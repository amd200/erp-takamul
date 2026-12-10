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
  /** Auto-update: a new version is downloaded and waiting for a restart (packaged app only). */
  update: {
    /** Runs `fn(version)` when an update has been downloaded; returns the unsubscribe function. */
    onReady: (fn) => { const h = (_e, version) => fn(version); ipcRenderer.on("update-ready", h); return () => ipcRenderer.removeListener("update-ready", h) },
    /** The version already downloaded before the web app started listening, or null. */
    pending: () => ipcRenderer.invoke("update-pending"),
    /** Closes the window (the backup on close still runs), then installs the update and starts the app again. */
    restart: () => ipcRenderer.send("update-restart"),
  },
})
