import { z } from 'zod'

export const brandOnboardingSchema = z.object({
  companyName: z.string().min(1).max(200),
  industry: z.string().max(100).optional(),
  website: z.union([z.string().url(), z.literal('')]).optional(),
})

export const creatorOnboardingSchema = z.object({
  bio: z.string().max(500).optional(),
  contentCategory: z.string().min(1).max(80),
  socialHandles: z.record(z.string(), z.string().max(100)).optional(),
})

export const endUserOnboardingSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  location: z.string().max(120).optional(),
})

export const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  avatarUrl: z.string().url().optional(),
})

export type BrandOnboardingInput = z.infer<typeof brandOnboardingSchema>
export type CreatorOnboardingInput = z.infer<typeof creatorOnboardingSchema>
export type EndUserOnboardingInput = z.infer<typeof endUserOnboardingSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
