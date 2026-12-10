/** Provided by the desktop app's preload script (desktop/preload.cjs); absent in the browser. */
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
    /** Auto-update of the packaged app (desktop/preload.cjs). */
    update: {
      /** Runs `fn(version)` when an update has been downloaded; returns the unsubscribe function. */
      onReady: (fn: (version: string) => void) => () => void
      /** The version downloaded before the listener was added, or null. */
      pending: () => Promise<string | null>
      /** Closes the window (backup on close still runs), installs the update and starts the app again. */
      restart: () => void
    }
  }
}
