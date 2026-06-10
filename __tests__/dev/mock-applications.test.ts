import { describe, expect, it } from 'vitest'

import {
  mockApplyToCampaign,
  mockReviewApplication,
} from '@/lib/dev/mock-applications'
import { DEV_CREATOR_ID } from '@/lib/dev/mock-store'

const ACTIVE_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000101'

describe('mock application flow', () => {
  it('supports apply-once then brand accept', () => {
    const first = mockApplyToCampaign(ACTIVE_CAMPAIGN_ID, DEV_CREATOR_ID, {
      pitch: 'I am a great fit.',
    })

    expect('error' in first).toBe(false)

    const duplicate = mockApplyToCampaign(ACTIVE_CAMPAIGN_ID, DEV_CREATOR_ID, {})

    expect('error' in duplicate).toBe(true)
    if ('error' in duplicate) {
      expect(duplicate.error).toMatch(/already applied/i)
    }

    if ('error' in first) {
      throw new Error('expected first application to succeed')
    }

    const reviewed = mockReviewApplication(first.data.id, { status: 'accepted' })

    expect('error' in reviewed).toBe(false)
    if (!('error' in reviewed)) {
      expect(reviewed.data.status).toBe('accepted')
      expect(reviewed.data.rewardStatus).toBe('pending')
    }
  })
})
