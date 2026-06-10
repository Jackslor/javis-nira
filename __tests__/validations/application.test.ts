import { describe, expect, it } from 'vitest'

import {
  applyToCampaignSchema,
  submitDeliverableSchema,
} from '@/lib/validations/application'

describe('application validations', () => {
  it('accepts optional pitch up to 300 characters', () => {
    expect(applyToCampaignSchema.safeParse({}).success).toBe(true)
    expect(applyToCampaignSchema.safeParse({ pitch: 'a'.repeat(300) }).success).toBe(
      true,
    )
    expect(applyToCampaignSchema.safeParse({ pitch: 'a'.repeat(301) }).success).toBe(
      false,
    )
  })

  it('requires a valid submission URL', () => {
    expect(
      submitDeliverableSchema.safeParse({
        submissionUrl: 'https://instagram.com/p/abc',
      }).success,
    ).toBe(true)
    expect(
      submitDeliverableSchema.safeParse({ submissionUrl: 'not-a-url' }).success,
    ).toBe(false)
  })
})
