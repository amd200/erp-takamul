import type { ComponentType } from "react"
import type { LucideIcon } from "lucide-react"
import type { Permission } from "@/shared/permissions/permissions"

/** A settings page tab and the screen that fills it: a form, a plain list, the loyalty program or the ZATCA panel. */
export type Tab = { id: string; icon: LucideIcon; perm: Permission; Body: ComponentType<{ readOnly: boolean }> }
