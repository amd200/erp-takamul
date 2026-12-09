export type SyncRunPosition = {
  stage: string
  direction: string | null
  sequence: number | null
  messageId: string | null
  transactionId: string | null
}

export type SyncRun = {
  runId: string
  startedUtc: string
  completedUtc: string | null
  status: string
  position: SyncRunPosition
  errorCode: string | null
  errorMessage: string | null
  retryable: boolean
}

export type SyncStatus = {
  lastSequence: number
  acknowledgedSequence: number
  pendingMessages: number
  receivedSequence: number
  oldestPendingUtc: string | null
  lastSuccessUtc: string | null
  lastRun: SyncRun | null
  isRunning: boolean
}

/** What POST /local-sync/run answers on the central server: the request is queued for the local device. */
export type SyncQueued = { queued: boolean; message: string }
