import { describe, expect, it } from 'vitest'

import { mockAwardPoints, mockSaveDeal } from '@/lib/dev/mock-deals'
import { DEV_USER_ID, getMockEndUserPointsBalance } from '@/lib/dev/mock-store'

const ACTIVE_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000101'

describe('mock deals and points', () => {
  it('awards save_deal points idempotently', () => {
    const before = getMockEndUserPointsBalance()

    mockAwardPoints(DEV_USER_ID, 'save_deal', ACTIVE_CAMPAIGN_ID)
    const afterFirst = getMockEndUserPointsBalance()
    expect(afterFirst).toBe(before + 10)

    mockAwardPoints(DEV_USER_ID, 'save_deal', ACTIVE_CAMPAIGN_ID)
    expect(getMockEndUserPointsBalance()).toBe(afterFirst)
  })

  it('marks deal as saved', () => {
    const result = mockSaveDeal(DEV_USER_ID, ACTIVE_CAMPAIGN_ID)

    expect('error' in result).toBe(false)
    if (!('error' in result)) {
      expect(result.data.isSaved).toBe(true)
    }
  })
})
