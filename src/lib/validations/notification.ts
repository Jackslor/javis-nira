import { z } from 'zod'

export const markNotificationReadSchema = z.object({
  notificationId: z.string().uuid(),
})

export const creatorSearchSchema = z.object({
  category: z.string().max(100).optional(),
  keyword: z.string().max(100).optional(),
})

export type CreatorSearchInput = z.infer<typeof creatorSearchSchema>
