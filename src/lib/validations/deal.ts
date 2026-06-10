import { z } from 'zod'

export const dealSearchSchema = z.object({
  keyword: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(50).optional(),
})

export type DealSearchInput = z.infer<typeof dealSearchSchema>
