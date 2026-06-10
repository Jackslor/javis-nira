import { isDevBypassEnabled } from '@/lib/dev/bypass'
import { mockCreateNotification } from '@/lib/dev/mock-notifications'
import { DEV_USER_ID } from '@/lib/dev/mock-store'
import { createClient } from '@/lib/supabase/server'

import type { NotificationType } from '@/lib/notifications/types'

const EXPIRY_WINDOW_DAYS = 7

type CreateNotificationInput = {
  recipientProfileId: string
  type: NotificationType
  title: string
  body: string
  referenceType?: string
  referenceId?: string
}

export const emitNotification = async (
  input: CreateNotificationInput,
): Promise<void> => {
  if (isDevBypassEnabled()) {
    mockCreateNotification({
      profileId: input.recipientProfileId,
      type: input.type,
      title: input.title,
      body: input.body,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
    })
    return
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('create_notification', {
    p_recipient_id: input.recipientProfileId,
    p_type: input.type,
    p_title: input.title,
    p_body: input.body,
    p_reference_type: input.referenceType ?? null,
    p_reference_id: input.referenceId ?? null,
  })

  if (error) {
    console.error('[emitNotification]', error.message)
  }
}

export const notifyApplicationReceived = async (input: {
  brandProfileId: string
  campaignName: string
  campaignId: string
  applicationId: string
  creatorName: string
}): Promise<void> => {
  await emitNotification({
    recipientProfileId: input.brandProfileId,
    type: 'application_received',
    title: 'New creator application',
    body: `${input.creatorName} applied to "${input.campaignName}".`,
    referenceType: 'campaign',
    referenceId: input.campaignId,
  })
}

export const notifyApplicationReviewed = async (input: {
  creatorProfileId: string
  campaignName: string
  campaignId: string
  applicationId: string
  status: 'accepted' | 'rejected'
}): Promise<void> => {
  const accepted = input.status === 'accepted'

  await emitNotification({
    recipientProfileId: input.creatorProfileId,
    type: accepted ? 'application_accepted' : 'application_rejected',
    title: accepted ? 'Application accepted' : 'Application declined',
    body: accepted
      ? `Your application to "${input.campaignName}" was accepted.`
      : `Your application to "${input.campaignName}" was not selected.`,
    referenceType: 'campaign',
    referenceId: input.campaignId,
  })
}

export const syncDealExpiringNotifications = async (
  profileId: string,
): Promise<void> => {
  if (isDevBypassEnabled()) {
    const { mockListSavedDeals } = await import('@/lib/dev/mock-deals')
    const saved = mockListSavedDeals(profileId)
    const windowEnd = Date.now() + EXPIRY_WINDOW_DAYS * 24 * 60 * 60 * 1000

    for (const deal of saved) {
      if (!deal.dealExpiresAt) {
        continue
      }

      const expires = new Date(deal.dealExpiresAt).getTime()

      if (expires > Date.now() && expires <= windowEnd) {
        await emitNotification({
          recipientProfileId: profileId,
          type: 'deal_expiring',
          title: 'Deal expiring soon',
          body: `"${deal.dealTitle}" expires on ${new Date(deal.dealExpiresAt).toLocaleDateString()}.`,
          referenceType: 'deal',
          referenceId: deal.id,
        })
      }
    }

    return
  }

  const supabase = await createClient()
  const windowEnd = new Date(
    Date.now() + EXPIRY_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString()

  const { data, error } = await supabase
    .from('saved_deals')
    .select(
      `
      campaign_id,
      campaigns!inner (
        id,
        deal_title,
        deal_expires_at
      )
    `,
    )
    .eq('profile_id', profileId)

  if (error) {
    console.error('[syncDealExpiringNotifications]', error.message)
    return
  }

  for (const row of data ?? []) {
    const joined = row.campaigns as
      | { id: string; deal_title: string | null; deal_expires_at: string | null }
      | { id: string; deal_title: string | null; deal_expires_at: string | null }[]
    const campaign = Array.isArray(joined) ? joined[0] : joined

    if (!campaign?.deal_expires_at || !campaign.deal_title) {
      continue
    }

    const expires = new Date(campaign.deal_expires_at)

    if (expires > new Date() && expires <= new Date(windowEnd)) {
      await emitNotification({
        recipientProfileId: profileId,
        type: 'deal_expiring',
        title: 'Deal expiring soon',
        body: `"${campaign.deal_title}" expires on ${expires.toLocaleDateString()}.`,
        referenceType: 'deal',
        referenceId: campaign.id,
      })
    }
  }
}

/** Dev bypass uses same profile id for all portal roles. */
export const getDevBrandProfileId = (): string => DEV_USER_ID
