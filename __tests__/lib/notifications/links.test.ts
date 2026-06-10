import { describe, expect, it } from 'vitest'

import {
  getBrandNotificationHref,
  getCreatorNotificationHref,
  getMemberNotificationHref,
} from '@/lib/notifications/links'
import type { NotificationPayload } from '@/lib/notifications/types'

const baseNotification = (
  overrides: Partial<NotificationPayload>,
): NotificationPayload => ({
  id: '00000000-0000-0000-0000-000000000001',
  profileId: '00000000-0000-0000-0000-000000000002',
  type: 'application_received',
  title: 'Test',
  body: 'Test body',
  referenceType: null,
  referenceId: null,
  readAt: null,
  createdAt: new Date().toISOString(),
  ...overrides,
})

describe('notification link helpers', () => {
  const campaignId = '00000000-0000-0000-0000-000000000100'

  it('builds brand campaign links', () => {
    const href = getBrandNotificationHref(
      baseNotification({ referenceType: 'campaign', referenceId: campaignId }),
    )
    expect(href).toBe(`/brand/campaigns/${campaignId}`)
  })

  it('builds creator campaign links', () => {
    const href = getCreatorNotificationHref(
      baseNotification({ referenceType: 'campaign', referenceId: campaignId }),
    )
    expect(href).toBe(`/creator/campaigns/${campaignId}`)
  })

  it('builds member deal links', () => {
    const href = getMemberNotificationHref(
      baseNotification({ referenceType: 'deal', referenceId: campaignId }),
    )
    expect(href).toBe(`/member/deals/${campaignId}`)
  })

  it('returns null when reference is missing', () => {
    expect(getBrandNotificationHref(baseNotification({}))).toBeNull()
  })
})
