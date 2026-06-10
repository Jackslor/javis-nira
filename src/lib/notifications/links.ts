import type { NotificationPayload } from '@/lib/notifications/types'

export const getBrandNotificationHref = (
  notification: NotificationPayload,
): string | null => {
  if (notification.referenceType === 'campaign' && notification.referenceId) {
    return `/brand/campaigns/${notification.referenceId}`
  }

  return null
}

export const getCreatorNotificationHref = (
  notification: NotificationPayload,
): string | null => {
  if (notification.referenceType === 'campaign' && notification.referenceId) {
    return `/creator/campaigns/${notification.referenceId}`
  }

  return null
}

export const getMemberNotificationHref = (
  notification: NotificationPayload,
): string | null => {
  if (notification.referenceType === 'deal' && notification.referenceId) {
    return `/member/deals/${notification.referenceId}`
  }

  return null
}
