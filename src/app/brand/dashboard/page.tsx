import Link from 'next/link'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

import { getSession } from '@/actions/auth'
import { getProfile } from '@/actions/profile'
import SignOutButton from '@/components/auth/SignOutButton'
import NotificationNavLink from '@/components/notifications/NotificationNavLink'

const BrandDashboardPage = async () => {
  const session = await getSession()

  if (!session.data) {
    redirect('/login')
  }

  const profileResult = await getProfile()

  if (profileResult.error || !profileResult.data) {
    redirect('/login')
  }

  const { profile, brand } = profileResult.data

  return (
    <div className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Brand portal
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <NotificationNavLink href="/brand/notifications" />
            <SignOutButton />
          </div>
        </div>

        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Welcome
          {profile.fullName ? `, ${profile.fullName}` : ''}. Manage creator
          campaigns from your dashboard.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/brand/campaigns"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            View campaigns
          </Link>
          <Link
            href="/brand/creators"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-6 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            Find creators
          </Link>
        </div>

        {brand ? (
          <dl className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Company
              </dt>
              <dd className="mt-1 text-base font-semibold">{brand.companyName}</dd>
            </div>
            {brand.industry ? (
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Industry
                </dt>
                <dd className="mt-1 text-base">{brand.industry}</dd>
              </div>
            ) : null}
            {brand.website ? (
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Website
                </dt>
                <dd className="mt-1 text-base">
                  <a
                    href={brand.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {brand.website}
                  </a>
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

export default BrandDashboardPage
