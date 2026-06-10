import { describe, expect, it } from 'vitest'

import {
  createCampaignSchema,
  publishCampaignSchema,
} from '@/lib/validations/campaign'

const validCampaign = {
  name: 'Summer Launch',
  description: 'Campaign brief for creators.',
  contentTypeRequired: 'post' as const,
  rewardType: 'cash' as const,
  rewardAmount: 100,
  startsAt: '2026-06-01T00:00:00.000Z',
  endsAt: '2026-07-01T00:00:00.000Z',
  maxCreators: 5,
}

describe('campaign validations', () => {
  it('accepts a valid campaign draft', () => {
    expect(createCampaignSchema.safeParse(validCampaign).success).toBe(true)
  })

  it('rejects end date before start date', () => {
    const result = createCampaignSchema.safeParse({
      ...validCampaign,
      startsAt: '2026-08-01T00:00:00.000Z',
      endsAt: '2026-07-01T00:00:00.000Z',
    })

    expect(result.success).toBe(false)
  })

  it('accepts publish payload with promo code claim type', () => {
    const result = publishCampaignSchema.safeParse({
      dealTitle: '20% off',
      dealDescription: 'Member exclusive discount.',
      claimType: 'promo_code',
      promoCode: 'SAVE20',
    })

    expect(result.success).toBe(true)
  })
})
