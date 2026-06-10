'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import {
  markAllNotificationsRead,
  markNotificationRead,
} from '@/actions/notifications'
import {
  getBrandNotificationHref,
  getCreatorNotificationHref,
  getMemberNotificationHref,
} from '@/lib/notifications/links'
import type { NotificationPayload } from '@/lib/notifications/types'

type NotificationsPanelProps = {
  notifications: NotificationPayload[]
  portal: 'brand' | 'creator' | 'member'
}

const getHref = (
  portal: NotificationsPanelProps['portal'],
  notification: NotificationPayload,
): string | null => {
  switch (portal) {
    case 'brand':
      return getBrandNotificationHref(notification)
    case 'creator':
      return getCreatorNotificationHref(notification)
    case 'member':
      return getMemberNotificationHref(notification)
    default:
      return null
  }
}

const NotificationsPanel = ({ notifications, portal }: NotificationsPanelProps) => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const markOne = (id: string) => {
    startTransition(async () => {
      await markNotificationRead(id)
      router.refresh()
    })
  }

  const markAll = () => {
    startTransition(async () => {
      await markAllNotificationsRead()
      router.refresh()
    })
  }

  if (notifications.length === 0) {
    return (
      <p className="mt-10 text-center text-zinc-500 dark:text-zinc-400">
        No notifications yet.
      </p>
    )
  }

  return (
    <div className="mt-8">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={isPending}
          onClick={markAll}
          className="text-sm font-semibold text-zinc-700 underline-offset-4 hover:underline disabled:opacity-60 dark:text-zinc-300"
          aria-label="Mark all notifications as read"
        >
          Mark all read
        </button>
      </div>
      <ul className="mt-4 space-y-3">
        {notifications.map((notification) => {
          const href = getHref(portal, notification)
          const unread = notification.readAt === null

          return (
            <li
              key={notification.id}
              className={`rounded-xl border p-4 ${
                unread
                  ? 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                  : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{notification.title}</p>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {notification.body}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                  {href ? (
                    <Link
                      href={href}
                      className="mt-2 inline-block text-sm font-semibold underline"
                    >
                      View details
                    </Link>
                  ) : null}
                </div>
                {unread ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => markOne(notification.id)}
                    className="shrink-0 text-xs font-semibold text-zinc-600 hover:text-zinc-900 disabled:opacity-60 dark:text-zinc-400"
                    aria-label="Mark as read"
                  >
                    Mark read
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default NotificationsPanel
