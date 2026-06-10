'use server'

import { revalidatePath } from 'next/cache'

import { getSession } from '@/actions/auth'
import { isDevBypassEnabled } from '@/lib/dev/bypass'
import {
  mockGetUnreadCount,
  mockListNotifications,
  mockMarkAllNotificationsRead,
  mockMarkNotificationRead,
} from '@/lib/dev/mock-notifications'
import { syncDealExpiringNotifications } from '@/lib/notifications/emit'
import type { NotificationPayload } from '@/lib/notifications/types'
import { createClient } from '@/lib/supabase/server'
import { markNotificationReadSchema } from '@/lib/validations/notification'

export type { NotificationPayload, NotificationType } from '@/lib/notifications/types'

type NotificationRow = {
  id: string
  profile_id: string
  type: NotificationPayload['type']
  title: string
  body: string
  reference_type: string | null
  reference_id: string | null
  read_at: string | null
  created_at: string
}

type ActionError = { data: null; error: string }
type ActionSuccess<T> = { data: T; error: null }

const fail = (message: string): ActionError => ({ data: null, error: message })

const toPayload = (row: NotificationRow): NotificationPayload => ({
  id: row.id,
  profileId: row.profile_id,
  type: row.type,
  title: row.title,
  body: row.body,
  referenceType: row.reference_type,
  referenceId: row.reference_id,
  readAt: row.read_at,
  createdAt: row.created_at,
})

const requireSessionUser = async (): Promise<
  ActionSuccess<{ userId: string; role: string }> | ActionError
> => {
  const session = await getSession()

  if (!session.data) {
    return fail('You must be signed in')
  }

  return {
    data: {
      userId: session.data.user.id,
      role: session.data.profile.role,
    },
    error: null,
  }
}

export const listNotifications = async (): Promise<
  ActionSuccess<NotificationPayload[]> | ActionError
> => {
  const sessionResult = await requireSessionUser()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, role } = sessionResult.data

  if (role === 'end_user') {
    await syncDealExpiringNotifications(userId)
  }

  if (isDevBypassEnabled()) {
    return { data: mockListNotifications(userId), error: null }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('profile_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    console.error('[listNotifications]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return {
    data: (data as NotificationRow[]).map(toPayload),
    error: null,
  }
}

export const getUnreadNotificationCount = async (): Promise<
  ActionSuccess<{ count: number }> | ActionError
> => {
  const sessionResult = await requireSessionUser()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId, role } = sessionResult.data

  if (role === 'end_user') {
    await syncDealExpiringNotifications(userId)
  }

  if (isDevBypassEnabled()) {
    return { data: { count: mockGetUnreadCount(userId) }, error: null }
  }

  const supabase = await createClient()
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('profile_id', userId)
    .is('read_at', null)

  if (error) {
    console.error('[getUnreadNotificationCount]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  return { data: { count: count ?? 0 }, error: null }
}

export const markNotificationRead = async (
  notificationId: string,
): Promise<ActionSuccess<{ id: string }> | ActionError> => {
  const parsed = markNotificationReadSchema.safeParse({ notificationId })

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Invalid input')
  }

  const sessionResult = await requireSessionUser()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId } = sessionResult.data

  if (isDevBypassEnabled()) {
    const result = mockMarkNotificationRead(userId, notificationId)

    if (result && 'error' in result) {
      return fail(result.error)
    }

    revalidatePath('/brand/notifications')
    revalidatePath('/creator/notifications')
    revalidatePath('/member/notifications')

    return { data: { id: notificationId }, error: null }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('profile_id', userId)

  if (error) {
    console.error('[markNotificationRead]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/notifications')
  revalidatePath('/creator/notifications')
  revalidatePath('/member/notifications')

  return { data: { id: notificationId }, error: null }
}

export const markAllNotificationsRead = async (): Promise<
  ActionSuccess<{ updated: true }> | ActionError
> => {
  const sessionResult = await requireSessionUser()

  if (sessionResult.error !== null) {
    return sessionResult
  }

  const { userId } = sessionResult.data

  if (isDevBypassEnabled()) {
    mockMarkAllNotificationsRead(userId)
    revalidatePath('/brand/notifications')
    revalidatePath('/creator/notifications')
    revalidatePath('/member/notifications')
    return { data: { updated: true }, error: null }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('profile_id', userId)
    .is('read_at', null)

  if (error) {
    console.error('[markAllNotificationsRead]', error.message)
    return fail('Something went wrong. Please try again.')
  }

  revalidatePath('/brand/notifications')
  revalidatePath('/creator/notifications')
  revalidatePath('/member/notifications')

  return { data: { updated: true }, error: null }
}
