import type {
  NotificationPayload,
  NotificationType,
} from '@/lib/notifications/types'

const now = () => new Date().toISOString()

let notifications: NotificationPayload[] = []

export const mockCreateNotification = (input: {
  profileId: string
  type: NotificationType
  title: string
  body: string
  referenceType?: string | null
  referenceId?: string | null
}): NotificationPayload => {
  const existing = notifications.find(
    (n) =>
      n.profileId === input.profileId &&
      n.type === input.type &&
      n.referenceId === (input.referenceId ?? null),
  )

  if (existing) {
    return existing
  }

  const row: NotificationPayload = {
    id: crypto.randomUUID(),
    profileId: input.profileId,
    type: input.type,
    title: input.title,
    body: input.body,
    referenceType: input.referenceType ?? null,
    referenceId: input.referenceId ?? null,
    readAt: null,
    createdAt: now(),
  }

  notifications = [row, ...notifications]
  return row
}

export const mockListNotifications = (profileId: string): NotificationPayload[] =>
  notifications
    .filter((n) => n.profileId === profileId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

export const mockGetUnreadCount = (profileId: string): number =>
  notifications.filter((n) => n.profileId === profileId && n.readAt === null).length

export const mockMarkNotificationRead = (
  profileId: string,
  notificationId: string,
): { error: string } | void => {
  const index = notifications.findIndex(
    (n) => n.id === notificationId && n.profileId === profileId,
  )

  if (index === -1) {
    return { error: 'Notification not found' }
  }

  notifications[index] = {
    ...notifications[index],
    readAt: now(),
  }
}

export const mockMarkAllNotificationsRead = (profileId: string): void => {
  notifications = notifications.map((n) =>
    n.profileId === profileId && n.readAt === null
      ? { ...n, readAt: now() }
      : n,
  )
}
