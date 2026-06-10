import { z } from 'zod'

export const applicationStatusSchema = z.enum(['pending', 'accepted', 'rejected'])
export const rewardStatusSchema = z.enum(['pending', 'approved', 'paid'])

export const applyToCampaignSchema = z.object({
  pitch: z.string().max(300).optional(),
})

export const submitDeliverableSchema = z.object({
  submissionUrl: z.string().url('Enter a valid URL'),
})

export const reviewApplicationSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
})

export const updateRewardStatusSchema = z.object({
  rewardStatus: rewardStatusSchema,
})

export const campaignFeedFiltersSchema = z.object({
  contentType: z.enum(['video', 'post', 'story', 'reel']).optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(50).optional(),
})

export type ApplyToCampaignInput = z.infer<typeof applyToCampaignSchema>
export type SubmitDeliverableInput = z.infer<typeof submitDeliverableSchema>
export type ReviewApplicationInput = z.infer<typeof reviewApplicationSchema>
export type UpdateRewardStatusInput = z.infer<typeof updateRewardStatusSchema>
export type CampaignFeedFilters = z.infer<typeof campaignFeedFiltersSchema>
