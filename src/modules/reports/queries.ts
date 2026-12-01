import { useQuery } from "@tanstack/react-query"
import { reportKeys } from "./keys"
import { customerMovement } from "./service"
import type { CustomerMovementParams } from "./types"

export const useCustomerMovement = (p: CustomerMovementParams | null) => useQuery({
  queryKey: reportKeys.customerMovement(p),
  queryFn: () => customerMovement(p!),
  enabled: p != null,
  placeholderData: (prev) => prev,
})
