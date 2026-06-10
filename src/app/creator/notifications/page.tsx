import Link from 'next/link'
import { redirect } from 'next/navigation'

import { listNotifications } from '@/actions/notifications'
import SignOutButton from '@/components/auth/SignOutButton'
import NotificationsPanel from '@/components/notifications/NotificationsPanel'

export const dynamic = 'force-dynamic'

const CreatorNotificationsPage = async () => {
  const result = await listNotifications()

  if (result.error === 'You must be signed in') {
    redirect('/login')
  }

  if (result.error || !result.data) {
    return (
      <div className="min-h-screen bg-zinc-50 px-6 py-16 dark:bg-zinc-950">
        <p className="text-center text-red-600" role="alert">
          {result.error ?? 'Something went wrong'}
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/creator/dashboard"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
            >
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Notifications</h1>
          </div>
          <SignOutButton />
        </div>

        <NotificationsPanel notifications={result.data} portal="creator" />
      </div>
    </div>
  )
}

export default CreatorNotificationsPage
