import Link from 'next/link'

import { getUnreadNotificationCount } from '@/actions/notifications'

type NotificationNavLinkProps = {
  href: string
  label?: string
}

const NotificationNavLink = async ({
  href,
  label = 'Notifications',
}: NotificationNavLinkProps) => {
  const result = await getUnreadNotificationCount()
  const count = result.data?.count ?? 0

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      aria-label={count > 0 ? `${label}, ${count} unread` : label}
    >
      {label}
      {count > 0 ? (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  )
}

export default NotificationNavLink
