import { z } from "zod"

/** Validation helpers shared by the sales and system settings schemas. */
export const count = (min: number, max: number) =>
  z.number({ error: "validation.number" }).int("validation.wholeNumber").min(min, { message: "validation.minValue" }).max(max, { message: "validation.maxValue" })
/** A server group: only the fields with a rule are listed, the others pass through untouched. */
export const group = <T extends z.core.$ZodLooseShape>(shape: T) => z.looseObject(shape)
