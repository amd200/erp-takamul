/** Provided by the desktop app's preload script (desktop/preload.cjs); absent in the browser. */
interface DesktopUpdateState {
  status: "downloading" | "downloaded" | "error"
  version: string
  /** Downloaded so far, 0-100. */
  percent: number
}

interface Window {
  desktop?: {
    serverUrl: string
    /** Local database backups in <Takamul>/Backups, beside the app's install folder (desktop/preload.cjs). */
    backup: {
      /** A new, unused TakamulLocal-YYYYMMDD-HHmmss.bak path in that folder (created if missing), or null without a Takamul folder. */
      newPath: () => Promise<string | null>
      /** After a successful backup: deletes the oldest backups beyond the number kept. */
      done: () => Promise<void>
      /** Runs `fn` when the user closes the window (backup on close is on); `ask` is false when closing to install an update. */
      onBeforeClose: (fn: (ask: boolean) => void) => () => void
      ackClose: () => void
      closeNow: () => void
      /** Stays open: the next close asks again. */
      cancelClose: () => void
    }
    /** The tray icon's menu texts, in the web app's language. */
    setTrayTexts: (texts: { open: string; quit: string }) => void
    /** Auto-update of the packaged app (desktop/preload.cjs). */
    update: {
      /** Runs `fn` on every change of the update state; returns the unsubscribe function. */
      onStatus: (fn: (state: DesktopUpdateState | null) => void) => () => void
      /** The state reached before the listener was added. */
      status: () => Promise<DesktopUpdateState | null>
      /** After a failed download: tries again. */
      retry: () => void
      /** Closes the window (backup on close still runs), installs the update and starts the app again; `texts` are shown in the small progress window while it installs. */
      restart: (texts: { title: string; message: string; rtl: boolean }) => void
    }
  }
}
