import { useMemo, useState } from "react"
import { Check, Search, User, UserCheck, UserPlus, UserRound, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { EmptyState } from "@/components/EmptyState"
import { cn } from "@/lib/utils"
import { CustomerDialog } from "@/modules/customers/components/CustomerDialog"
import { useCustomers } from "@/modules/customers/queries"
import { useAppSettings } from "@/modules/settings"
import { useDebounced } from "@/shared/hooks/useDebounced"
import { usePosStore } from "../../store"

const MAX_ROWS = 50

/** The branch's default customer: the one set in the settings, else the first customer. */
export function useDefaultCustomer() {
  const id = useAppSettings().customersTab?.defultCustomar
  const { data: customers } = useCustomers()
  return (id ? customers?.find((x) => x.id === id) : undefined) ?? customers?.[0]
}

/** The customer of the sale on the cart: a card with the name and phone, change / default / clear / add actions and a searchable picker. */
export function CustomerCard({ disabled }: { disabled?: boolean }) {
  const { t } = useTranslation()
  const { data: customers = [] } = useCustomers()
  const customerId = usePosStore((s) => s.customerId)
  const name = usePosStore((s) => s.customerName)
  const orderRequest = usePosStore((s) => s.orderRequest)
  const setCustomer = usePosStore((s) => s.setCustomer)
  const defaultCustomer = useDefaultCustomer()
  const [picking, setPicking] = useState(false)
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState("")
  const query = useDebounced(search.trim().toLowerCase())
  const current = customers.find((c) => c.id === customerId)

  const matches = useMemo(
    () => customers.filter((c) => !query || `${c.customerName} ${c.phone ?? ""}`.toLowerCase().includes(query)),
    [customers, query],
  )

  const close = () => { setPicking(false); setSearch("") }
  const pick = (id: number | null, label: string) => { setCustomer(id, label); close() }

  return (
    <div className="flex items-center gap-1 border-b border-border px-3 py-2">
      <button type="button" disabled={disabled} onClick={() => setPicking(true)} title={t("pos.changeCustomer")}
        className={cn("flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-card px-2 text-start ring-1 ring-foreground/10 transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-60", !customerId && "bg-muted/50")}>
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground [&_svg]:size-3.5">
          {customerId ? <span className="text-[10px] font-bold">{name.slice(0, 2).toUpperCase()}</span> : <UserRound />}
        </span>
        <span className={cn("truncate text-xs font-semibold", !customerId && "text-muted-foreground")}>{customerId ? name : t("pos.pickCustomer")}</span>
        {current?.phone && <span className="ms-auto shrink-0 text-[11px] text-muted-foreground tabular-nums" dir="ltr">{current.phone}</span>}
      </button>
      {customerId != null && customerId !== defaultCustomer?.id && defaultCustomer && !orderRequest && (
        <Button type="button" variant="ghost" size="icon-sm" className="rounded-full" aria-label={t("pos.defaultCustomer")} title={t("pos.defaultCustomer")} disabled={disabled} onClick={() => setCustomer(defaultCustomer.id, defaultCustomer.customerName)}><UserCheck /></Button>
      )}
      {customerId != null && !orderRequest && (
        <Button type="button" variant="ghost" size="icon-sm" className="rounded-full" aria-label={t("pos.clearCustomer")} title={t("pos.clearCustomer")} disabled={disabled} onClick={() => setCustomer(null, "")}><X /></Button>
      )}
      
      <Button type="button" variant="secondary" size="icon-sm" className="rounded-full" aria-label={t("pos.addCustomer")} title={t("pos.addCustomer")} disabled={disabled} onClick={() => setAdding(true)}><UserPlus /></Button>

      <Dialog open={picking} onOpenChange={(o) => (o ? setPicking(true) : close())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("pos.pickCustomer")}</DialogTitle></DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("pos.customerSearch")} className="h-10 rounded-lg ps-9" />
          </div>
          {defaultCustomer && !query && (
            <Button type="button" variant="secondary" className="justify-start gap-2" onClick={() => pick(defaultCustomer.id, defaultCustomer.customerName)}>
              <UserCheck />{t("pos.defaultCustomer")}: <span className="truncate font-semibold">{defaultCustomer.customerName}</span>
            </Button>
          )}
          <DialogBody className="max-h-[45vh]">
            {matches.length === 0 ? (
              <EmptyState icon={<User />} title={t("pos.noCustomer")} hint={t("pos.noCustomerHint")}
                action={<Button type="button" onClick={() => { close(); setAdding(true) }}><UserPlus />{t("pos.addCustomer")}</Button>} />
            ) : (
              <ul className="flex flex-col">
                {matches.slice(0, MAX_ROWS).map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => pick(c.id, c.customerName)}
                      className="flex w-full items-center gap-3 rounded-lg border-b px-2 py-3 text-start transition-colors last:border-b-0 hover:bg-muted">
                      <span className="flex-1 truncate font-semibold">{c.customerName}</span>
                      <span className="text-xs text-muted-foreground tabular-nums" dir="ltr">{c.phone}</span>
                      {c.id === customerId && <Check className="size-4 text-primary" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>

      <CustomerDialog open={adding} onOpenChange={setAdding} onCreated={(id, label) => setCustomer(id, label)} />
    </div>
  )
}
