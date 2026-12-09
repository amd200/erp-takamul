import { http } from "@/shared/http/request"
import type { SyncQueued, SyncRun, SyncStatus } from "./types"

export const syncApi = {
  status: () => http<SyncStatus>("/local-sync/status"),
  runs: (take = 20) => http<SyncRun[]>("/local-sync/runs", { params: { take } }),
  // On a local installation this runs the sync and answers the new status; on the central server it queues a run for the local device.
  run: () => http<SyncStatus | SyncQueued>("/local-sync/run", { method: "POST" }),
}
