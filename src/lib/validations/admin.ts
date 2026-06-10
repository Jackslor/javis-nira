import { z } from 'zod'

export const moderationTargetTypeSchema = z.enum([
  'campaign',
  'profile',
  'application',
])

export const moderationStatusSchema = z.enum(['open', 'resolved', 'dismissed'])

export const createModerationFlagSchema = z.object({
  targetType: moderationTargetTypeSchema,
  targetId: z.string().uuid(),
  reason: z.string().min(1).max(500),
  notes: z.string().max(2000).optional(),
})

export const updateModerationFlagSchema = z.object({
  status: moderationStatusSchema,
  notes: z.string().max(2000).optional(),
})

export type CreateModerationFlagInput = z.infer<typeof createModerationFlagSchema>
export type UpdateModerationFlagInput = z.infer<typeof updateModerationFlagSchema>
