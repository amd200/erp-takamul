export const reportKeys = {
  all: ["reports"] as const,
  /** One report's page: its id, then whatever the page depends on (filters, sort, page, size). */
  report: (id: string, ...deps: unknown[]) => ["reports", id, ...deps] as const,
  customerMovement: (p: unknown) => ["reports", "customer-movement", p] as const,
}
