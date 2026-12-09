import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import i18n from "@/shared/i18n"
import { errorToast } from "@/shared/api/errors"
import { branchesApi } from "./service"
import type { Branch, BranchInput } from "./types"
import { branchKeys } from "./keys"
import { refKeys } from "@/shared/api/keys"
import { useAuthStore, useBranchChoice } from "@/shared/auth/authStore"
import { settingsKeys } from "@/modules/settings/keys"

export const useBranchList = () => useQuery({ queryKey: branchKeys.list, queryFn: branchesApi.list })
export const useBranch = (id: number | undefined) => useQuery({ queryKey: branchKeys.detail(id ?? 0), queryFn: () => branchesApi.get(id!), enabled: !!id })

export function useSaveBranch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data, current }: { id?: number; data: BranchInput; current?: Branch }) => (id && current ? branchesApi.update(id, data, current) : branchesApi.create(data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: branchKeys.all })
      qc.invalidateQueries({ queryKey: refKeys.all })
      toast.success(i18n.t("common.saved"))
    },
    onError: (e) => errorToast(e, "common.saveFailed"),
  })
}

export function useDeleteBranch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => branchesApi.remove(id),
    onSuccess: (_, id) => {
      // The header must not keep sending a deleted branch as X-Branch-Id: back to all branches, as BranchSwitcher changes it.
      if (useBranchChoice.getState().branchId === id) {
        useBranchChoice.getState().select(useAuthStore.getState().session?.userId ?? null, null)
        qc.resetQueries({ predicate: (q) => q.queryKey[0] !== settingsKeys.all[0] })
      }
      qc.invalidateQueries({ queryKey: branchKeys.all })
      qc.invalidateQueries({ queryKey: refKeys.all })
      toast.success(i18n.t("common.deleted"))
    },
    onError: (e) => errorToast(e, "common.deleteFailed"),
  })
}

/** Every branch, for pickers. */
export const useBranches = () => useQuery({ queryKey: branchKeys.refs, queryFn: branchesApi.list, staleTime: 5 * 60_000 })
