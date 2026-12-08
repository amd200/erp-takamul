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
      /** Runs `fn` when the user closes the window (backup on close is on); returns the unsubscribe function. */
      onBeforeClose: (fn: () => void) => () => void
      ackClose: () => void
      closeNow: () => void
    }
  }
}
