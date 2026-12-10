import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import i18n from "@/shared/i18n"
import { errorToast } from "@/shared/api/errors"
import { useAuthStore, useBranchChoice } from "@/shared/auth/authStore"
import { loyaltyApi, settingsApi, type Values } from "./service"
import type { LoyaltyValues } from "./sales/schema"
import { loyaltyKeys, settingsKeys } from "./keys"
import { salesKeys } from "@/modules/sales/keys"

function useKey() {
  const branch = useBranchChoice((s) => s.branchId)
  return settingsKeys.app(branch)
}

/**
 * GET /Settings as the server sends it. Until the first answer the last one read (or `{}`) is used, so every reader
 * needs its own fallback; nothing is requested before the user is signed in, except on the customer's own ordering
 * screen (pos4), where the server hands them out without a sign-in.
 */
export const useAppSettingsQuery = () => {
  const signedIn = useAuthStore((s) => !!s.session)
  const publicScreen = location.pathname.replace(/\/+$/, "") === "/pos4"
  const key = useKey()
  return useQuery({ queryKey: key, queryFn: settingsApi.get, placeholderData: settingsApi.snapshot, staleTime: 60_000, enabled: signedIn || publicScreen })
}

export const useAppSettings = () => useAppSettingsQuery().data ?? settingsApi.snapshot()

/** The settings as the sign-in pages read them, before anyone is signed in. A failure leaves every language offered. */
export const useSignedOutSettings = () => useQuery({ queryKey: settingsKeys.signedOut, queryFn: settingsApi.get, retry: false }).data

/** Saves a form: each server group that changed, whole, one request at a time; then the settings are read again. */
export function useSaveTab() {
  const qc = useQueryClient()
  const key = useKey()
  return useMutation({
    mutationFn: async ({ data, saved }: { data: Values; saved: Values }) => {
      for (const group of Object.keys(data)) {
        const changed = Object.entries(data[group]).some(([field, v]) => v !== saved[group]?.[field])
        if (changed) await settingsApi.save(group, data[group])
      }
      return settingsApi.get()
    },
    onSuccess: (s) => {
      qc.setQueryData(key, s)
      toast.success(i18n.t("settings.saved"))
    },
    // A save can reach some groups before failing, so what the server holds now is read again.
    onError: (e) => { qc.invalidateQueries({ queryKey: key }); errorToast(e, "common.saveFailed") },
  })
}

/** GET /LoyaltyPoints. */
export const useLoyaltyPoints = () => {
  const branch = useBranchChoice((s) => s.branchId)
  return useQuery({ queryKey: loyaltyKeys.detail(branch), queryFn: loyaltyApi.get })
}

/** Saves the loyalty tab (see `loyaltyApi.save`); both reads are refreshed afterwards, whether it worked or not. */
export function useSaveLoyalty() {
  const qc = useQueryClient()
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: loyaltyKeys.all }), qc.invalidateQueries({ queryKey: settingsKeys.all })])
  return useMutation({
    mutationFn: ({ data, saved }: { data: LoyaltyValues; saved: LoyaltyValues }) => loyaltyApi.save(data, saved),
    onSuccess: async () => {
      await refresh()
      toast.success(i18n.t("settings.saved"))
    },
    onError: (e) => { refresh(); errorToast(e, "common.saveFailed") },
  })
}

export function useResendUnsent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: settingsApi.resendUnsent,
    onSuccess: () => qc.invalidateQueries({ queryKey: salesKeys.all }),
  })
}

/** Local database backup into the Backups folder when the desktop app is closed; the caller shows the result and the error. */
export const useLocalBackup = () => useMutation({ mutationFn: settingsApi.backupNow, networkMode: "always" })
