import Link from 'next/link'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

import { getSession } from '@/actions/auth'
import { getProfile } from '@/actions/profile'
import SignOutButton from '@/components/auth/SignOutButton'
import NotificationNavLink from '@/components/notifications/NotificationNavLink'

const CreatorDashboardPage = async () => {
  const session = await getSession()

  if (!session.data) {
    redirect('/login')
  }

  const profileResult = await getProfile()

  if (profileResult.error || !profileResult.data) {
    redirect('/login')
  }

  const { profile, creator } = profileResult.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Creator portal
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <NotificationNavLink href="/creator/notifications" />
            <SignOutButton />
          </div>
        </div>

        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Welcome
          {profile.fullName ? `, ${profile.fullName}` : ''}. Discover campaigns,
          apply, and track your earnings.
        </p>

        <nav
          className="mt-8 grid gap-3 sm:grid-cols-2"
          aria-label="Creator portal navigation"
        >
          <Link
            href="/creator/feed"
            className="rounded-xl border border-zinc-200 bg-white p-4 font-semibold transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
          >
            Campaign feed
          </Link>
          <Link
            href="/creator/my-campaigns"
            className="rounded-xl border border-zinc-200 bg-white p-4 font-semibold transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
          >
            My campaigns
          </Link>
          <Link
            href="/creator/earnings"
            className="rounded-xl border border-zinc-200 bg-white p-4 font-semibold transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
          >
            Earnings
          </Link>
        </nav>

        {creator ? (
          <dl className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Category
              </dt>
              <dd className="mt-1 text-base font-semibold">
                {creator.contentCategory}
              </dd>
            </div>
            {creator.bio ? (
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Bio
                </dt>
                <dd className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {creator.bio}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <Link
          href="/"
          className="mt-8 inline-flex text-sm font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-50"
        >
          Back to home
        </Link>
      </div>
    </div>
  )
}

export default CreatorDashboardPage
