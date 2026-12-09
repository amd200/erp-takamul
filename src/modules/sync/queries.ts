import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import i18n from "@/shared/i18n"
import { errorToast } from "@/shared/api/errors"
import { syncApi } from "./service"
import { syncKeys } from "./keys"

const POLL_MS = 10_000

export const useSyncStatus = () => useQuery({ queryKey: syncKeys.status, queryFn: syncApi.status, refetchInterval: POLL_MS, retry: false })
export const useSyncRuns = () => useQuery({ queryKey: syncKeys.runs, queryFn: () => syncApi.runs(), refetchInterval: POLL_MS, retry: false })

export function useRunSync() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: syncApi.run,
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: syncKeys.all })
      toast.success("queued" in r ? r.message : i18n.t("sync.done"))
    },
    onError: (e) => errorToast(e, "sync.runFailed"),
  })
}
