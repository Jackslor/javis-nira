import { z } from 'zod'

export const rewardTypeSchema = z.enum(['cash', 'product', 'voucher'])
export const claimTypeSchema = z.enum(['promo_code', 'external_link'])
export const contentTypeSchema = z.enum(['video', 'post', 'story', 'reel'])

const campaignCoreSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  objective: z.string().max(500).optional(),
  contentTypeRequired: contentTypeSchema,
  rewardType: rewardTypeSchema,
  rewardAmount: z.coerce.number().positive().optional(),
  rewardDescription: z.string().max(500).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  maxCreators: z.coerce.number().int().positive().max(1000),
})

export const createCampaignSchema = campaignCoreSchema.refine(
  (data) => new Date(data.endsAt) > new Date(data.startsAt),
  { message: 'End date must be after start date', path: ['endsAt'] },
)

export const updateCampaignSchema = createCampaignSchema

export const publishCampaignSchema = z.object({
  dealTitle: z.string().min(1).max(200),
  dealDescription: z.string().min(1).max(2000),
  claimType: claimTypeSchema,
  promoCode: z.string().max(50).optional(),
  claimUrl: z.union([z.string().url(), z.literal('')]).optional(),
  dealExpiresAt: z.string().datetime().optional(),
})

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>
export type PublishCampaignInput = z.infer<typeof publishCampaignSchema>
