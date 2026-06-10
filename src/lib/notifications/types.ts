export type NotificationType =
  | 'application_received'
  | 'application_accepted'
  | 'application_rejected'
  | 'deal_expiring'

export type NotificationPayload = {
  id: string
  profileId: string
  type: NotificationType
  title: string
  body: string
  referenceType: string | null
  referenceId: string | null
  readAt: string | null
  createdAt: string
}
